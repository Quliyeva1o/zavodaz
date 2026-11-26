import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";

/**
 * Figma "Frame 26085750" 182:8176 (desktop) / 715:22390 (mobile): MagnifyingGlass 292 (mobile 166) + "Axtarış
 * nəticəsi tapılmadı" 22/28.16 (mobile 18/24.3) gray-500, gap 24, centred.
 */
export function SearchEmpty({ lang }: { lang: Locale }) {
  return (
    <div data-figma="search-empty" className="flex flex-col items-center gap-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG from /public */}
      <img src="/home/search-empty.svg" width={292} height={292} alt="" className="size-[166px] lg:size-[292px]" />
      <p className="text-subtitle-3 text-gray-500 lg:text-subtitle-1">{dict(lang).search.empty}</p>
    </div>
  );
}
