import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOrigin } from "@/features/media/upload-body";
import { isStatsRateLimited, recordHit } from "@/features/stats/buffer";
import { isBotUserAgent } from "@/lib/bot-detect";
import { clientIpHash } from "@/lib/client-ip";
import { siteUrl } from "@/lib/env";

const VISITOR_COOKIE = "zv_sid";
const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bodySchema = z.object({ factoryId: z.uuid(), kind: z.enum(["view", "click"]) });

/**
 * POST /api/stats — `navigator.sendBeacon` from `features/stats/beacon.ts` (docs/13 Tapşırıq 4, spec §6.4).
 * Never does real work inline: validates, dedups by visitor, and hands off to the in-memory buffer that a
 * timer flushes every 30s. Always 204 — a beacon has no JS reading the response either way.
 */
export async function POST(request: NextRequest) {
  const noContent = () => new NextResponse(null, { status: 204 });

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!isSameOrigin(request.headers.get("origin"), host, new URL(siteUrl).origin)) return noContent();
  if (isBotUserAgent(request.headers.get("user-agent"))) return noContent();
  // In-memory, not the DB-backed lib/rate-limit.ts (review finding #7) — a beacon fires on every page view,
  // so adding a DB write here would undo the whole point of buffering.
  if (isStatsRateLimited(await clientIpHash())) return noContent();

  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return noContent();
  }
  const parsed = bodySchema.safeParse(data);
  if (!parsed.success) return noContent();

  const res = noContent();
  const existing = request.cookies.get(VISITOR_COOKIE)?.value;
  const visitorId = existing && UUID.test(existing) ? existing : randomUUID();
  if (visitorId !== existing) {
    res.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: VISITOR_COOKIE_MAX_AGE,
    });
  }

  recordHit(parsed.data.factoryId, parsed.data.kind, visitorId);
  return res;
}
