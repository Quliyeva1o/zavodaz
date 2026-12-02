// Old news slug URLs → 301 (plan docs/09, spec §5 pattern). Each language's slug changes independently.
import { href } from "@/i18n/routes";
import { locales, type Localized } from "@/i18n/config";
import { recordRedirects, type RedirectPair } from "@/features/factory/slug-redirect";
import type { AnyPgDb } from "@/lib/cache/tag-store";

/** Every language whose slug changed → its own redirect pair (`/xeberler/old` → `/xeberler/new`). */
export function newsSlugRedirects(oldSlug: Localized, newSlug: Localized): RedirectPair[] {
  return locales.filter((l) => oldSlug[l] !== newSlug[l]).map((l) => ({ from: href("news", l, oldSlug[l]), to: href("news", l, newSlug[l]) }));
}

export const recordNewsSlugChange = (db: AnyPgDb, oldSlug: Localized, newSlug: Localized) => recordRedirects(db, newsSlugRedirects(oldSlug, newSlug));
