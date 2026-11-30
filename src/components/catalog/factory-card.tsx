import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { factoryHref } from "@/i18n/routes";
import { mediaSrc, mediaSrcSet } from "@/features/media/url";
import type { FactoryCardData } from "@/features/catalog/types";
import { Icon } from "@/components/ui/icon";
import { Stars } from "./stars";

/**
 * Figma desktop "Card" 281:7099 (315×429) and mobile "Mob" 736:23882 (288×320):
 * white, shadow-card, r24 (mobile r20), pad 14/14/16/14 (mobile 12/12/14/12), gap 10; image 287×213 r10 (mobile 264×195);
 * "Təsdiqlənib" badge in the image corner: at least 82 / 100 wide (Figma Frame 16), content centred; the side padding
 * (6 / 7.5) is just small enough that the AZ and RU words keep that exact width, a longer word widens the badge;
 * type · name · description (desktop 2 lines, mobile 1); stars;
 * "Ətraflı" (desktop only). Text boxes as Figma rounds them: name 20 / 28 (line 20.48 / 28.16), mobile description 17
 * (line 16.8) — so the card is exactly 320 / 429 high and rows do not drift.
 * One link per card: the name, stretched over the whole card.
 * `variant="carousel"` (home page mobile carousel, Figma "Mob" 682:19624, 175×267): below `lg` only, image 151×125 r8 and a
 * two-line description (34 high); the desktop card is the same.
 */
export function FactoryCard({ data, lang, priority = false, variant = "default" }: { data: FactoryCardData; lang: Locale; priority?: boolean; variant?: "default" | "carousel" }) {
  const t = dict(lang);
  const c = t.catalog;
  const cover = data.cover;
  const carousel = variant === "carousel";
  return (
    <article
      data-figma="card"
      data-type={data.type}
      className="relative flex flex-col gap-2.5 rounded-[20px] bg-white px-3 pb-3.5 pt-3 shadow-card lg:rounded-3xl lg:px-3.5 lg:pb-4 lg:pt-3.5"
    >
      <div
        className={`relative w-full overflow-hidden bg-photo-placeholder bg-cover lg:aspect-[287/213] lg:rounded-[10px] ${carousel ? "aspect-[151/125] rounded-lg" : "aspect-[264/195] rounded-[10px]"}`}
        style={cover ? { backgroundImage: `url("${cover.blur}")` } : undefined}
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- own /media route with WebP variants and blur placeholder
          <img
            src={mediaSrc(cover, 320)}
            srcSet={mediaSrcSet(cover)}
            sizes={carousel ? "(min-width:1024px) 287px, 151px" : "(min-width:1024px) 287px, 264px"}
            width={287}
            height={213}
            alt=""
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
        {data.verified ? (
          <div className="absolute right-1.5 top-1.5 flex w-fit min-w-[82px] items-center justify-center gap-0.5 rounded-full bg-white px-[6px] py-[3px] text-overline font-normal text-gray-700 lg:right-3.5 lg:top-3.5 lg:min-w-[100px] lg:gap-1 lg:px-[7.5px] lg:py-1 lg:text-caption-tight">
            <Icon name="seal-check" size={16} className="size-3.5 shrink-0 lg:size-4" />
            <span className="shrink-0">{c.verified}</span>
          </div>
        ) : null}
      </div>
      <div className="flex flex-col gap-2.5 lg:gap-4">
        <div className="flex flex-col gap-1 lg:gap-1.5">
          <span className="text-overline uppercase text-gray-500">{t.factoryType[data.type]}</span>
          <h3 className="h-5 truncate text-mob-subtitle-2 text-brand-950 lg:h-7 lg:text-subtitle-1-medium">
            <a href={factoryHref(data.slug, lang)} className="after:absolute after:inset-0 after:rounded-[inherit]">
              {data.name}
            </a>
          </h3>
          <p className={`text-caption-tight text-gray-700 lg:line-clamp-2 lg:min-h-[42px] lg:text-body-sm ${carousel ? "line-clamp-2 min-h-[34px]" : "line-clamp-1 min-h-[17px]"}`}>{data.about}</p>
        </div>
        <Stars rating={data.ratingAvg} label={c.rating.replace("{r}", String(data.ratingAvg))} />
        <span aria-hidden className="hidden items-center gap-1.5 text-body-md text-brand-950 lg:flex">
          {c.more}
          <Icon name="caret-right" size={20} />
        </span>
      </div>
    </article>
  );
}
