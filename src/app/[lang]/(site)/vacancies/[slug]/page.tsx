import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { getVacancyBySlug } from "@/features/vacancies/queries";
import { getFactoryBySlug } from "@/features/factory/queries";
import { formatDay, salaryText } from "@/features/factory/view";
import { SITE_NAME } from "@/features/pages/seo-title";
import { siteUrl } from "@/lib/seo";
import { breadcrumbJsonLd, jobPostingJsonLd, JsonLd } from "@/lib/structured-data";
import { Breadcrumb } from "@/components/page/breadcrumb";
import { Prose } from "@/components/ui/prose";
import { ContactCard } from "@/components/factory/contact-card";
import { VacancyApplyModal } from "@/components/vacancies/vacancy-apply-modal";

// On-demand ISR (same R12 ruling as the news/factory detail pages): blocking render for an unknown slug.
export const instant = false;

const isExpired = (v: { expiresAt: Date | null }) => v.expiresAt !== null && v.expiresAt.getTime() <= Date.now();

export async function generateMetadata({ params }: PageProps<"/[lang]/vacancies/[slug]">): Promise<Metadata> {
  const { lang: l, slug } = await params;
  const lang = l as Locale;
  const v = await getVacancyBySlug(slug);
  if (!v) return {};
  const factory = await getFactoryBySlug(v.factorySlug);
  if (!factory) return {};
  // spec §7.1: "{Vəzifə} — {Şirkət}, {Şəhər} | Zavod.az"; spec §7.3: an expired vacancy stays reachable
  // (soft "Müddəti bitib" view) but leaves the index.
  const title = `${v.title} — ${factory.name}${v.cityName ? `, ${v.cityName[lang]}` : ""} | ${SITE_NAME}`;
  return {
    title,
    description: v.description.slice(0, 160),
    alternates: { canonical: href("vacancies", lang, v.slug) },
    robots: isExpired(v) ? { index: false, follow: true } : undefined,
  };
}

/**
 * Figma "Vakansiyalar/Daxili" 220:7700 (desktop) / 731:22877 (mobile): breadcrumb, title, "Ümumi məlumat"
 * (Şəhər/Maaş/İş rejimi/Yerləşmə tarixi/Bitmə tarixi), "Haqqında", şirkət kartı (ContactCard, factory-dan
 * reused), "Müraciət et" → VacancyApplyModal (229:8262/235:8976/244:9480, Tapşırıq 1-dəki API-yə POST edir).
 */
export default async function VacancyDetailPage({ params }: PageProps<"/[lang]/vacancies/[slug]">) {
  const { lang: l, slug } = await params;
  const lang = l as Locale;
  const t = dict(lang);
  const v = await getVacancyBySlug(slug);
  if (!v) notFound();
  const factory = await getFactoryBySlug(v.factorySlug);
  if (!factory) notFound();
  const url = siteUrl + href("vacancies", lang, v.slug);
  const salary = salaryText(v.salary, v.currency);
  const d = t.vacancies.detail;
  const expired = isExpired(v);

  const rows: { label: string; value: string }[] = [];
  if (v.cityName) rows.push({ label: d.city, value: v.cityName[lang] });
  if (salary) rows.push({ label: d.salary, value: `${salary} ${t.tariffs.perMonth}` });
  if (v.employmentType) rows.push({ label: d.employment, value: v.employmentType });
  if (v.publishedAt) rows.push({ label: d.publishedAt, value: formatDay(v.publishedAt) });
  if (v.expiresAt) rows.push({ label: d.expiresAt, value: formatDay(v.expiresAt) });

  return (
    <main data-figma="vacancy-detail" className="container-site mt-5 mb-[60px] flex flex-col gap-8 lg:mt-[30px] lg:mb-[120px]">
      <JsonLd data={jobPostingJsonLd(v, { url, factoryName: factory.name, cityName: v.cityName ? v.cityName[lang] : null })} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.nav.home, url: href("home", lang) },
          { name: t.vacancies.crumb, url: href("vacancies", lang) },
          { name: v.title, url },
        ])}
      />
      <Breadcrumb items={[{ label: t.nav.home, href: href("home", lang) }, { label: t.vacancies.crumb, href: href("vacancies", lang) }, { label: v.title }]} label={t.breadcrumb} />
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,840fr)_minmax(0,420fr)] lg:items-start lg:gap-x-[60px] lg:gap-y-0">
        <article className="flex min-w-0 flex-col gap-8">
          <h1 className="text-mob-subtitle text-brand-950 lg:text-h3">{v.title}</h1>
          {rows.length > 0 && (
            <section aria-labelledby="vacancy-general" className="flex flex-col gap-4 rounded-[10px] border border-gray-200 p-5">
              <h2 id="vacancy-general" className="text-subtitle-1-medium text-brand-950">
                {d.generalInfo}
              </h2>
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {rows.map((r) => (
                  <div key={r.label} className="flex flex-col gap-0.5">
                    <dt className="text-caption text-gray-500">{r.label}</dt>
                    <dd className="text-body-md text-brand-950">{r.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <div className="flex flex-col gap-3">
            <h2 className="text-subtitle-1-medium text-brand-950">{d.about}</h2>
            <Prose text={v.description} />
          </div>
          {expired ? (
            <p role="status" className="text-body-md text-gray-500">
              {d.expired}
            </p>
          ) : (
            <VacancyApplyModal lang={lang} vacancyId={v.id} triggerLabel={d.apply} t={t.vacancies.apply} />
          )}
        </article>
        <div className="flex flex-col gap-[30px] lg:col-start-2 lg:row-start-1">
          <ContactCard lang={lang} factory={factory} />
        </div>
      </div>
    </main>
  );
}
