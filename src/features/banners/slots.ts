// Banner slot keys (plan docs/09 §Arxitektura): where a banner can appear on the site.
export const BANNER_SLOTS = ["footer", "home-1", "home-2", "home-3", "factory-sidebar", "news-sidebar"] as const;
export type BannerSlot = (typeof BANNER_SLOTS)[number];
export const isBannerSlot = (v: string): v is BannerSlot => (BANNER_SLOTS as readonly string[]).includes(v);

/** Admin list labels — where each slot actually renders. */
export const SLOT_LABELS: Record<BannerSlot, string> = {
  footer: "Hər səhifənin altı (footer-dən əvvəl)",
  "home-1": "Ana səhifə — Tövsiyə edilənlərdən sonra",
  "home-2": "Ana səhifə — Fabriklərdən sonra",
  "home-3": "Ana səhifə — Emalatxanalardan sonra",
  "factory-sidebar": "Zavod səhifəsi — sağ sütun (yalnız desktop)",
  "news-sidebar": "Xəbər daxili səhifə — sağ sütun (yalnız desktop)",
};

/** "wide" = 1320×240 (mobil tam en×79); "vertical" = sağ sütun şaquli banner (yalnız desktop). */
export const SLOT_VARIANT: Record<BannerSlot, "wide" | "vertical"> = {
  footer: "wide",
  "home-1": "wide",
  "home-2": "wide",
  "home-3": "wide",
  "factory-sidebar": "vertical",
  "news-sidebar": "vertical",
};

/** A DB `slot` value is free text (no enum) — an unrecognised one is shown, not hidden, so it stays manageable. */
export const slotLabel = (slot: string): string => (isBannerSlot(slot) ? SLOT_LABELS[slot] : `Naməlum slot: ${slot}`);
