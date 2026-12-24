import { newsHref } from "@/i18n/routes";
import type { Locale } from "@/i18n/config";
import { formatDay } from "@/features/factory/view";
import { mediaSrc, mediaSrcSet } from "@/features/media/url";
import type { NewsCardData } from "@/features/news/queries";

/**
 * Figma "Frame 26085731" 1056:43193 (870×457, desktop only — the mobile version is a plain `NewsCard`, Figma
 * 670:18839): full-bleed cover with a white overlay panel (bottom-left, pad 24, r12, ~572 wide) holding date,
 * title and excerpt; date→title gap 6, (date+title)→excerpt gap 10 (Figma "Frame 18" 1056:43195). The two small
 * icon buttons and the dot row Figma shows next to them have no stated purpose and are left out (controller:
 * simplest reasonable choice, spec/analysis do not mention them) — the 16 gap after that row is theirs, not ours.
 */
export function FeaturedNewsCard({ data, lang }: { data: NewsCardData; lang: Locale }) {
  return (
    <article data-figma="news-featured" className="relative aspect-[870/457] w-full overflow-hidden rounded-[16px] bg-photo-placeholder bg-cover" style={{ backgroundImage: `url("${data.cover.blur}")` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- own /media route with WebP variants and blur placeholder */}
      <img
        src={mediaSrc(data.cover, 870)}
        srcSet={mediaSrcSet(data.cover)}
        sizes="870px"
        alt=""
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 size-full object-cover"
      />
      <a href={newsHref(data.slug, lang)} className="absolute inset-x-5 bottom-5 flex max-w-[572px] flex-col gap-2.5 rounded-xl bg-white p-6">
        <div className="flex flex-col gap-1.5">
          <span className="text-body-sm text-gray-500">{formatDay(data.publishedAt)}</span>
          <h3 className="line-clamp-2 text-subtitle-1-medium text-brand-950">{data.title}</h3>
        </div>
        <p className="line-clamp-2 text-body-md text-gray-700">{data.excerpt}</p>
      </a>
    </article>
  );
}
