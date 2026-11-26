import { NextResponse, type NextRequest } from "next/server";
import { hasLocale, type Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { factoryHref } from "@/i18n/routes";
import { SEARCH_MAX_LEN } from "@/features/search/normalize";
import { getSuggestions } from "@/features/search/queries";

/**
 * GET /api/search/suggest?q=…&lang=az — live suggestions (spec 9.7): up to 6 factories, name + localized type + link.
 * A query under 2 characters never reaches the database (the cached query returns []); a wrong `lang` means az.
 * No rate limit: the answer is cached for a minute, the query is cut to 100 characters and the SQL runs on indexes.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const langParam = params.get("lang") ?? "";
  const lang: Locale = hasLocale(langParam) ? langParam : "az";
  const q = (params.get("q") ?? "").slice(0, SEARCH_MAX_LEN);
  const types = dict(lang).factoryType;
  const rows = await getSuggestions(q);
  const items = rows.map((r) => ({ name: r.name, typeLabel: types[r.type], href: factoryHref(r.slug, lang) }));
  return NextResponse.json({ items }, { headers: { "Cache-Control": "public, max-age=60" } });
}
