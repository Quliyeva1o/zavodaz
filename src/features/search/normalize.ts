// No "server-only", no DB: used by the SQL layer, the cached queries, the API route and unit tests.

export const SEARCH_MIN_LEN = 2;
export const SEARCH_MAX_LEN = 100;
/** Results per step of "Daha çox nəticəyə bax" and the first page. */
export const SEARCH_PAGE = 12;
export const SEARCH_MAX = 96;
export const SUGGEST_LIMIT = 6;
const MAX_TOKENS = 6;

// Same mapping as the SQL function az_norm (drizzle/0007): 15 letters → 15 letters.
const FROM = "ƏəIıİÖöÜüĞğŞşÇç";
const TO = "eeiiioouuggsscc";
const MAP = new Map([...FROM].map((c, i) => [c, TO[i]]));

/**
 * Fold Azerbaijani letters to ASCII and lower-case: `Şəki` and `seki` meet. Mapping first, then toLowerCase, so
 * `İ` never turns into `i` + combining dot. Gives the same string as SQL `az_norm`.
 */
export function azNormalize(s: string): string {
  let out = "";
  for (const ch of s) out += MAP.get(ch) ?? ch;
  return out.toLowerCase();
}

/**
 * Normalised words of the query (≤ 6, each ≥ 2 chars): the query is cut to 100 characters first. A 1-letter
 * word is dropped rather than turned into a `:*` prefix — "a:*" would scan most of the GIN index (R-final: a
 * single short word made every query after it a cache miss too, since the cache key is the joined token list).
 */
export function searchTokens(q: string): string[] {
  const words = azNormalize(q.trim().slice(0, SEARCH_MAX_LEN)).match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.filter((w) => w.length >= SEARCH_MIN_LEN).slice(0, MAX_TOKENS);
}

/**
 * Prefix tsquery text for `to_tsquery('simple', …)`: `agro:* & trade:*`. Words are only letters and digits, so user
 * text never reaches the tsquery syntax. `null` when there are no words.
 */
export function toPrefixTsQuery(q: string): string | null {
  const tokens = searchTokens(q);
  return tokens.length ? tokens.map((t) => `${t}:*`).join(" & ") : null;
}

/** The cache key and trigram input: normalised words with single spaces; "" when the query is too short to search. */
export function normalizeQuery(q: string): string {
  const norm = searchTokens(q).join(" ");
  return norm.length >= SEARCH_MIN_LEN ? norm : "";
}
