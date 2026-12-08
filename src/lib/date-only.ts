// `<input type="date">` (YYYY-MM-DD) ↔ a UTC instant, always anchored to Asia/Baku (no DST, fixed +04:00) —
// shared by every admin/cabinet form with a date-only field (banners' activeFrom/activeTo, vacancies' expiresAt).
// Pure (no server-only import): safe to use from a Server Action, a schema, or a client component's defaultValue.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** `<input type="date">` value → UTC instant at Baku midnight (or 23:59:59.999 with `endOfDay`), or null when empty/invalid/overflowing (e.g. 2026-02-30). */
export function parseDateOnly(value: string, endOfDay = false): Date | null {
  if (!DATE_ONLY.test(value)) return null;
  const d = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}+04:00`);
  return Number.isNaN(d.getTime()) || formatDateOnly(d) !== value ? null : d;
}

/** UTC instant → `<input type="date">` value, in Baku's calendar day. */
export function formatDateOnly(d: Date | null): string {
  if (!d) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
