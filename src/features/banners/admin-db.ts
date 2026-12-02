import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { banners, media } from "@/db/schema";
import type { Localized } from "@/i18n/config";
import { BANNER_SLOTS, type BannerSlot } from "./slots";

export type AdminBannerRow = {
  id: string;
  slot: BannerSlot;
  imageAz: string;
  url: string;
  activeFrom: Date | null;
  activeTo: Date | null;
  sort: number;
  active: boolean;
};

const isActive = (from: Date | null, to: Date | null, now: number) => (!from || from.getTime() <= now) && (!to || to.getTime() >= now);

/** Every banner, ordered the same way the public lookup picks one (slot, then sort) — the admin list mirrors that order. */
export async function listBannersAdmin(): Promise<AdminBannerRow[]> {
  const now = Date.now();
  const rows = await db.select().from(banners).orderBy(asc(banners.slot), asc(banners.sort));
  return rows
    .filter((r): r is typeof r & { slot: BannerSlot } => (BANNER_SLOTS as readonly string[]).includes(r.slot))
    .map((r) => ({
      id: r.id,
      slot: r.slot,
      imageAz: (r.imageId as Localized).az,
      url: r.url,
      activeFrom: r.activeFrom,
      activeTo: r.activeTo,
      sort: r.sort,
      active: isActive(r.activeFrom, r.activeTo, now),
    }));
}

export type ImageRef = { id: string; variants: number[] };

export async function getBannerForEdit(id: string) {
  const [row] = await db.select().from(banners).where(eq(banners.id, id));
  if (!row) return null;
  const imageId = row.imageId as Localized;
  const entries = await Promise.all(
    (Object.entries(imageId) as [keyof Localized, string][]).map(async ([lang, mediaId]) => [lang, mediaId ? await imageRef(mediaId) : null] as const),
  );
  const images = Object.fromEntries(entries.filter(([, ref]) => ref !== null)) as Partial<Record<keyof Localized, ImageRef>>;
  return { row, images };
}

export async function imageRef(id: string): Promise<ImageRef | null> {
  if (!id) return null;
  const [m] = await db.select({ id: media.id, variants: media.variants }).from(media).where(eq(media.id, id));
  return m ?? null;
}

export async function deleteBannerRow(id: string): Promise<Localized | null> {
  const [deleted] = await db.delete(banners).where(eq(banners.id, id)).returning({ imageId: banners.imageId });
  return deleted ? (deleted.imageId as Localized) : null;
}
