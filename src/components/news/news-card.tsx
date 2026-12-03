import type { Locale } from "@/i18n/config";
import { newsHref } from "@/i18n/routes";
import { formatDay } from "@/features/factory/view";
import { mediaSrc, mediaSrcSet } from "@/features/media/url";
import type { NewsCardData } from "@/features/news/queries";

/**
 * Figma "Card" 178:2567/2568 (420×457: image 420×300 r10, pad 14; date 14/21 gray-500, title 22/28.16 500, excerpt
 * 16/24 gray-700) / mobile 288×336 (image 288×203). One link per card, the whole card; `shadow-card`, no border.
 */
export function NewsCard({ data, lang, priority = false }: { data: NewsCardData; lang: Locale; priority?: boolean }) {
  return (
    <article data-figma="news-card" className="flex flex-col gap-4 rounded-[10px] shadow-card">
      <a href={newsHref(data.slug, lang)} className="flex flex-col gap-4">
        <div
          className="relative aspect-[288/203] w-full overflow-hidden rounded-[10px] bg-photo-placeholder bg-cover lg:aspect-[420/300]"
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
        <div className="flex flex-col gap-1.5">
          <span className="text-body-sm text-gray-500">{formatDay(data.publishedAt)}</span>
          <h3 className="line-clamp-2 text-subtitle-1-medium text-brand-950">{data.title}</h3>
          <p className="line-clamp-2 text-body-md text-gray-700">{data.excerpt}</p>
        </div>
      </a>
    </article>
  );
}
