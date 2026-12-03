import type { ReactNode } from "react";
import { hasLocale } from "@/i18n/config";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BannerSlot } from "@/components/layout/banner-slot";

/**
 * Header + footer chrome for every ordinary page. Auth screens (register/login/reset — step 6) sit
 * outside this group: Figma draws them as standalone screens with no header/footer, so they are
 * siblings of `(site)` under `[lang]/`, wrapped only by the bare root layout.
 * (Next's typed-routes plugin treats a route-group layout as the parent "/[lang]" layout, whose
 * `params.lang` is a plain `string` — narrowed again here even though the root layout already
 * called `notFound()` for anything else, since that guarantee does not show up in the type.)
 */
export default async function SiteLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: rawLang } = await params;
  const lang = hasLocale(rawLang) ? rawLang : "az";
  return (
    <>
      <Header lang={lang} />
      <div className="flex-1">{children}</div>
      <BannerSlot slot="footer" lang={lang} standalone />
      <Footer lang={lang} />
    </>
  );
}
