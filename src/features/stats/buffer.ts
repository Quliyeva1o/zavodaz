import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { statsDaily } from "@/db/schema";
import { formatDateOnly } from "@/lib/date-only";

export type HitKind = "view" | "click";

type Counts = { views: number; websiteClicks: number };

/**
 * Spec §6.4: a page render never writes to `stats_daily` — the client beacons here, hits pile up in this
 * buffer, and a timer flushes a single batched UPSERT every ~30s. `seenToday` dedups "same visitor, same
 * factory, same kind, same day" (spec: counted once/day/visitor) without a DB round trip per beacon; it
 * only needs to survive within a day, so an app restart losing it just slightly undercounts that day,
 * which is an acceptable trade for not persisting per-visitor state at all.
 *
 * All of it lives on `globalThis`, not module-level `let`/`const` (review finding #8): if this module is
 * ever evaluated more than once in the same process (dev hot-reload, or two route handlers resolving to
 * separate module instances), a module-level buffer would split across instances while only ONE interval
 * survives to flush — hits recorded through the other instance(s) would never reach the database.
 */
type RateWindow = { count: number; windowStart: number };
type StatsState = { buffer: Map<string, Counts>; seenDay: string; seenToday: Set<string>; rateByIp: Map<string, RateWindow> };
const g = globalThis as unknown as { __zvStats?: StatsState; __zvStatsTimer?: ReturnType<typeof setInterval> };
const state: StatsState = (g.__zvStats ??= { buffer: new Map(), seenDay: "", seenToday: new Set(), rateByIp: new Map() });

function bufferKey(factoryId: string, day: string): string {
  return `${factoryId}|${day}`;
}

const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;

/**
 * In-memory (not DB-backed, unlike `lib/rate-limit.ts`): a beacon fires on every page view, so a DB round
 * trip here would reintroduce the per-request write this whole module exists to avoid (review finding #7
 * — the real fix for a flood of garbage `factoryId`s growing `seenToday`/the buffer without bound is to
 * stop it at the door). 30/min per IP is far above genuine browsing and well below a trivial flood.
 */
export function isStatsRateLimited(ipHash: string): boolean {
  const now = Date.now();
  const w = state.rateByIp.get(ipHash);
  if (!w || now - w.windowStart > RATE_WINDOW_MS) {
    state.rateByIp.set(ipHash, { count: 1, windowStart: now });
    return false;
  }
  w.count++;
  return w.count > RATE_LIMIT;
}

export function recordHit(factoryId: string, kind: HitKind, visitorId: string): void {
  const day = formatDateOnly(new Date());
  if (day !== state.seenDay) {
    state.seenDay = day;
    state.seenToday = new Set();
  }
  const dedupKey = `${visitorId}|${factoryId}|${kind}`;
  if (state.seenToday.has(dedupKey)) return;
  state.seenToday.add(dedupKey);

  const key = bufferKey(factoryId, day);
  const counts = state.buffer.get(key) ?? { views: 0, websiteClicks: 0 };
  if (kind === "view") counts.views += 1;
  else counts.websiteClicks += 1;
  state.buffer.set(key, counts);
}

/** Drains the buffer and UPSERTs it; never throws (a bad factory_id must not take the next flush down with it). */
export async function flushStats(): Promise<void> {
  if (state.buffer.size === 0) return;
  const entries = [...state.buffer.entries()];
  state.buffer.clear();
  for (const [key, counts] of entries) {
    const [factoryId, day] = key.split("|");
    try {
      await db
        .insert(statsDaily)
        .values({ factoryId, day, views: counts.views, websiteClicks: counts.websiteClicks })
        .onConflictDoUpdate({
          target: [statsDaily.factoryId, statsDaily.day],
          set: { views: sql`${statsDaily.views} + ${counts.views}`, websiteClicks: sql`${statsDaily.websiteClicks} + ${counts.websiteClicks}` },
        });
    } catch (error) {
      console.error("stats: flush failed for", factoryId, day, error);
    }
  }
}

/**
 * Vacancy applications are not beacon-buffered: a submission is already a deliberate, rate-limited POST
 * (one DB write among several), so one more UPSERT here costs nothing worth batching for. Called from
 * `/api/vakansiya/muraciet` right after the `applications` row is inserted.
 */
export async function recordApplicationStat(factoryId: string): Promise<void> {
  const day = formatDateOnly(new Date());
  try {
    await db
      .insert(statsDaily)
      .values({ factoryId, day, applications: 1 })
      .onConflictDoUpdate({ target: [statsDaily.factoryId, statsDaily.day], set: { applications: sql`${statsDaily.applications} + 1` } });
  } catch (error) {
    console.error("stats: application count failed for", factoryId, day, error);
  }
}

// One interval per process, also guarded on `globalThis` — whichever module instance gets here first wins,
// and it flushes the shared `state` above regardless of which instance recorded a given hit.
if (!g.__zvStatsTimer) {
  g.__zvStatsTimer = setInterval(() => void flushStats(), 30_000);
  g.__zvStatsTimer.unref?.();
}
