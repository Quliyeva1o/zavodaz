import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { recommendedHref, typeHref } from "@/i18n/routes";
import { getHomeSections } from "@/features/home/queries";
import { visibleTypes } from "@/features/home/sections";
import { getSiteSettings } from "@/features/settings/queries";
import { pageMetadata } from "@/lib/seo";
import { JsonLd, siteOrganizationJsonLd, websiteJsonLd } from "@/lib/structured-data";
import { ContactSection } from "@/components/contact/contact-section";
import { FactorySection } from "@/components/home/factory-section";
import { Hero } from "@/components/home/hero";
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
 * Figma "Home Page" 38:1045 / mobile 669:18832: hero, "Tövsiyə edilənlər", one section per factory type, tariffs, contact; the
 * gap between the blocks is 120 (mobile 60), header → hero 30 (mobile 20). A section without published factories is not shown.
 * News and the banner slots of the Figma page arrive in step 5.
 */
export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const [{ recommended, byType }, settings] = await Promise.all([getHomeSections(), getSiteSettings()]);
  return (
    <main data-figma="home" className="container-site mb-[60px] mt-5 flex flex-col gap-[60px] lg:mb-[120px] lg:mt-[30px] lg:gap-[120px]">
      <JsonLd data={websiteJsonLd(lang)} />
      <JsonLd data={siteOrganizationJsonLd(settings)} />
      <Hero lang={lang} />
      {recommended.length > 0 && (
        <FactorySection lang={lang} id="home-recommended" figma="home-recommended" title={t.recommended} viewAllHref={recommendedHref(lang)} items={recommended} />
      )}
      {visibleTypes(byType).map((type) => (
        <FactorySection key={type} lang={lang} id={`home-${type}`} figma={`home-${type}`} title={t.factoryTypes[type]} viewAllHref={typeHref(type, lang)} items={byType[type]} />
      ))}
      <TariffsSection lang={lang} />
      <section data-figma="home-contact">
        <ContactSection lang={lang} as="h2" />
      </section>
    </main>
  );
}
