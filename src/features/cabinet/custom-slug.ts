// Step 7, Figma "Fərdi URL": a free-text vanity path (`zavod.az/<customSlug>`) that 301s to the canonical
// factory page. Pure (no server/Next imports): shared by the self-service form validation, the proxy's
// lookup cache and the unit tests.
import { locales } from "@/i18n/config";
import { staticRoutes, typeRoutes } from "@/i18n/routes";

/** 2–60 chars, latin letters/digits/hyphen, cannot start with a hyphen (matches Figma's "AgroTradeSupply", case kept as typed). */
export const CUSTOM_SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9-]{1,59}$/;

/** Every public first-path-segment the site already uses, in every language, plus the non-page roots. */
const RESERVED = new Set<string>(
  [
    ...(locales as readonly string[]),
    "admin",
    "api",
    "media",
    "sitemaps",
    ...Object.values(staticRoutes).flatMap((l) => Object.values(l)),
    ...Object.values(typeRoutes).flatMap((l) => Object.values(l)),
  ]
    .filter(Boolean)
    .map((s) => s.toLowerCase()),
);

/** Whether `slug` collides with an existing route segment (case-insensitive) — checked before the DB uniqueness query. */
export const isReservedSlug = (slug: string): boolean => RESERVED.has(slug.toLowerCase());

/** `null`/empty clears the custom slug; otherwise the format + reserved-word checks (DB uniqueness is checked separately). */
export function parseCustomSlug(input: string): { ok: true; slug: string | null } | { ok: false; error: string } {
  const slug = input.trim();
  if (slug === "") return { ok: true, slug: null };
  if (!CUSTOM_SLUG_RE.test(slug)) return { ok: false, error: "Yalnız latın hərfləri, rəqəm və tire, 2–60 simvol, tire ilə başlamaz" };
  if (isReservedSlug(slug)) return { ok: false, error: "Bu ünvan artıq saytda istifadə olunur, başqa ad seçin" };
  return { ok: true, slug };
}

/**
 * Proxy matcher (`RedirectMapCache`'s `matcher` option): a custom slug is always the *whole* path (no locale
 * prefix, no sub-path) — unlike the renamed-slug lookup, there is nothing to match against sub-paths.
 */
export function customSlugMatcher(map: ReadonlyMap<string, string>, path: string): string | null {
  const segments = path.split("/").filter(Boolean);
  if (segments.length !== 1) return null;
  return map.get(segments[0].toLowerCase()) ?? null;
}
