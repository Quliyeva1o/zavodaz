// The proxy's vanity-URL map (step 7, Figma "Fərdi URL"): `zavod.az/<customSlug>` → the canonical factory
// page, as a real 301 before any page streams (same R2 reasoning as redirect-proxy.ts). Reuses
// RedirectMapCache with a single-segment matcher instead of the renamed-slug one.
import { tagsManifest } from "next/dist/server/lib/incremental-cache/tags-manifest.external";
import { isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { factories } from "@/db/schema";
import { customSlugMatcher } from "@/features/cabinet/custom-slug";
import { RedirectMapCache } from "@/features/factory/redirect-map";
import { factoryHref } from "@/i18n/routes";
import { FACTORIES_TAG } from "./tag-store";

const cache = new RedirectMapCache({
  load: async () => {
    const rows = await db.select({ slug: factories.customSlug, canonical: factories.slug }).from(factories).where(isNotNull(factories.customSlug));
    return rows.filter((r): r is { slug: string; canonical: string } => r.slug !== null).map((r): [string, string] => [r.slug.toLowerCase(), factoryHref(r.canonical, "az")]);
  },
  version: () => tagsManifest.get(FACTORIES_TAG)?.expired ?? 0,
  matcher: customSlugMatcher,
});

/** The canonical factory URL for a vanity path (`/AgroTradeSupply`), or null. One Map lookup; reloaded only when changed. */
export const customSlugRedirectFor = (path: string): Promise<string | null> => cache.lookup(path);
