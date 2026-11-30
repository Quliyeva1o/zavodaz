import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import type { FactoryCardData } from "@/features/catalog/types";
import { CAROUSEL_MAX, dotCount } from "@/features/home/sections";
import { FactoryCard } from "@/components/catalog/factory-card";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { CarouselDots } from "./carousel-dots";

type Props = { lang: Locale; id: string; title: string; viewAllHref: string; items: FactoryCardData[]; figma: string };

/**
 * Figma 449:13537 / 29:720 (desktop: title H2 40/46 with "Hamısına bax" 164×40 at the right, bottom aligned; 32 below it
 * 4 columns × 3 rows of cards, gap 20) and 682:19619 (mobile: title 24/29.76, the button full width 16 below, the carousel 16 below:
 * 175-wide cards, gap 10, scroll-snap, running to the screen edge; dots 32 under it). The carousel holds the first 10 cards,
 * desktop all 12. Columns: 3 from `lg`, 4 from 85rem = 1360px (as the search page), so the cards never get narrower than the Figma 315 by much.
 */
export function FactorySection({ lang, id, title, viewAllHref, items, figma }: Props) {
  const t = dict(lang);
  const dots = dotCount(items.length);
  return (
    <section data-figma={figma} aria-labelledby={`${id}-title`}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <h2 id={`${id}-title`} className="text-mob-h2 text-brand-950 lg:text-h2">
          {title}
        </h2>
        <a href={viewAllHref} className={buttonClass("soft", "md", "w-full lg:w-[164px] lg:shrink-0")}>
          {t.home.viewAll}
          <Icon name="caret-right" size={20} />
        </a>
      </div>
      <div
        id={`${id}-cards`}
        className="-mx-4 mt-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:mt-8 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0 min-[85rem]:grid-cols-4 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, i) => (
          <div key={item.id} className={`w-[175px] shrink-0 snap-start scroll-ml-4 lg:w-auto ${i >= CAROUSEL_MAX ? "max-lg:hidden" : ""}`}>
            <FactoryCard data={item} lang={lang} variant="carousel" />
          </div>
        ))}
      </div>
      {dots > 1 && <CarouselDots target={`${id}-cards`} count={dots} />}
    </section>
  );
}
