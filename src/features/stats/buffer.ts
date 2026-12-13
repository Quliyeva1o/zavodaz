import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { statsDaily } from "@/db/schema";
import { formatDateOnly } from "@/lib/date-only";

export type HitKind = "view" | "click";

type Counts = { views: number; websiteClicks: number };

/**
 * Spec §6.4: a page render never writes to `stats_daily` — the client beacons here, hits pile up in this
 * module-level buffer, and a timer flushes a single batched UPSERT every ~30s. `seenToday` dedups "same
 * visitor, same factory, same kind, same day" (spec: counted once/day/visitor) without a DB round trip per
 * beacon; it only needs to survive within a day, so an app restart losing it just slightly undercounts
 * that day, which is an acceptable trade for not persisting per-visitor state at all.
 */
const buffer = new Map<string, Counts>(); // key: `${factoryId}|${day}`
let seenDay = "";
let seenToday = new Set<string>(); // key: `${visitorId}|${factoryId}|${kind}`

function bufferKey(factoryId: string, day: string): string {
  return `${factoryId}|${day}`;
}

export function recordHit(factoryId: string, kind: HitKind, visitorId: string): void {
  const day = formatDateOnly(new Date());
  if (day !== seenDay) {
    seenDay = day;
    seenToday = new Set();
  }
  const dedupKey = `${visitorId}|${factoryId}|${kind}`;
  if (seenToday.has(dedupKey)) return;
  seenToday.add(dedupKey);

  const key = bufferKey(factoryId, day);
  const counts = buffer.get(key) ?? { views: 0, websiteClicks: 0 };
  if (kind === "view") counts.views += 1;
  else counts.websiteClicks += 1;
  buffer.set(key, counts);
}

/** Drains the buffer and UPSERTs it; never throws (a bad factory_id must not take the next flush down with it). */
export async function flushStats(): Promise<void> {
  if (buffer.size === 0) return;
  const entries = [...buffer.entries()];
  buffer.clear();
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

// One interval per process. Route handlers can be re-evaluated per-request in dev (module cache still
// keeps this file's module-level state, same as any other singleton in this codebase), so guard with a
// global flag instead of relying on import-once semantics.
const g = globalThis as unknown as { __zvStatsTimer?: ReturnType<typeof setInterval> };
if (!g.__zvStatsTimer) {
  g.__zvStatsTimer = setInterval(() => void flushStats(), 30_000);
  g.__zvStatsTimer.unref?.();
}
