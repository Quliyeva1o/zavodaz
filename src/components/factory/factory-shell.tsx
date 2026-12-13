import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { factoryHref, href, typeHref, type FactoryTab } from "@/i18n/routes";
import type { FactoryPage } from "@/features/factory/types";
import { breadcrumbJsonLd, JsonLd } from "@/lib/structured-data";
import { BannerSlot } from "@/components/layout/banner-slot";
import { Breadcrumb } from "@/components/page/breadcrumb";
import { ContactCard } from "./contact-card";
import { FactoryHeader } from "./factory-header";
import { TabNav } from "./tab-nav";
import { TrackPageView } from "./track-page-view";

/**
 * Factory page frame, Figma 312:11599 (desktop) / 762:22809 (mobile): breadcrumb (Ana səhifə › type › name), then
 * desktop two columns 893 + 30 + 397 — header, tabs (32 below) and the tab content (24 below) on the left, the
 * contact card and (desktop only, Figma 331:10269) the `factory-sidebar` banner on the right, 30 apart; mobile one
 * column with 32 between header, contact card, tabs and content (Figma order, no sidebar banner on mobile).
 * The breadcrumb sits 30 under the site header (mobile 20) and 30 above the columns (mobile 32), as on PageShell.
 * The shared footer-before banner (`src/app/[lang]/layout.tsx`) is the step 5 full-width banner under the page.
 */
export function FactoryShell({
  lang,
  factory,
  tab,
  preview = false,
  leaf,
  children,
}: {
  lang: Locale;
  factory: FactoryPage;
  tab: FactoryTab;
  /** Admin "Önizlə": tab links keep `?preview=1`. */
  preview?: boolean;
  /** A page below the factory (a product): the last breadcrumb, and the factory's name becomes a link. */
  leaf?: { label: string; href: string };
  children: ReactNode;
}) {
  const t = dict(lang);
  const typeLabel = t.factoryType[factory.type];
  const crumbs = [
    { label: t.nav.home, href: href("home", lang) },
    { label: typeLabel, href: typeHref(factory.type, lang) },
  ];
  const factoryCrumb = { label: factory.name, href: factoryHref(factory.slug, lang) };
  const visible = leaf ? [...crumbs, factoryCrumb, { label: leaf.label }] : [...crumbs, { label: factory.name }];
  const structured = [...crumbs, factoryCrumb, ...(leaf ? [leaf] : [])];
  return (
    <main data-figma="factory" className="container-site mt-5 mb-[60px] flex flex-col gap-8 lg:mt-[30px] lg:mb-[120px] lg:gap-[30px]">
      <TrackPageView factoryId={factory.id} skip={preview} />
      <JsonLd data={breadcrumbJsonLd(structured.map((c) => ({ name: c.label, url: c.href })))} />
      <div data-figma="factory-crumbs" className="-mx-4 px-4 lg:mx-0 lg:px-0">
        <Breadcrumb items={visible} label={t.breadcrumb} />
      </div>
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,893fr)_minmax(0,397fr)] lg:items-start lg:gap-x-[30px] lg:gap-y-0">
        <FactoryHeader lang={lang} factory={factory} heading={!leaf} className="lg:col-start-1 lg:row-start-1" />
        <div className="flex flex-col gap-[30px] lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <ContactCard lang={lang} factory={factory} />
          <BannerSlot slot="factory-sidebar" lang={lang} variant="vertical" aspect="397/533" />
        </div>
        <TabNav lang={lang} slug={factory.slug} current={tab} preview={preview} className="lg:col-start-1 lg:row-start-2 lg:mt-8" />
        <div data-figma="factory-content" className="min-w-0 lg:col-start-1 lg:row-start-3 lg:mt-6">
          {children}
        </div>
      </div>
    </main>
  );
}
