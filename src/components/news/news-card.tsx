import type { Locale } from "@/i18n/config";
import { newsHref } from "@/i18n/routes";
import { formatDay } from "@/features/factory/view";
import { mediaSrc, mediaSrcSet } from "@/features/media/url";
import type { NewsCardData } from "@/features/news/queries";

/**
 * Figma "Card" 178:2574 (420×457, r10, image→text gap 16, date→title gap 6, (date+title)→excerpt gap 10: image
 * 420×300, date 14/21 gray-500, title 22/28.16 500, excerpt 16/24 gray-700) / mobile 704:20187 (288×336, r6,
 * image→text gap 10, date→title gap 4, (date+title)→excerpt gap 10: image 288×204, title 18/23.04, excerpt 14/21).
 * One link per card, the whole card; no shadow, no border (controller: the shared `shadow-card` blur bled visibly
 * into the small inter-card gap when several cards sit close together, unlike Figma's own flat render — user
 * decision 2026-12-24: drop the shadow on this card rather than retune the shared token every other card uses).
 */
export function NewsCard({ data, lang, priority = false }: { data: NewsCardData; lang: Locale; priority?: boolean }) {
  return (
    <article data-figma="news-card" className="flex flex-col gap-4 rounded-[6px] lg:rounded-[10px]">
      <a href={newsHref(data.slug, lang)} className="flex flex-col gap-2.5 lg:gap-4">
        <div
          className="relative aspect-[288/203] w-full overflow-hidden rounded-[6px] bg-photo-placeholder bg-cover lg:aspect-[420/300] lg:rounded-[10px]"
          style={{ backgroundImage: `url("${data.cover.blur}")` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- own /media route with WebP variants and blur placeholder */}
          <img
            src={mediaSrc(data.cover, 420)}
            srcSet={mediaSrcSet(data.cover)}
            sizes="(min-width:1024px) 420px, 288px"
            alt=""
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-1 lg:gap-1.5">
            <span className="text-body-sm text-gray-500">{formatDay(data.publishedAt)}</span>
            <h3 className="line-clamp-2 text-mob-subtitle text-brand-950 lg:text-subtitle-1-medium">{data.title}</h3>
          </div>
          <p className="line-clamp-2 text-body-sm text-gray-700 lg:text-body-md">{data.excerpt}</p>
        </div>
      </a>
    </article>
  );
}
