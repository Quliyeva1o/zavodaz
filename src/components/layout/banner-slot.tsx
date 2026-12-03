import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { mediaSrc, mediaSrcSet } from "@/features/media/url";
import { getActiveBanner } from "@/features/banners/queries";
import type { BannerSlot as BannerSlotKey } from "@/features/banners/slots";

/**
 * A reklam yeri (plan docs/09 §Arxitektura). Renders nothing when the slot has no active banner, so a page never
 * shows an empty gap where Figma always has an image.
 * - `variant="wide"` (default): the shared footer-before banner and the home page's 3 extra slots, Figma
 *   1320×240 desktop (r10) / 288×79 mobile (r6, pad 0/16).
 * - `variant="vertical"`: the right-column banner (factory/news detail, desktop only) — `aspect` is the slot's
 *   own Figma ratio (factory-sidebar 397/533, news-sidebar 420/574); the surrounding layout sets the width.
 */
export async function BannerSlot({
  slot,
  lang,
  variant = "wide",
  aspect,
  standalone = false,
  className = "",
}: {
  slot: BannerSlotKey;
  lang: Locale;
  variant?: "wide" | "vertical";
  aspect?: string;
  /** This slot is not inside a page's own `container-site`/gap flow (the shared footer slot in the root layout):
   * wrap it in its own `container-site` and the same 60/120 bottom margin every page already ends with. */
  standalone?: boolean;
  className?: string;
}) {
  const banner = await getActiveBanner(slot, lang);
  if (!banner) return null;

  const frame =
    variant === "wide"
      ? "aspect-[288/79] w-full overflow-hidden rounded-[6px] bg-photo-placeholder lg:aspect-[1320/240] lg:rounded-[10px]"
      : "hidden w-full overflow-hidden rounded-[10px] bg-photo-placeholder lg:block";

  // MEDIA_WIDTHS tops out at 960 (features/media/url.ts) — softer than the Figma 1320 on very wide/high-DPI
  // screens, same limit every other image on the site has; not worth a site-wide wider variant for a banner.
  const img = (
    // eslint-disable-next-line @next/next/no-img-element -- own /media route with WebP variants and blur placeholder
    <img
      src={mediaSrc(banner.image, 960)}
      srcSet={mediaSrcSet(banner.image)}
      sizes={variant === "wide" ? "(min-width:1024px) 1320px, 100vw" : "420px"}
      alt=""
      loading="lazy"
      decoding="async"
      className="absolute inset-0 size-full object-cover"
    />
  );

  const label = dict(lang).ad;
  const content = (
    <div data-figma="banner" className={`relative ${frame} ${className}`} style={variant === "vertical" && aspect ? { aspectRatio: aspect } : undefined}>
      {banner.url ? (
        <a href={banner.url} aria-label={label} rel="sponsored noopener" target="_blank" className="absolute inset-0">
          {img}
        </a>
      ) : (
        img
      )}
    </div>
  );

  return standalone ? <div className="container-site mb-[60px] lg:mb-[120px]">{content}</div> : content;
}
