// No server imports: unit-tested directly and shared by the page and the API route.
import type { Locale } from "@/i18n/config";
import { SEARCH_TABS, searchTabSegment, type SearchTab } from "@/i18n/routes";
import { SEARCH_MAX, SEARCH_MAX_LEN, SEARCH_PAGE } from "./normalize";

type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

/**
 * The results page query: `q` trimmed and cut to 100; `tab` the language's segment (`fabrikler`) or null (the page then
 * picks the first tab with results); `n` rounded up to a multiple of 12 within 12–96, junk → 12 (so arbitrary values never
 * reach the cache key).
 */
export function parseSearchParams(sp: SearchParams, lang: Locale): { q: string; tab: SearchTab | null; n: number } {
  const q = first(sp.q).trim().slice(0, SEARCH_MAX_LEN);
  const segment = first(sp.tab);
  const tab = SEARCH_TABS.find((t) => searchTabSegment(t, lang) === segment) ?? null;
  const raw = /^\d{1,6}$/.test(first(sp.n)) ? Number(first(sp.n)) : 0;
  const n = Math.min(SEARCH_MAX, Math.max(SEARCH_PAGE, Math.ceil(raw / SEARCH_PAGE) * SEARCH_PAGE));
  return { q, tab, n };
}
