import type { MetadataRoute } from "next";
import { getLandingCounts } from "@/features/catalog/queries";
import { FACTORY_TYPES } from "@/features/catalog/types";
import { getNewsSitemapRows } from "@/features/news/queries";
import { getPagesUpdatedAt } from "@/features/pages/queries";
import { PAGE_KEYS, type PageKey } from "@/features/pages/types";
import { locales, type Localized } from "@/i18n/config";
import { alternates, newsHref, recommendedHref, typeHref, type RouteKey } from "@/i18n/routes";
import { localizedEntries } from "@/lib/sitemap-entries";

const PUBLIC_STATIC: RouteKey[] = ["home", "catalog", "terms", "privacy", "help", "tariffs", "contact"];
const isPageKey = (route: RouteKey): route is PageKey => (PAGE_KEYS as string[]).includes(route);

/** One sitemap entry per language of a page, each with the full hreflang set. */
const entries = (urls: Localized, lastModified?: string | Date): MetadataRoute.Sitemap => localizedEntries((l) => urls[l], lastModified);

const perLocale = (path: (l: (typeof locales)[number]) => string) => Object.fromEntries(locales.map((l) => [l, path(l)])) as Localized;

/**
 * Static pages, the catalog (list, "Tövsiyə edilənlər", the 6 type pages), the type × city / type × industry
 * landings with at least one published factory, and published news (each language's own slug). Factories and
 * products are their own split files (app/sitemaps/factories, app/sitemaps/products, generateSitemaps); a
 * vacancy sitemap follows in a later step.
 * <lastmod> of a DB-backed page is its pages.updated_at (cached, refreshed when the page is saved);
 * the home page and the catalog URLs have none (no single source of change).
 * The protocol limit is 50 000 URLs per file: today 6 types × ~80 cities/industries × 3 languages, plus news
 * (spec's 5 000-article load test × 3 = 15 000), stays well under it, so one file is enough. Beyond that, split
 * news too with generateSitemaps(), the same way factories/products already are.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [updatedAt, landings, newsRows] = await Promise.all([getPagesUpdatedAt(), getLandingCounts(), getNewsSitemapRows()]);
  const statics = PUBLIC_STATIC.flatMap((route) => entries(alternates(route), isPageKey(route) ? updatedAt[route] : undefined));
  const catalog = [
    ...entries(perLocale(recommendedHref)),
    ...FACTORY_TYPES.flatMap((type) => entries(perLocale((l) => typeHref(type, l)))),
    ...landings.filter((x) => x.count >= 1).flatMap((x) => entries(perLocale((l) => typeHref(x.type, l, x.slug)))),
  ];
  const news = newsRows.flatMap((n) => entries(perLocale((l) => newsHref(n.slug[l], l)), n.updatedAt));
  return [...statics, ...catalog, ...news];
}
