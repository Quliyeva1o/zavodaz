import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { resolvePublicPath } from "@/i18n/routes";
import { customSlugRedirectFor } from "@/lib/cache/custom-slug-proxy";
import { productRedirectFor } from "@/lib/cache/product-proxy";
import { redirectFor } from "@/lib/cache/redirect-proxy";
import { isVacancyGone } from "@/lib/cache/vacancy-gone-proxy";

// Internal routes whose slugs can be renamed: a factory (with its tabs and products), a catalog landing and a news article.
const RENAMEABLE = new RegExp(`^/(?:${locales.join("|")})/(?:factory/|catalog/type/[^/]+/[^/]+$|news/[^/]+$)`);
// A single vacancy's detail page (not the /vacancies list): spec §7.3, 30+ days past expiry is a real 410.
const VACANCY_DETAIL = new RegExp(`^/(${locales.join("|")})/vacancies/([^/]+)$`);

// Proxy runs on the Node.js runtime by default (Next 16), so it can read the database: the redirect map is one query
// per change (see lib/cache/redirect-proxy.ts), never one per request.
export async function proxy(request: NextRequest) {
  const resolved = resolvePublicPath(request.nextUrl.pathname);
  const url = request.nextUrl.clone();
  switch (resolved.kind) {
    case "redirect":
      url.pathname = resolved.to;
      return NextResponse.redirect(url, 308);
    case "rewrite": {
      // R2: a renamed slug answers with a real 301 (a page can only stream 200 + a client redirect with Cache Components).
      if (RENAMEABLE.test(resolved.internal)) {
        const to = await redirectFor(request.nextUrl.pathname);
        if (to) {
          url.pathname = to;
          return NextResponse.redirect(url, 301);
        }
        // A product URL whose slug part is not the product's current one → 301 to the canonical URL.
        const canonical = await productRedirectFor(resolved.internal);
        if (canonical) {
          url.pathname = canonical;
          return NextResponse.redirect(url, 301);
        }
      }
      const vacancyMatch = resolved.internal.match(VACANCY_DETAIL);
      if (vacancyMatch && (await isVacancyGone(vacancyMatch[2]))) {
        const lang = vacancyMatch[1] as Locale;
        return new NextResponse(dict(lang).vacancies.detail.expired, { status: 410, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
      url.pathname = resolved.internal;
      return NextResponse.rewrite(url);
    }
    case "notFound": {
      // Step 7, Figma "Fərdi URL": a single unprefixed segment may be a factory's vanity path (`zavod.az/<slug>`).
      // `resolved.locale === defaultLocale` here only when the request itself had no locale prefix (see routes.ts).
      if (resolved.locale === defaultLocale) {
        const canonical = await customSlugRedirectFor(request.nextUrl.pathname);
        if (canonical) {
          url.pathname = canonical;
          return NextResponse.redirect(url, 301);
        }
      }
      // No such route: Next renders app/[lang]/not-found.tsx with status 404.
      url.pathname = `/${resolved.locale}/__not-found`;
      return NextResponse.rewrite(url);
    }
  }
}

export const config = {
  // Site pages only: skip admin, API, Next internals and any file with an extension.
  matcher: ["/((?!(?:admin|api)(?:/|$)|_next/|.*\\..*).*)"],
};
