import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { NEWS_MAX, NEWS_PAGE } from "@/features/news/params";
import type { NewsCardData } from "@/features/news/queries";
import { FeaturedNewsCard } from "./featured-news-card";
import { NewsCard } from "./news-card";

/**
 * Figma 165:2429 (desktop) / 704:19938 (mobile): the same 3-column grid as the home section (gap 30/20), but every
 * fetched item renders (no 4/5 cap) — CSS auto-flow puts item 1 in the featured row's 3rd column, the rest in rows
 * of 3. "Daha çox göstər" 244×40 (search/search-results.tsx naxışı: `?n=+12#n-<first new card>`, JS-siz).
 */
export function NewsListGrid({ lang, items, n, total }: { lang: Locale; items: NewsCardData[]; n: number; total: number }) {
  const t = dict(lang).news;
  const hasMore = total > n && n < NEWS_MAX;
  const [first, ...rest] = items;
  return (
    <>
      <div data-figma="news-grid" className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-[30px]">
        {first && (
          <>
            <div className="hidden lg:col-span-2 lg:block">
              <FeaturedNewsCard data={first} lang={lang} />
            </div>
            <div className="lg:hidden">
              <NewsCard data={first} lang={lang} priority />
            </div>
          </>
        )}
        {rest.map((item, i) => (
          <div key={item.id} id={`n-${i + 2}`} className="scroll-mt-4">
            <NewsCard data={item} lang={lang} priority={i < 3} />
          </div>
        ))}
      </div>
      {hasMore && (
        <a
          href={`${href("news", lang)}?n=${n + NEWS_PAGE}#n-${n + 1}`}
          data-figma="news-more"
          className="mx-auto flex h-10 w-full items-center justify-center rounded-[4px] border border-gray-200 px-[9px] text-body-md text-brand-950 lg:mt-6 lg:w-[244px]"
        >
          {t.more}
        </a>
      )}
    </>
  );
}
