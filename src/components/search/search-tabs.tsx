import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { SEARCH_TABS, searchHref, type SearchTab } from "@/i18n/routes";

/**
 * Figma desktop "Frame 26085749" 1056:45684 (806×52): segmented pill, container #F7F7F8 r500 pad 4, tabs 44 high
 * pad 10/16, 18/24.3 — the active one white with ink text, the others gray-500; mobile 1056:47353: wrapping
 * pills 36 high (14/21), active brand-200, the others gray-50 with a 1px gray-200 stroke inside. Every tab is a
 * plain link, so the page works without JavaScript; the counts are not shown (Figma has none).
 */
export function SearchTabs({ lang, q, active }: { lang: Locale; q: string; active: SearchTab }) {
  const t = dict(lang);
  const label = (tab: SearchTab) => (tab === "news" ? t.search.news : t.factoryTypes[tab]);
  return (
    <nav
      aria-label={t.search.tabs}
      data-figma="search-tabs"
      className="flex flex-wrap gap-2.5 lg:w-fit lg:flex-nowrap lg:gap-0 lg:rounded-full lg:bg-gray-50 lg:p-1"
    >
      {SEARCH_TABS.map((tab) => {
        const on = tab === active;
        return (
          <a
            key={tab}
            href={searchHref(lang, q, tab)}
            aria-current={on ? "page" : undefined}
            className={`flex h-9 items-center justify-center rounded-full px-4 text-body-sm lg:h-11 lg:text-subtitle-3 ${
              on
                ? "bg-brand-200 text-brand-950 lg:bg-white"
                : "bg-gray-50 text-brand-950 ring-1 ring-inset ring-gray-200 lg:text-gray-500 lg:ring-0"
            }`}
          >
            {label(tab)}
          </a>
        );
      })}
    </nav>
  );
}
