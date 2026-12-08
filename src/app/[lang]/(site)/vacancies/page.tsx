import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { getPublicVacancies } from "@/features/vacancies/queries";
import { pageMetadata } from "@/lib/seo";
import { PageShell } from "@/components/page/page-shell";
import { Pagination } from "@/components/catalog/pagination";
import { VacancyCard } from "@/components/factory/vacancy-card";

// Blocking render (same R12 ruling as the news list): reads `searchParams` (`?page=`) directly.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/vacancies">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const t = dict(lang).vacancies;
  return pageMetadata({ route: "vacancies", lang, title: t.title, description: t.description });
}

/** Figma "Vakansiyalar" 220:5569 (desktop) / 728:22395 (mobile): breadcrumb, title, the card grid (factory's own VacancyCard). */
export default async function VacanciesListPage({ params, searchParams }: PageProps<"/[lang]/vacancies">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const result = await getPublicVacancies(page);
  return (
    <PageShell lang={lang} title={t.vacancies.title} currentPath={href("vacancies", lang)} figma="vacancies-list">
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
          <Pagination current={page} count={result.pageCount} hrefFor={(n) => (n === 1 ? href("vacancies", lang) : `${href("vacancies", lang)}?page=${n}`)} label={t.vacancies.pager} lang={lang} />
        </>
      )}
    </PageShell>
  );
}
