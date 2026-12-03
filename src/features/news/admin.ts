// Admin news form: zod schema (Azerbaijani messages), raw form helpers. Server only (zod).
import { z } from "zod";
import { locales, type Locale, type Localized } from "@/i18n/config";

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SLUG_MSG = "Yalnız kiçik latın hərfləri, rəqəm və tire";
const YOUTUBE_RE = /^https:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/;

/** Raw (unvalidated) form values, kept so the form can be redrawn with what the admin typed. */
export type NewsRaw = {
  slug: Localized;
  title: Localized;
  excerpt: Localized;
  body: Localized;
  videoUrl: string;
  factoryId: string;
  publishedAt: string; // <input type="datetime-local">, empty = qaralama
};

const group = (form: FormData, prefix: string): Localized =>
  Object.fromEntries(locales.map((l) => [l, String(form.get(`${prefix}.${l}`) ?? "")])) as Localized;

export function newsRawFromForm(form: FormData): NewsRaw {
  return {
    slug: group(form, "slug"),
    title: group(form, "title"),
    excerpt: group(form, "excerpt"),
    body: group(form, "body"),
    videoUrl: String(form.get("videoUrl") ?? "").trim(),
    factoryId: String(form.get("factoryId") ?? ""),
    publishedAt: String(form.get("publishedAt") ?? ""),
  };
}

const locText = (max: number, required: boolean) =>
  z.object(
    Object.fromEntries(
      locales.map((l) => [l, required && l === "az" ? z.string().trim().min(1).max(max) : z.string().trim().max(max)]),
    ) as Record<Locale, z.ZodString>,
  );

const slugField = z.object(
  Object.fromEntries(locales.map((l) => [l, z.string().trim().toLowerCase().max(200).regex(new RegExp(`^$|${SLUG_RE.source}`), SLUG_MSG)])) as Record<
    Locale,
    z.ZodString
  >,
);

// Baku has no DST (always UTC+4), so a fixed offset is exact — same approach as factories/admin.ts tariffUntilFromInput.
const BAKU_OFFSET = "+04:00";

/** `<input type="datetime-local">` ("YYYY-MM-DDTHH:mm", wall-clock in Baku, not the server's own timezone) → UTC instant, or null (qaralama). */
export function parsePublishedAt(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00${BAKU_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatPublishedAt(d: Date | null): string {
  if (!d) return "";
  // en-CA gives YYYY-MM-DD; datetime-local wants "YYYY-MM-DDTHH:mm" in Baku wall-clock time (not the server's own timezone).
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Baku",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? "00";
  return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`;
}

const newsSchema = z.object({
  id: z.uuid().optional(),
  slug: slugField,
  title: locText(300, true),
  excerpt: locText(500, true),
  body: locText(20000, true),
  videoUrl: z.string().trim().max(500).refine((v) => v === "" || YOUTUBE_RE.test(v), "YouTube linki deyil"),
  factoryId: z.uuid().optional().or(z.literal("")),
  publishedAt: z.string(),
});

export type NewsInput = {
  slug: Localized;
  title: Localized;
  excerpt: Localized;
  body: Localized;
  videoUrl: string;
  factoryId: string | null;
  publishedAt: Date | null;
};

export type ParseResult = { ok: true; data: NewsInput } | { ok: false; errors: Record<string, string> };

/** DB row (getNewsForEdit) → form raw values. */
export function newsRowToRaw(row: { slug: Localized; title: Localized; excerpt: Localized; body: Localized; videoUrl: string; factoryId: string | null; publishedAt: Date | null }): NewsRaw {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    body: row.body,
    videoUrl: row.videoUrl,
    factoryId: row.factoryId ?? "",
    publishedAt: formatPublishedAt(row.publishedAt),
  };
}

export function parseNews(raw: NewsRaw): ParseResult {
  const parsed = newsSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.map(String).join(".");
      if (key && !(key in errors)) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }
  const d = parsed.data;
  return {
    ok: true,
    data: {
      slug: d.slug,
      title: d.title,
      excerpt: d.excerpt,
      body: d.body,
      videoUrl: d.videoUrl,
      factoryId: d.factoryId || null,
      publishedAt: parsePublishedAt(d.publishedAt),
    },
  };
}
