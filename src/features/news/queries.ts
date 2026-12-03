// Public news reads. Server only ("use cache").
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, desc, eq, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { media, news, newsImages } from "@/db/schema";
import { pick, type Locale, type Localized } from "@/i18n/config";
import { NEWS_TAG } from "@/lib/cache/tag-store";

export type NewsCardData = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: Date;
  cover: { id: string; variants: number[]; blur: string };
};

export type NewsArticle = NewsCardData & {
  /** Every language's own slug (news.slug{az,en,ru}) — for hreflang alternates, which `slug` (picked) cannot build. */
  slugs: Localized;
  body: string;
  videoUrl: string;
  gallery: { id: string; variants: number[]; blur: string }[];
  /** For NewsArticle JSON-LD `dateModified` (publishedAt alone would never change after an edit). */
  updatedAt: Date;
};

/** "Dərc olunub" (not draft, not scheduled) — the only rows the public site ever shows. Evaluated per call, not at module load. */
const published = () => lte(news.publishedAt, new Date());

type CardRow = { id: string; slug: Localized; title: Localized; excerpt: Localized; publishedAt: Date | null; coverId: string; coverVariants: number[]; coverBlur: string };

const cardColumns = { id: news.id, slug: news.slug, title: news.title, excerpt: news.excerpt, publishedAt: news.publishedAt, coverId: news.coverId, coverVariants: media.variants, coverBlur: media.blur };

const toCardData = (r: CardRow, lang: Locale): NewsCardData => ({
  id: r.id,
  slug: pick(r.slug, lang),
  title: pick(r.title, lang),
  excerpt: pick(r.excerpt, lang),
  publishedAt: r.publishedAt!, // the `published` filter guarantees this
  cover: { id: r.coverId, variants: r.coverVariants, blur: r.coverBlur },
});

const HOME_COUNT = 5; // Figma 52:3617: 1 featured + 4 cards (mobile shows the first 4 only, CSS-hidden)

/**
 * Published news for the home "Xəbərlər" section, newest first.
 * "now" is fixed at cache-population time (cacheLife("minutes")), same accepted lag as banners/queries.ts.
 */
export async function getHomeNews(lang: Locale): Promise<NewsCardData[]> {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife("minutes");
  const rows = await db.select(cardColumns).from(news).innerJoin(media, eq(media.id, news.coverId)).where(published()).orderBy(desc(news.publishedAt), desc(news.id)).limit(HOME_COUNT);
  return rows.map((r) => toCardData(r, lang));
}

/**
 * `/xeberler`, newest first, cumulative `LIMIT n` (spec §6.2: no OFFSET — a sorted-index scan reads exactly `n`
 * rows, nothing skipped, so this is as cheap as a cursor at any `n` up to NEWS_MAX; same approach as search's `?n=`).
 */
export async function getNewsList(lang: Locale, n: number): Promise<{ items: NewsCardData[]; total: number }> {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife("minutes");
  const [rows, [{ count }]] = await Promise.all([
    db.select(cardColumns).from(news).innerJoin(media, eq(media.id, news.coverId)).where(published()).orderBy(desc(news.publishedAt), desc(news.id)).limit(n),
    db.select({ count: sql<number>`count(*)::int` }).from(news).where(published()),
  ]);
  return { items: rows.map((r) => toCardData(r, lang)), total: count };
}

/** Every published article's slugs and `updated_at`, for the sitemap (news fits in the root sitemap.xml — no split file needed yet, spec §7.5). */
export async function getNewsSitemapRows(): Promise<{ slug: Localized; updatedAt: Date }[]> {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife("hours");
  return db.select({ slug: news.slug, updatedAt: news.updatedAt }).from(news).where(published());
}

/** The full article by its (language-specific) slug, or null when it does not exist or is not published yet. */
export async function getNewsBySlug(slug: string, lang: Locale): Promise<NewsArticle | null> {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife("minutes");
  const [row] = await db
    .select({ ...cardColumns, body: news.body, videoUrl: news.videoUrl, updatedAt: news.updatedAt })
    .from(news)
    .innerJoin(media, eq(media.id, news.coverId))
    .where(and(sql`(${news.slug}->>${lang}) = ${slug}`, published()));
  if (!row) return null;
  const gallery = await db
    .select({ id: media.id, variants: media.variants, blur: media.blur })
    .from(newsImages)
    .innerJoin(media, eq(media.id, newsImages.mediaId))
    .where(eq(newsImages.newsId, row.id))
    .orderBy(newsImages.sort);
  return { ...toCardData(row, lang), slugs: row.slug, body: pick(row.body, lang), videoUrl: row.videoUrl, gallery, updatedAt: row.updatedAt };
}

const RELATED_COUNT = 3; // Figma 178:2547 (desktop) / 704:20420 (mobile): 3 "oxşar xəbərlər"

/** The most recent other published articles — no topical matching (spec does not ask for it). */
export async function getRelatedNews(excludeId: string, lang: Locale): Promise<NewsCardData[]> {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife("minutes");
  const rows = await db
    .select(cardColumns)
    .from(news)
    .innerJoin(media, eq(media.id, news.coverId))
    .where(and(published(), ne(news.id, excludeId)))
    .orderBy(desc(news.publishedAt), desc(news.id))
    .limit(RELATED_COUNT);
  return rows.map((r) => toCardData(r, lang));
}
