import type { Metadata } from "next";
import { Fragment } from "react";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { recommendedHref, typeHref } from "@/i18n/routes";
import { FACTORY_TYPES } from "@/features/catalog/types";
import { getHomeSections } from "@/features/home/queries";
import { getHomeNews } from "@/features/news/queries";
import { getSiteSettings } from "@/features/settings/queries";
import { pageMetadata } from "@/lib/seo";
import { JsonLd, siteOrganizationJsonLd, websiteJsonLd } from "@/lib/structured-data";
import { BannerSlot } from "@/components/layout/banner-slot";
import { ContactSection } from "@/components/contact/contact-section";
import { FactorySection } from "@/components/home/factory-section";
import { Hero } from "@/components/home/hero";
import { NewsSection } from "@/components/home/news-section";
import { TariffsSection } from "@/components/home/tariffs-section";

const TITLE: Record<Locale, string> = {
  az: "Zavod.az — Azərbaycanın sənaye platforması",
  en: "Zavod.az — Industrial platform of Azerbaijan",
  ru: "Zavod.az — Промышленная платформа Азербайджана",
};

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  return pageMetadata({ route: "home", lang, title: TITLE[lang], description: dict(lang).home.description });
}

/**
 * Figma "Home Page" 38:1045 / mobile 669:18832: hero, Xəbərlər, "Tövsiyə edilənlər", `home-1` banner, one section
 * per factory type (a banner after Fabriklər and after Emalatxanalar — `home-2`/`home-3`), tariffs, contact; the
 * shared footer banner (src/app/[lang]/layout.tsx) follows. Gap between blocks 120 (mobile 60), header → hero 30
 * (mobile 20). A section without published factories, or without any published news, is not shown.
 */
export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const [{ recommended, byType }, news, settings] = await Promise.all([getHomeSections(), getHomeNews(lang), getSiteSettings()]);
  return (
    <main data-figma="home" className="container-site mb-[60px] mt-5 flex flex-col gap-[60px] lg:mb-[120px] lg:mt-[30px] lg:gap-[120px]">
      <JsonLd data={websiteJsonLd(lang)} />
      <JsonLd data={siteOrganizationJsonLd(settings)} />
      <Hero lang={lang} />
      {news.length > 0 && <NewsSection lang={lang} items={news} />}
      {recommended.length > 0 && (
        <FactorySection lang={lang} id="home-recommended" figma="home-recommended" title={t.recommended} viewAllHref={recommendedHref(lang)} items={recommended} />
      )}
      <BannerSlot slot="home-1" lang={lang} />
      {FACTORY_TYPES.map((type) => (
        <Fragment key={type}>
          {byType[type].length > 0 && (
            <FactorySection lang={lang} id={`home-${type}`} figma={`home-${type}`} title={t.factoryTypes[type]} viewAllHref={typeHref(type, lang)} items={byType[type]} />
          )}
          {/* Fixed slot positions (Figma order): the banner never depends on whether that type has published factories. */}
          {type === "fabrik" && <BannerSlot slot="home-2" lang={lang} />}
          {type === "emalatxana" && <BannerSlot slot="home-3" lang={lang} />}
        </Fragment>
      ))}
      <TariffsSection lang={lang} />
      <section data-figma="home-contact">
        <ContactSection lang={lang} as="h2" />
      </section>
    </main>
  );
}
