import "server-only";
import { and, count, desc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { factories, media, news, newsImages } from "@/db/schema";
import type { Locale, Localized } from "@/i18n/config";
import type { AnyPgDb } from "@/lib/cache/tag-store";

export const ADMIN_PAGE_SIZE = 50;

export type NewsStatus = "draft" | "scheduled" | "live";

export type AdminNewsRow = {
  id: string;
  title: string;
  publishedAt: Date | null;
  status: NewsStatus;
  updatedAt: Date;
};

const statusOf = (publishedAt: Date | null, now: number): NewsStatus => (!publishedAt ? "draft" : publishedAt.getTime() > now ? "scheduled" : "live");

export async function listNewsAdmin(page: number) {
  const now = Date.now();
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ id: news.id, title: news.title, publishedAt: news.publishedAt, updatedAt: news.updatedAt })
      .from(news)
      .orderBy(desc(news.updatedAt), desc(news.id))
      .limit(ADMIN_PAGE_SIZE)
      .offset((page - 1) * ADMIN_PAGE_SIZE),
    db.select({ n: count() }).from(news),
  ]);
  return { rows: rows.map((r): AdminNewsRow => ({ ...r, title: (r.title as Localized).az, status: statusOf(r.publishedAt, now) })), total: n };
}

export type CoverRef = { id: string; variants: number[] };

export async function getNewsForEdit(id: string) {
  const [row] = await db.select().from(news).where(eq(news.id, id));
  if (!row) return null;
  const [cover] = await db.select({ id: media.id, variants: media.variants }).from(media).where(eq(media.id, row.coverId));
  const gallery = await db
    .select({ mediaId: newsImages.mediaId, variants: media.variants, sort: newsImages.sort })
    .from(newsImages)
    .innerJoin(media, eq(media.id, newsImages.mediaId))
    .where(eq(newsImages.newsId, id))
    .orderBy(newsImages.sort);
  return { row, cover: cover ? { id: cover.id, variants: cover.variants } : null, gallery };
}

export async function coverRef(id: string): Promise<CoverRef | null> {
  const [m] = await db.select({ id: media.id, variants: media.variants }).from(media).where(eq(media.id, id));
  return m ?? null;
}

/** Is `slug[lang]` used by a news row other than `exceptId`? Each language's slug is unique on its own (news_slug_<lang>_idx). */
export async function newsSlugTaken(slug: string, lang: Locale, exceptId: string | null): Promise<boolean> {
  const match = sql`(${news.slug}->>${lang}) = ${slug}`;
  const [row] = await db
    .select({ id: news.id })
    .from(news)
    .where(exceptId ? and(match, ne(news.id, exceptId)) : match)
    .limit(1);
  return !!row;
}

/** Factory options for the (optional) "reportaj" link, newest first — admin content, AZ name is enough to pick from. */
export async function factoryOptions() {
  const rows = await db.select({ id: factories.id, name: factories.name }).from(factories).orderBy(factories.name);
  return rows;
}

/** Does this factory id exist? (the "reportaj" select is free-text-safe, but a stale/forged id must not 500.) */
export async function factoryExists(id: string): Promise<boolean> {
  const [row] = await db.select({ id: factories.id }).from(factories).where(eq(factories.id, id)).limit(1);
  return !!row;
}

export async function replaceGallery(conn: AnyPgDb, id: string, mediaIds: string[]): Promise<void> {
  await conn.delete(newsImages).where(eq(newsImages.newsId, id));
  if (mediaIds.length === 0) return;
  await conn.insert(newsImages).values(mediaIds.map((mediaId, i) => ({ newsId: id, mediaId, sort: i })));
}

export async function deleteNewsRow(id: string): Promise<{ coverId: string; galleryIds: string[] } | null> {
  return db.transaction(async (tx) => {
    const gallery = await tx.select({ mediaId: newsImages.mediaId }).from(newsImages).where(eq(newsImages.newsId, id));
    const [deleted] = await tx.delete(news).where(eq(news.id, id)).returning({ coverId: news.coverId });
    if (!deleted) return null;
    return { coverId: deleted.coverId, galleryIds: gallery.map((g) => g.mediaId) };
  });
}
