// No "server-only" import here (unlike queries.ts): kept unit-testable (tests/unit/news-params.test.ts).
export const NEWS_PAGE = 12;
export const NEWS_MAX = 96;

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

/** `n` for `/xeberler`: rounded up to a multiple of NEWS_PAGE within NEWS_PAGE–NEWS_MAX, junk → NEWS_PAGE (search/params.ts naxışı). */
export function parseNewsListParams(sp: Params): { n: number } {
  const raw = /^\d{1,6}$/.test(first(sp.n)) ? Number(first(sp.n)) : 0;
  const n = Math.min(NEWS_MAX, Math.max(NEWS_PAGE, Math.ceil(raw / NEWS_PAGE) * NEWS_PAGE));
  return { n };
}
