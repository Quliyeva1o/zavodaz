// Public news reads. Server only ("use cache").
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { desc, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { media, news } from "@/db/schema";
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

const HOME_COUNT = 5; // Figma 52:3617: 1 featured + 4 cards (mobile shows the first 4 only, CSS-hidden)

/**
 * Published (not draft, not scheduled) news for the home "Xəbərlər" section, newest first.
 * "now" is fixed at cache-population time (cacheLife("minutes")), same accepted lag as banners/queries.ts.
 */
export async function getHomeNews(lang: Locale): Promise<NewsCardData[]> {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife("minutes");
  const rows = await db
    .select({
      id: news.id,
      slug: news.slug,
      title: news.title,
      excerpt: news.excerpt,
      publishedAt: news.publishedAt,
      coverId: news.coverId,
      coverVariants: media.variants,
      coverBlur: media.blur,
    })
    .from(news)
    .innerJoin(media, eq(media.id, news.coverId))
    .where(lte(news.publishedAt, new Date()))
    .orderBy(desc(news.publishedAt), desc(news.id))
    .limit(HOME_COUNT);
  return rows.map((r) => ({
    id: r.id,
    slug: pick(r.slug as Localized, lang),
    title: pick(r.title as Localized, lang),
    excerpt: pick(r.excerpt as Localized, lang),
    publishedAt: r.publishedAt!,
    cover: { id: r.coverId, variants: r.coverVariants, blur: r.coverBlur },
  }));
}
