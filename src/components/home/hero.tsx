import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { HeroSearch } from "./hero-search";
import { TypeCards } from "./type-cards";

// Figma image fill 102:2063 (GRADIENT_LINEAR over it, layer opacity 0.9): #1A1C29 at alpha 0.2 at the right handle (x 1.23) to alpha 1 at
// 83% of the way, the left handle at x 0 → horizontal, dark on the left where the title is: 0.9 up to x = 20.9%, 0.343 at the right edge.
const SCRIM = "bg-[linear-gradient(to_right,color-mix(in_srgb,var(--color-brand-950)_90%,transparent)_20.9%,color-mix(in_srgb,var(--color-brand-950)_34.3%,transparent)_100%)]";

/**
 * Figma 38:1043 (desktop: type cards 541 + gap 20 + photo 759×320, r10, padding 32, title H1 50/57.5, search row at the
 * bottom) and 669:18835 (mobile: full-bleed photo 320×240, padding 24/16, title 28/32.2, search stacked, then the type cards
 * 20 below). Below 1280px the two columns would squeeze the title, so the photo goes first and the cards follow (3 columns).
 * The photo is a static file (the hero is not editable: banners are step 5), WebP variants from scripts/figma/hero-image.mts.
 */
export function Hero({ lang }: { lang: Locale }) {
  const t = dict(lang);
  return (
    <section data-figma="home-hero" className="flex flex-col gap-5 xl:flex-row">
      <div data-figma="home-hero-photo" className="relative order-1 -mx-4 flex flex-col gap-8 px-4 py-6 lg:mx-0 lg:min-h-[320px] lg:justify-between lg:gap-0 lg:p-8 xl:order-2 xl:flex-1">
        <div aria-hidden className="absolute inset-0 overflow-hidden bg-brand-950 lg:rounded-[10px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- static WebP variants prepared by scripts/figma/hero-image.mts; this is the LCP image */}
          <img
            src="/home/hero-960.webp"
            srcSet="/home/hero-640.webp 640w, /home/hero-960.webp 960w, /home/hero-1520.webp 1520w"
            sizes="(min-width:1280px) 759px, 100vw"
            width={1520}
            height={1013}
            alt=""
            fetchPriority="high"
            decoding="async"
            className="size-full object-cover"
          />
          <div className={`absolute inset-0 ${SCRIM}`} />
        </div>
        <h1 className="relative text-mob-h1 text-white lg:text-h1">{t.home.title}</h1>
        <HeroSearch
          lang={lang}
          action={href("search", lang)}
          t={{ label: t.home.searchLabel, placeholder: t.home.searchPlaceholder, button: t.home.searchButton, suggestions: t.home.suggestions }}
        />
      </div>
      <div className="order-2 xl:order-1">
        <TypeCards lang={lang} />
      </div>
    </section>
  );
}
