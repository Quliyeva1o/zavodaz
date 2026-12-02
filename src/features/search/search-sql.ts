import { sql, type SQL } from "drizzle-orm";
import { toCardData, type CardRow } from "@/features/catalog/catalog-sql";
import { FACTORY_TYPES } from "@/features/catalog/types";
import type { FactoryCardData, FactoryType } from "@/features/catalog/types";
import type { AnyPgDb } from "@/lib/cache/tag-store";
import { normalizeQuery, SEARCH_MAX, toPrefixTsQuery } from "./normalize";

// No "server-only" and no next/cache: the uncached SQL, called by ./queries.ts, by scripts/perf/search.mts and by the DB test
// (tests/e2e/search-query.spec.ts) inside a rolled-back transaction.
//
// A factory matches when (published only):
//   1. its search_vector (name A, legal name B, about C) matches the prefix tsquery `agro:* & tra:*`, or
//   2. its folded name is trigram-close to the query (pg_trgm word_similarity, `<%`; without pg_trgm: the name starts with the
//      query) — a typo net, used only for queries of ≥ 4 letters and only while branches 1 and 3 give fewer than SEARCH_MAX hits
//      (a broad query needs no net, and scanning the trigram index for it costs ~14 ms), or
//   3. one of its published products matches the tsquery (search results and counts only; for queries of ≥ 3 letters — a two-letter
//      prefix over every product is noise that costs ~30 ms).
// Every branch is its own indexed SELECT (an OR across them would force a scan of the table).

export type SearchOptions = { q: string; type: FactoryType | null; limit: number; trigram?: boolean };

let trigramPromise: Promise<boolean> | undefined;
/** Is pg_trgm installed? Asked once per process. */
export function hasTrigram(db: AnyPgDb): Promise<boolean> {
  trigramPromise ??= db
    .execute<{ ok: boolean }>(sql`select exists (select 1 from pg_extension where extname = 'pg_trgm') as ok`)
    .then((rows) => (rows as unknown as { ok: boolean }[])[0]?.ok === true)
    .catch((error) => {
      trigramPromise = undefined; // do not remember a failed check
      throw error;
    });
  return trigramPromise;
}

const TRIGRAM_MIN_LEN = 4;
const PRODUCT_MIN_LEN = 3;

/**
 * `second`: the typo net — `trigram` (pg_trgm), `prefix` (no pg_trgm: the name starts with the query) or `none` (short query: the
 * tsquery prefix is enough). `products`: do products take part.
 */
type Parts = { tsq: SQL; tsqA: SQL; norm: string; second: "trigram" | "prefix" | "none"; products: boolean };

async function parts(db: AnyPgDb, q: string, trigram: boolean | undefined): Promise<Parts | null> {
  const norm = normalizeQuery(q);
  const ts = norm ? toPrefixTsQuery(norm) : null;
  if (!ts) return null;
  const hasTrgm = trigram ?? (await hasTrigram(db));
  const second = !hasTrgm ? "prefix" : norm.length >= TRIGRAM_MIN_LEN ? "trigram" : "none";
  // `tsqA`: the same words, matching only the name weight (A): a cheap "the name hits" test.
  const tsA = ts.replaceAll(":*", ":*A");
  return {
    tsq: sql`to_tsquery('simple', ${ts})`,
    tsqA: sql`to_tsquery('simple', ${tsA})`,
    norm,
    second,
    products: norm.length >= PRODUCT_MIN_LEN,
  };
}

/** `pm`: ids of the factories with a matching published product (a materialised CTE; empty for short queries). */
const pmCte = (p: Parts): SQL =>
  p.products
    ? sql`pm as materialized (select distinct factory_id from products where status = 'published' and search_vector @@ ${p.tsq})`
    : sql`pm as materialized (select null::uuid as factory_id where false)`;

/**
 * True while the exact matches (prefix tsquery hits + product hits, counted up to SEARCH_MAX) are fewer than SEARCH_MAX: only then the
 * typo net runs. It does not depend on the type filter, so counts, results and the tabs agree. An uncorrelated scalar subquery:
 * Postgres evaluates it once and skips the whole branch (One-Time Filter) when it is false.
 */
const fuzzyGate = (p: Parts): SQL => sql`(
  (select count(*) from (select 1 from factories g where g.status = 'published' and g.search_vector @@ ${p.tsq} limit ${SEARCH_MAX}) a)
  + (select count(*) from (select 1 from pm limit ${SEARCH_MAX}) b)) < ${SEARCH_MAX}`;

/** The name-based typo-net condition on alias `f` (null when there is no net). */
const netMatch = (p: Parts): SQL | null =>
  p.second === "trigram"
    ? sql`${p.norm}::text <% az_norm(f.name)`
    : p.second === "prefix"
      ? sql`az_norm(f.name) like ${`${p.norm}%`}` // the words are letters and digits only: no LIKE wildcards
      : null;

/** Factory ids matching by the factory's own text (branches 1 and 2). Needs the `pm` CTE for the gate. */
const ownIds = (p: Parts): SQL => {
  const net = netMatch(p);
  return sql`
    select f.id from factories f where f.status = 'published' and f.search_vector @@ ${p.tsq}
    ${net ? sql`union select f.id from factories f where ${fuzzyGate(p)} and f.status = 'published' and ${net}` : sql``}`;
};

/** The default catalog order, the tie-break of every search order (user decision 2026-11-17). */
const defaultOrder = sql`f.tariff_rank desc, f.verified desc, f.created_at desc, f.id desc`;

