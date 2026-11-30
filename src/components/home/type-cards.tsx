import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { typeHref } from "@/i18n/routes";
import { FACTORY_TYPES, type FactoryType } from "@/features/catalog/types";

/** Illustration widths from the Figma frames (height 56; 88:1963, 88:1893, 88:1779, 88:1680, 1054:41059, 1053:41044). */
const ART: Record<FactoryType, number> = { zavod: 52, fabrik: 56, sex: 56, emalatxana: 56, kombinat: 58, aqropark: 62 };

/**
 * Figma 38:1042 (desktop, 541 wide: 3 columns × 2 cards of 171×153, gap 14, filled by column: Zavodlar, Fabriklər / Sexlər,
 * Emalatxanalar / Kombinatlar, Aqroparklar) and 669:18698 (mobile: 2 columns of 139×102, gap 10, by row). Card: gray-50, 1px
 * gray-200 stroke, r10 (mobile 6.67), padding 16 (10.67), the title top left, the illustration bottom right (56 high, mobile 40).
 * Every card links to its catalog page.
 */
export function TypeCards({ lang }: { lang: Locale }) {
  const t = dict(lang);
  return (
    <nav aria-label={t.home.typeCards} data-figma="home-types" className="xl:w-[541px] xl:shrink-0">
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 lg:gap-3.5 xl:grid-flow-col xl:grid-cols-[repeat(3,minmax(0,1fr))] xl:grid-rows-2">
        {FACTORY_TYPES.map((type) => (
          <li key={type}>
            <a
              href={typeHref(type, lang)}
              data-type={type}
              className="flex h-[102px] flex-col justify-between rounded-[6.67px] border border-gray-200 bg-gray-50 p-[10.67px] hover:border-brand-300 lg:h-[153px] lg:rounded-[10px] lg:p-4"
            >
              <span className="text-mob-type-card text-brand-950 lg:text-subtitle-3-medium">{t.factoryTypes[type]}</span>
              {/* eslint-disable-next-line @next/next/no-img-element -- static SVG from Figma */}
              <img src={`/home/type-${type}.svg`} width={ART[type]} height={56} alt="" aria-hidden className="h-10 w-auto self-end lg:h-14" />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
