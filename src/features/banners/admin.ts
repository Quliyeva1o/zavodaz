// Admin banner form: zod schema (Azerbaijani messages), raw form helpers. Server only (zod).
import { z } from "zod";
import { locales, type Localized } from "@/i18n/config";
import { BANNER_SLOTS, isBannerSlot } from "./slots";

export type BannerRaw = {
  slot: string;
  url: string;
  activeFrom: string; // <input type="date">, empty = həmişə aktiv başlayıb
  activeTo: string; // empty = heç vaxt bitmir
  sort: string;
};

export function bannerRawFromForm(form: FormData): BannerRaw {
  return {
    slot: String(form.get("slot") ?? ""),
    url: String(form.get("url") ?? "").trim(),
    activeFrom: String(form.get("activeFrom") ?? ""),
    activeTo: String(form.get("activeTo") ?? ""),
    sort: String(form.get("sort") ?? "0"),
  };
}

/** `<input type="date">` (YYYY-MM-DD) → UTC instant at Baku midnight, or null when empty/invalid/overflowing (e.g. 2026-02-30). */
export function parseDate(value: string, endOfDay = false): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}+04:00`);
  return Number.isNaN(d.getTime()) || formatDate(d) !== value ? null : d;
}

export function formatDate(d: Date | null): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

const bannerSchema = z.object({
  id: z.uuid().optional(),
  slot: z.string().refine(isBannerSlot, `Slot biri olmalıdır: ${BANNER_SLOTS.join(", ")}`),
  url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https?:\/\//.test(v), "Link http(s):// ilə başlamalıdır"),
  activeFrom: z.string(),
  activeTo: z.string(),
  sort: z.preprocess((v) => Number(v), z.number().int("Tam ədəd olmalıdır").min(-1000).max(1000)),
});

export type BannerInput = { slot: string; url: string; activeFrom: Date | null; activeTo: Date | null; sort: number };
export type ParseResult = { ok: true; data: BannerInput } | { ok: false; errors: Record<string, string> };

export function parseBanner(raw: BannerRaw): ParseResult {
  const parsed = bannerSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.map(String).join(".");
      if (key && !(key in errors)) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }
  const d = parsed.data;
  const activeFrom = parseDate(d.activeFrom);
  const activeTo = parseDate(d.activeTo, true);
  if (d.activeFrom && !activeFrom) return { ok: false, errors: { activeFrom: "Tarix düzgün deyil" } };
  if (d.activeTo && !activeTo) return { ok: false, errors: { activeTo: "Tarix düzgün deyil" } };
  if (activeFrom && activeTo && activeFrom.getTime() > activeTo.getTime()) return { ok: false, errors: { activeTo: "Bitmə tarixi başlanğıcdan əvvəl ola bilməz" } };
  return { ok: true, data: { slot: d.slot, url: d.url, activeFrom, activeTo, sort: d.sort } };
}

export function bannerRowToRaw(row: { slot: string; url: string; activeFrom: Date | null; activeTo: Date | null; sort: number }): BannerRaw {
  return { slot: row.slot, url: row.url, activeFrom: formatDate(row.activeFrom), activeTo: formatDate(row.activeTo), sort: String(row.sort) };
}

/** `imageUploadId.az/en/ru` hidden fields the UploadField rows write. */
export function imageUploadGroup(form: FormData): Localized {
  return Object.fromEntries(locales.map((l) => [l, String(form.get(`imageUploadId.${l}`) ?? "")])) as Localized;
}
