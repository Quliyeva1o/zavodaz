// Pure helpers of the home page sections; no server imports (the carousel dots island uses them in the browser).
import { FACTORY_TYPES, type FactoryType } from "../catalog/types";

/** The mobile carousel shows the first 10 cards of a section (Figma 682:19623: 10 cards, 5 dots). */
export const CAROUSEL_MAX = 10;

/** One dot per two cards (a screen shows about two): `ceil(cards / 2)`. */
export const dotCount = (cards: number): number => Math.ceil(Math.min(Math.max(cards, 0), CAROUSEL_MAX) / 2);

/** Active dot for a scroll position: proportional, first dot at the start, last one at the end. */
export function activeDot(scrollLeft: number, maxScroll: number, dots: number): number {
  if (dots <= 1 || maxScroll <= 0) return 0;
  const progress = Math.min(Math.max(scrollLeft / maxScroll, 0), 1);
  return Math.round(progress * (dots - 1));
}

/** Types that have published factories, in the Figma order; an empty section is not shown. */
export const visibleTypes = (byType: Record<FactoryType, readonly unknown[]>): FactoryType[] => FACTORY_TYPES.filter((t) => byType[t].length > 0);
