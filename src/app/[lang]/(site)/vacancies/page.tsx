import type { Metadata } from "next";
import Form from "next/form";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { getPublicVacancies, type PublicVacanciesSort } from "@/features/vacancies/queries";
import { pageMetadata } from "@/lib/seo";
import { PageShell } from "@/components/page/page-shell";
import { Pagination } from "@/components/catalog/pagination";
import { AutoSubmit } from "@/components/catalog/auto-submit";
import { VacancyCard } from "@/components/factory/vacancy-card";
import { Button } from "@/components/ui/button";
import { fieldBox } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { SelectField } from "@/components/ui/select-field";

// Blocking render (same R12 ruling as the news list): reads `searchParams` (`?q=`/`?sort=`/`?page=`) directly.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/vacancies">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const t = dict(lang).vacancies;
  return pageMetadata({ route: "vacancies", lang, title: t.title, description: t.description });
}

/**
 * Figma "Vakansiyalar" 220:5569 (desktop) / 728:22395 (mobile): breadcrumb, title + search/sort row (same row on
 * desktop, stacked under the title on mobile — `heading={false}`: PageShell's own h1 slot is a single column),
 * the card grid (factory's own VacancyCard). Search (220:5892/728:22674, "Axtar") and sort (Dropdown
 * 220:5894/728:22675, "Ən son paylaşılan") were missing entirely until now — found while auditing every page
 * against Figma; `getPublicVacancies` does the filtering/ordering (see its own comment for the `sort` options).
 */
export default async function VacanciesListPage({ params, searchParams }: PageProps<"/[lang]/vacancies">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const sort: PublicVacanciesSort = sp.sort === "salary" ? "salary" : "recent";
  const result = await getPublicVacancies(page, { q, sort });
  const basePath = href("vacancies", lang);
  const pageHrefFor = (n: number) => {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (sort === "salary") qs.set("sort", "salary");
    if (n > 1) qs.set("page", String(n));
    const query = qs.toString();
    return query ? `${basePath}?${query}` : basePath;
  };
  return (
    <PageShell lang={lang} title={t.vacancies.title} currentPath={basePath} figma="vacancies-list" heading={false}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="min-h-[30px] text-mob-h2 text-brand-950 lg:min-h-0 lg:text-h2">{t.vacancies.title}</h1>
        <Form action={basePath} data-figma="vacancies-search" className="flex flex-col gap-2.5 lg:flex-row lg:gap-4">
          <div className={`flex h-10 w-full items-center gap-1.5 text-subtitle-2s lg:w-[303px] ${fieldBox}`}>
            <Icon name="magnifying-glass" size={20} className="shrink-0" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder={t.vacancies.searchPlaceholder}
              aria-label={t.vacancies.searchPlaceholder}
              maxLength={100}
              className="w-full bg-transparent outline-none placeholder:text-gray-500"
            />
          </div>
          <div className="lg:w-[303px]">
            <SelectField
              variant="form"
              name="sort"
              label={t.vacancies.sortLabel}
              labelClassName="sr-only"
              placeholder={t.vacancies.sortRecent}
              defaultValue={sort === "salary" ? "salary" : ""}
              options={[
                { value: "", label: t.vacancies.sortRecent },
                { value: "salary", label: t.vacancies.sortSalary },
              ]}
            />
          </div>
          <AutoSubmit />
          <noscript>
            <Button type="submit">{t.vacancies.searchSubmit}</Button>
          </noscript>
        </Form>
      </div>
      {result.items.length === 0 ? (
        <p className="text-body-md text-gray-700">{t.vacancies.empty}</p>
      ) : (
        <>
          <ul data-figma="vacancies-grid" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-[30px]">
            {result.items.map((v) => (
              <li key={v.id}>
                <VacancyCard lang={lang} vacancy={v} company={v.factoryName} logo={v.logo} />
              </li>
            ))}
          </ul>
          <Pagination current={page} count={result.pageCount} hrefFor={pageHrefFor} label={t.vacancies.pager} lang={lang} />
        </>
      )}
    </PageShell>
  );
}
