// News matches for the search page's "Xəbərlər" tab (plan docs/09 §Tapşırıq 5). Uncached raw SQL, same
// uncached/cached split as factories (search-sql.ts / queries.ts), called by queries.ts and the DB test.
//
// A simpler match than factories (no trigram typo net, no separate "product" branch — news is a secondary
// search tab at a much smaller scale, spec does not ask for typo tolerance here): the generated search_vector
// (title weight A, excerpt weight B) against the same prefix tsquery every tab uses, published articles only.
import { sql, type SQL } from "drizzle-orm";
import type { Locale } from "@/i18n/config";
import { pick, type Localized } from "@/i18n/config";
import type { AnyPgDb } from "@/lib/cache/tag-store";
import { normalizeQuery, toPrefixTsQuery } from "./normalize";
import type { NewsCardData } from "@/features/news/queries";

type NewsRow = {
  id: string;
  slug: Localized;
  title: Localized;
  excerpt: Localized;
  // db.execute() is the raw driver, unlike db.select() (Drizzle's query builder): it does not map timestamp
  // columns to Date (postgres.js text format, "2020-01-01 06:00:00+00") — cast explicitly below, same as the
  // existing `Number(r.ratingAvg)` cast in catalog-sql.ts toCardData for the same reason.
  publishedAt: string;
  coverId: string;
  coverVariants: number[];
  coverBlur: string;
};

const tsq = (q: string): SQL | null => {
  const norm = normalizeQuery(q);
  const ts = norm ? toPrefixTsQuery(norm) : null;
  return ts ? sql`to_tsquery('simple', ${ts})` : null;
};

/** Published news matching `q`, newest-relevance first; `limit` rows, no offset (spec §6.2). */
export async function searchNews(db: AnyPgDb, q: string, limit: number, lang: Locale): Promise<NewsCardData[]> {
  const query = tsq(q);
  if (!query || limit < 1) return [];
  const rows = (await db.execute(sql`
    select n.id, n.slug, n.title, n.excerpt, n.published_at as "publishedAt",
      m.id as "coverId", m.variants as "coverVariants", m.blur as "coverBlur"
    from news n
    join media m on m.id = n.cover_id
    where n.published_at <= now() and n.search_vector @@ ${query}
    order by ts_rank(n.search_vector, ${query}) desc, n.published_at desc, n.id desc
    limit ${limit}`)) as unknown as NewsRow[];
  return rows.map((r) => ({
    id: r.id,
    slug: pick(r.slug, lang),
    title: pick(r.title, lang),
    excerpt: pick(r.excerpt, lang),
    publishedAt: new Date(r.publishedAt),
    cover: { id: r.coverId, variants: r.coverVariants, blur: r.coverBlur },
  }));
}

/** How many published news match `q` (for the tab's default-tab decision — the count itself is not shown, spec §9.7). */
export async function countNews(db: AnyPgDb, q: string): Promise<number> {
  const query = tsq(q);
  if (!query) return 0;
  const [row] = (await db.execute(sql`
    select count(*)::int as n from news where published_at <= now() and search_vector @@ ${query}`)) as unknown as { n: number }[];
  return row?.n ?? 0;
}
