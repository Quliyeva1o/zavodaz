import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href, SEARCH_TABS, type SearchTab } from "@/i18n/routes";
import { FACTORY_TYPES } from "@/features/catalog/types";
import { parseSearchParams } from "@/features/search/params";
import { getNewsSearchCount, getSearchCounts, getSearchNewsResults, getSearchResults } from "@/features/search/queries";
import { SITE_NAME } from "@/features/pages/seo-title";
import { PageShell } from "@/components/page/page-shell";
import { SearchEmpty } from "@/components/search/search-empty";
import { SearchNewsResults } from "@/components/search/search-news-results";
import { SearchResults } from "@/components/search/search-results";
import { SearchTabs } from "@/components/search/search-tabs";

// Blocking render, as the catalog (step-3 ruling R12): the results must be in the HTML without JavaScript.
export const instant = false;

/** `noindex, follow`, no canonical (spec 7.3): the search page is not meant for the index, but Google must see the tag. */
export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const s = dict(lang).search;
  const { q } = parseSearchParams(await searchParams, lang);
  return {
    title: `${q ? s.title.replace("{q}", () => q) : s.titleEmpty} | ${SITE_NAME}`,
    description: s.description,
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const lang = (await params).lang as Locale;
  const s = dict(lang).search;
  const parsed = parseSearchParams(await searchParams, lang);
  const { q, n } = parsed;

  // The counts decide the default tab (the first type with results, else Xəbərlər) and whether "Daha çox" is needed; not shown (Figma has none).
  const [counts, newsCount] = await Promise.all([getSearchCounts(q), getNewsSearchCount(q)]);
  const tab: SearchTab = parsed.tab ?? FACTORY_TYPES.find((t) => counts[t] > 0) ?? (newsCount > 0 ? "news" : SEARCH_TABS[0]);
  const items = tab === "news" ? [] : await getSearchResults(q, tab, n);
  const newsItems = tab === "news" ? await getSearchNewsResults(q, n, lang) : [];

  return (
    <PageShell lang={lang} title={s.crumb} currentPath={href("search", lang)} heading={false} figma="search">
      <div data-figma="search-main" className="flex flex-col gap-6">
        <h1 className="text-mob-h2 text-brand-950 lg:text-h4">{q ? s.heading.replace("{q}", () => q) : s.headingEmpty}</h1>
        <SearchTabs lang={lang} q={q} active={tab} />
        <section aria-label={s.results} className="flex flex-col gap-6">
          {tab === "news" ? (
            newsItems.length > 0 ? (
              <SearchNewsResults lang={lang} q={q} items={newsItems} n={n} total={newsCount} />
            ) : (
              <div className="lg:mt-2">
                <SearchEmpty lang={lang} />
              </div>
            )
          ) : items.length > 0 ? (
            <SearchResults lang={lang} q={q} tab={tab} items={items} n={n} total={counts[tab]} />
          ) : (
            <div className="lg:mt-2">
              <SearchEmpty lang={lang} />
            </div>
          )}
        </section>
      </div>
    </PageShell>
  );
}
