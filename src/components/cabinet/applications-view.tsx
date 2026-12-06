import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href, cabinetPath, vacancyApplicationsHref } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";
import { getVacancyApplications, getVacancyOptions } from "@/features/cabinet/applications";
import { CabinetShell } from "./shell";
import { ApplicationsTable } from "./applications-table";

/**
 * Shared by `/kabinet/vakansiyalar/muracietler` (vacancyId null — "Bütün vakansiyalar") and
 * `/kabinet/vakansiyalar/{id}/muracietler` (one vacancy, dropdown seçimi, spec §5's literal URL).
 */
export async function ApplicationsView({ lang, vacancyId, page: pageParam }: { lang: Locale; vacancyId: string | null; page: string | string[] | undefined }) {
  const t = dict(lang);
  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found) redirect(href("login", lang));
  const factoryId = found.factory.id;

  const page = Math.max(1, Number(pageParam) || 1);
  const [options, result] = await Promise.all([getVacancyOptions(factoryId), getVacancyApplications(factoryId, vacancyId, page)]);

  const tabClass = (active: boolean) => `px-4 py-2.5 text-subtitle-2s ${active ? "border-b-2 border-brand-950 text-brand-950" : "text-gray-500 hover:text-brand-950"}`;

  return (
    <CabinetShell lang={lang} t={t} current="vacancies" crumb={t.cabinet.nav.vacancies} name={found.factory.name} username={user.username} typeLabel={t.factoryType[found.factory.type]}>
      <h1 className="text-h4 text-brand-950">{t.cabinet.nav.vacancies}</h1>
      <nav aria-label={t.cabinet.nav.vacancies} className="flex gap-2 border-b border-gray-200">
        <a href={cabinetPath("vacancies", lang)} className={tabClass(false)}>
          {t.cabinet.vacancies.tabVacancies}
        </a>
        <a href={vacancyApplicationsHref(lang)} className={tabClass(true)}>
          {t.cabinet.vacancies.tabApplications}
        </a>
      </nav>
      <ApplicationsTable lang={lang} vacancyId={vacancyId} vacancyOptions={options} currentPage={page} page={result} t={t.cabinet.vacancies.applications} />
    </CabinetShell>
  );
}