/**
 * Score of a search hit = relevance of the factory's own text + PRODUCT_BONUS when a published product matches. Own text: a tsquery match
 * scores ts_rank (weights: name 1.0, legal name 0.4, about 0.2); ts_rank_cd needs ~20 µs a row with prefix terms (87 ms for 4 500 rows,
 * docs/perf/addim-4-axtaris.md), ts_rank 2 µs, hence ts_rank. A match only by trigram (a misspelling) scores half its word_similarity
 * (the fuzzyGate floor of 0.3 gives it ≥ 0.15) — this can outrank a weak real hit (an about-only match scores as low as ~0.1), a
 * known, accepted ranking nuance (R2), not a bug; a match only by prefix of the name or by a product scores 0.
 */
const PRODUCT_BONUS = 0.1;

/** Search results as catalog cards: relevance, then the default order; `limit` rows, no offset (spec §6.2 exception). */
export async function searchFactories(db: AnyPgDb, o: SearchOptions): Promise<FactoryCardData[]> {
  const p = await parts(db, o.q, o.trigram);
  if (!p || o.limit < 1) return [];
  // Each branch yields its hits with a score and the order columns, straight from the heap rows its index visits; a factory found by
  // several branches keeps its best score (no NOT-filters: re-testing every row of a branch against the others cost more than the
  // duplicates). `top` ranks these narrow rows only: carrying the wide `about` through a sort of thousands of matches spilled it to
  // disk. The cards of the `limit` winners are fetched afterwards.
  const typeFilter = o.type ? sql`and f.type = ${o.type}` : sql``;
  const cols = sql`f.id, f.tariff_rank, f.verified, f.created_at`;
  const net = netMatch(p);
  const netScore = p.second === "trigram" ? sql`0.5 * word_similarity(${p.norm}::text, az_norm(f.name))` : sql`0::real`;
  const branches = sql`
    select ${cols}, ts_rank(f.search_vector, ${p.tsq}) as s from factories f
      where f.status = 'published' and f.search_vector @@ ${p.tsq} ${typeFilter}
    ${
      net
        ? sql`union all
    select ${cols}, ${netScore} from factories f
      where ${fuzzyGate(p)} and f.status = 'published' and ${net} ${typeFilter}`
        : sql``
    }
    union all
    select ${cols}, 0::real from pm join factories f on f.id = pm.factory_id
      where f.status = 'published' ${typeFilter}`;
  const rows = await db.execute(sql`
    with ${pmCte(p)},
    own as (select id, tariff_rank, verified, created_at, max(s) as s from (${branches}) b group by id, tariff_rank, verified, created_at),
    top as (
      select own.id, own.s + (case when pm.factory_id is not null then ${PRODUCT_BONUS}::real else 0 end) as score,
        own.tariff_rank, own.verified, own.created_at
      from own left join pm on pm.factory_id = own.id
      order by score desc, own.tariff_rank desc, own.verified desc, own.created_at desc, own.id desc
      limit ${o.limit})
    select f.id, f.slug, f.name, f.about, f.type, f.verified, f.rating_avg as "ratingAvg",
      m.id as "coverId", m.variants as "coverVariants", m.blur as "coverBlur", m.width as "coverWidth", m.height as "coverHeight"
    from top
    join factories f on f.id = top.id
    left join media m on m.id = f.cover_id
    order by top.score desc, top.tariff_rank desc, top.verified desc, top.created_at desc, top.id desc`);
  return (rows as unknown as CardRow[]).map(toCardData);
}

/** Published matches per type (all six keys, zeros included). */
export async function countFactoriesByType(db: AnyPgDb, q: string, trigram?: boolean): Promise<Record<FactoryType, number>> {
  const counts = Object.fromEntries(FACTORY_TYPES.map((t) => [t, 0])) as Record<FactoryType, number>;
  const p = await parts(db, q, trigram);
  if (!p) return counts;
  const rows = await db.execute(sql`
    with ${pmCte(p)},
    cand as (${ownIds(p)} union select factory_id from pm)
    select f.type, count(*)::int as n from factories f join cand on cand.id = f.id
    where f.status = 'published' group by f.type`);
  for (const r of rows as unknown as { type: FactoryType; n: number }[]) counts[r.type] = Number(r.n);
  return counts;
}

export type Suggestion = { name: string; slug: string; type: FactoryType };

/**
 * Live suggestions: the same match without products. Names that hit come first, then the others, each group in the default order.
 * The name hits are taken first and alone (a broad prefix like "ba" fills the 6 from the default-order index at once, without ranking
 * thousands of matches); only when they are fewer than `limit` the rest is fetched from the indexed candidate set.
 */
export async function suggestFactories(db: AnyPgDb, q: string, limit: number, opts: { trigram?: boolean } = {}): Promise<Suggestion[]> {
  const p = await parts(db, q, opts.trigram);
  if (!p || limit < 1) return [];
  const named = (await db.execute(sql`
    select f.name, f.slug, f.type from factories f
    where f.status = 'published' and f.search_vector @@ ${p.tsqA}
    order by ${defaultOrder} limit ${limit}`)) as unknown as Suggestion[];
  if (named.length >= limit) return named;
  const rest = (await db.execute(sql`
    with ${pmCte({ ...p, products: false })},
    cand as (${ownIds(p)})
    select f.name, f.slug, f.type from factories f join cand on cand.id = f.id
    where f.status = 'published' and not (f.search_vector @@ ${p.tsqA})
    order by ${defaultOrder} limit ${limit - named.length}`)) as unknown as Suggestion[];
  return [...named, ...rest];
}
