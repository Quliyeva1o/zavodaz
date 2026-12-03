import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { searchHref } from "@/i18n/routes";
import { SEARCH_MAX, SEARCH_PAGE } from "@/features/search/normalize";
import type { NewsCardData } from "@/features/news/queries";
import { NewsCard } from "@/components/news/news-card";

/** Figma 182:5522: the "Xəbərlər" search tab is a plain 3-column grid (no featured card) — search-results.tsx naxışı. */
export function SearchNewsResults({ lang, q, items, n, total }: { lang: Locale; q: string; items: NewsCardData[]; n: number; total: number }) {
  const hasMore = total > n && n < SEARCH_MAX;
  return (
    <>
      <div data-figma="search-news-grid" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <div key={item.id} id={`n-${i + 1}`} className="scroll-mt-4">
            <NewsCard data={item} lang={lang} priority={i < 3} />
          </div>
        ))}
      </div>
      {hasMore && (
        <a
          href={`${searchHref(lang, q, "news", n + SEARCH_PAGE)}#n-${n + 1}`}
          data-figma="search-more"
          className="mx-auto flex h-10 w-full items-center justify-center rounded-[4px] border border-gray-200 px-[9px] text-body-md text-brand-950 lg:mt-6 lg:w-[244px]"
        >
          {dict(lang).search.more}
        </a>
      )}
    </>
  );
}
