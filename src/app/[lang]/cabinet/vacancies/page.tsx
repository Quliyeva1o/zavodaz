import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href, cabinetPath, vacancyApplicationsHref } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";
import { checkVacancyLimit } from "@/features/cabinet/limits";
import { listMyVacancies, getVacancyForEdit } from "@/features/cabinet/vacancies";
import { dictOptions } from "@/features/factories/admin-db";
import { formatDateOnly } from "@/lib/date-only";
import { CabinetShell } from "@/components/cabinet/shell";
import { VacanciesList } from "@/components/cabinet/vacancies-list";
import { VacancyForm } from "@/components/cabinet/vacancy-form";
import { LimitModal } from "@/components/cabinet/limit-modal";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Kabinet "Vakansiyalar" (spec §9.3; Figma 563:19236 boş / 589:18016 premium): "Vakansiya yerləşdirin" /
 * "Əlavə et". `?form=yeni|redakte&id=` ilə yeni/redaktə (eyni naxış, docs/12 — Məhsullar `?form=` kimi).
 * "Müraciətlər" tab-ı spec §5-in literal URL-nə görə AYRI marşrutdur (`/vacancies/[applications page.tsx`]).
 */
export default async function CabinetVacanciesPage({ params, searchParams }: PageProps<"/[lang]/cabinet/vacancies">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const sp = await searchParams;

  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found) redirect(href("login", lang));
  const factoryId = found.factory.id;

  const tabHref = (active: boolean) => (active ? "" : vacancyApplicationsHref(lang));
  const tabClass = (active: boolean) => `px-4 py-2.5 text-subtitle-2s ${active ? "border-b-2 border-brand-950 text-brand-950" : "text-gray-500 hover:text-brand-950"}`;
  const shell = (children: React.ReactNode) => (
    <CabinetShell lang={lang} t={t} current="vacancies" crumb={t.cabinet.nav.vacancies} name={found.factory.name} username={user.username} typeLabel={t.factoryType[found.factory.type]}>
      {children}
    </CabinetShell>
  );
  const tabs = (
    <nav aria-label={t.cabinet.nav.vacancies} className="flex gap-2 border-b border-gray-200">
      <a href={cabinetPath("vacancies", lang)} className={tabClass(true)}>
        {t.cabinet.vacancies.tabVacancies}
      </a>
      <a href={tabHref(false)} className={tabClass(false)}>
        {t.cabinet.vacancies.tabApplications}
      </a>
    </nav>
  );

  const formParam = String(sp.form ?? "");
  const idParam = String(sp.id ?? "");

  if (formParam === "yeni") {
    const limit = await checkVacancyLimit(factoryId);
    if (!limit.ok) {
      const items = await listMyVacancies(factoryId);
      return shell(
        <>
          <h1 className="text-h4 text-brand-950">{t.cabinet.nav.vacancies}</h1>
          <VacanciesList lang={lang} items={items} perMonth={t.tariffs.perMonth} t={t.cabinet} />
          <LimitModal
            title={t.cabinet.vacancies.limitModalTitle}
            text={t.cabinet.vacancies.limitModalText}
            ctaLabel={t.cabinet.vacancies.limitModalCta}
            ctaHref={cabinetPath("tariffs", lang)}
            closeLabel={t.cabinet.vacancies.close}
          />
        </>,
      );
    }
    const { cities } = await dictOptions();
    return shell(
      <>
        <h1 className="text-h4 text-brand-950">{t.cabinet.vacancies.new}</h1>
        <VacancyForm lang={lang} vacancyId={null} initial={{ title: "", cityId: "", salary: "", currency: "AZN", employmentType: "", expiresAt: "", description: "" }} cities={cities} t={t.cabinet} />
      </>,
    );
  }

  if (formParam === "redakte" && UUID.test(idParam)) {
    const found2 = await getVacancyForEdit(factoryId, idParam);
    if (!found2) redirect(cabinetPath("vacancies", lang));
    const { cities } = await dictOptions();
    return shell(
      <>
        <h1 className="text-h4 text-brand-950">{t.cabinet.vacancies.edit}</h1>
        <VacancyForm
          lang={lang}
          vacancyId={idParam}
          initial={{
            title: found2.title,
            cityId: found2.cityId === null ? "" : String(found2.cityId),
            salary: found2.salary === null ? "" : String(found2.salary),
            currency: found2.currency,
            employmentType: found2.employmentType,
            expiresAt: formatDateOnly(found2.expiresAt),
            description: found2.description,
          }}
          cities={cities}
          saved={sp.saved === "1"}
          t={t.cabinet}
        />
      </>,
    );
  }

  const items = await listMyVacancies(factoryId);
  return shell(
    <>
      <h1 className="text-h4 text-brand-950">{t.cabinet.nav.vacancies}</h1>
      {sp.deleted === "1" && <p role="status" className="text-body-sm text-green-600">{t.cabinet.vacancies.deleted}</p>}
      {tabs}
      <VacanciesList lang={lang} items={items} perMonth={t.tariffs.perMonth} t={t.cabinet} />
    </>,
  );
}
