// Public banner lookup (plan docs/09 §Arxitektura): one active banner per slot, `sort` picks which when several qualify.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { banners, media } from "@/db/schema";
import { pick, type Locale, type Localized } from "@/i18n/config";
import type { MediaRef } from "@/features/media/url";
import { BANNERS_TAG } from "@/lib/cache/tag-store";
import type { BannerSlot } from "./slots";

export type ActiveBanner = { image: MediaRef; url: string };

async function activeBannerRow(slot: BannerSlot, now: Date) {
  const [row] = await db
    .select({ imageId: banners.imageId, url: banners.url })
    .from(banners)
    .where(and(eq(banners.slot, slot), or(isNull(banners.activeFrom), lte(banners.activeFrom, now)), or(isNull(banners.activeTo), gte(banners.activeTo, now))))
    .orderBy(asc(banners.sort), asc(banners.id))
    .limit(1);
  return row;
}

/**
 * The one banner to show in `slot`, in `lang` (AZ fallback when that language has no image), or null.
 * "now" is fixed at cache-population time (cacheLife("minutes")): a banner can appear up to ~1h after its
 * `active_to` or before its `active_from`. Banner dates are day-granularity, so this lag is accepted, not a bug.
 */
export async function getActiveBanner(slot: BannerSlot, lang: Locale): Promise<ActiveBanner | null> {
  "use cache";
  cacheTag(BANNERS_TAG);
  cacheLife("minutes");
  const row = await activeBannerRow(slot, new Date());
  if (!row) return null;
  const imageId = pick(row.imageId as Localized, lang);
  if (!imageId) return null;
  const [m] = await db.select({ id: media.id, variants: media.variants }).from(media).where(eq(media.id, imageId));
  if (!m) return null;
  return { image: m, url: row.url };
}
