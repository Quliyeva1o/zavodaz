import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { searchHref, type SearchTab } from "@/i18n/routes";
import { SEARCH_MAX, SEARCH_PAGE } from "@/features/search/normalize";
import type { FactoryCardData } from "@/features/catalog/types";
import { FactoryCard } from "@/components/catalog/factory-card";

/**
 * Figma 178:2584: 4 columns of 315 cards, gap 20 (mobile 1 column, gap 16), then "Daha çox nəticəyə bax" 244×40
 * (stroke gray-200, r4) 48 under the grid (mobile 24). The button is a link to `?n=+12#n-<first new card>`: no JS,
 * and the page opens at the new cards. Each card has an `id="n-<position>"`.
 */
export function SearchResults({ lang, q, tab, items, n, total }: { lang: Locale; q: string; tab: SearchTab; items: FactoryCardData[]; n: number; total: number }) {
  const hasMore = total > n && n < SEARCH_MAX;
  return (
    <>
      <div data-figma="search-grid" className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 min-[1360px]:grid-cols-4">
        {items.map((item, i) => (
          <div key={item.id} id={`n-${i + 1}`} className="scroll-mt-4">
            <FactoryCard data={item} lang={lang} priority={i < 4} />
          </div>
        ))}
      </div>
      {hasMore && (
        <a
          href={`${searchHref(lang, q, tab, n + SEARCH_PAGE)}#n-${n + 1}`}
          data-figma="search-more"
          className="mx-auto flex h-10 w-full items-center justify-center rounded-[4px] border border-gray-200 px-[9px] text-body-md text-brand-950 lg:mt-6 lg:w-[244px]"
        >
          {dict(lang).search.more}
        </a>
      )}
    </>
  );
}
