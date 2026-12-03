import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import type { NewsCardData } from "@/features/news/queries";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { FeaturedNewsCard } from "@/components/news/featured-news-card";
import { NewsCard } from "@/components/news/news-card";

/**
 * Figma 52:3617 (desktop) / 670:18848 (mobile): title + "Hamısına bax" (home.viewAll, same button as the other
 * home sections), then one 3-column grid (gap 30 desktop / stacked, gap 20 mobile) holding 5 cards: the 1st spans
 * 2 columns as the featured card (desktop only — mobile 670:18839 is already a plain card, so item 0 renders
 * twice, each hidden on the other breakpoint); the 5th card is desktop-only (mobile shows 4, Figma 670:18848).
 */
export function NewsSection({ lang, items }: { lang: Locale; items: NewsCardData[] }) {
  const t = dict(lang);
  return (
    <section data-figma="home-news" aria-labelledby="home-news-title">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <h2 id="home-news-title" className="text-mob-h2 text-brand-950 lg:text-h2">
          {t.nav.news}
        </h2>
        <a href={href("news", lang)} className={buttonClass("soft", "md", "w-full lg:w-[164px] lg:shrink-0")}>
          {t.home.viewAll}
          <Icon name="caret-right" size={20} />
        </a>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-5 lg:mt-8 lg:grid-cols-3 lg:gap-[30px]">
        <div className="hidden lg:col-span-2 lg:block">
          <FeaturedNewsCard data={items[0]} lang={lang} />
        </div>
        <div className="lg:hidden">
          <NewsCard data={items[0]} lang={lang} priority />
        </div>
        {items[1] && <NewsCard data={items[1]} lang={lang} priority />}
        {items[2] && <NewsCard data={items[2]} lang={lang} />}
        {items[3] && <NewsCard data={items[3]} lang={lang} />}
        {items[4] && (
          <div className="max-lg:hidden">
            <NewsCard data={items[4]} lang={lang} />
          </div>
        )}
      </div>
    </section>
  );
}
