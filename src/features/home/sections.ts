// Pure helpers of the home page sections; no server imports (the carousel dots island uses them in the browser).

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
