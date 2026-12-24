import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { getVacancyBySlug } from "@/features/vacancies/queries";
import { getFactoryBySlug } from "@/features/factory/queries";
import { formatDay, salaryText } from "@/features/factory/view";
import { mediaSrc, mediaSrcSet } from "@/features/media/url";
import { telHref } from "@/features/settings/links";
import { SITE_NAME } from "@/features/pages/seo-title";
import { siteUrl } from "@/lib/seo";
import { breadcrumbJsonLd, jobPostingJsonLd, JsonLd } from "@/lib/structured-data";
import { Breadcrumb } from "@/components/page/breadcrumb";
import { Prose } from "@/components/ui/prose";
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
 * Figma "Vakansiyalar/Daxili" 220:7700 (desktop, main content card 227:8046: 788 wide, border, pad 24, gap 40) /
 * 731:22877 (mobile, no border on this part, gap 24): breadcrumb, title (`mob-h2`/`h3`), "Ümumi məlumat" (Şəhər/
 * Maaş/İş rejimi/Yerləşmə tarixi/Bitmə tarixi — one row per line, label/value side-by-side desktop (`subtitle-2`),
 * stacked mobile (`body-md`)), "Haqqında". Right column (desktop 500 wide, gap-x 32 between the two — not a
 * reused `ContactCard`: Figma 227:8168 is its own bordered card — logo/legalName/type (227:8212), phone/email as
 * plain label:value rows (227:8173, no icons), then "Müraciət et" (227:8237) inside the SAME card; mobile puts
 * this card below "Haqqında" in the same single column (732:23133).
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
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,788fr)_minmax(0,500fr)] lg:items-start lg:gap-x-8 lg:gap-y-0">
        <article className="flex min-w-0 flex-col gap-6 lg:gap-10 lg:rounded-[10px] lg:border lg:border-gray-200 lg:p-6">
          <h1 className="text-mob-h2 text-brand-950 lg:text-h3">{v.title}</h1>
          {rows.length > 0 && (
            <section aria-labelledby="vacancy-general" className="flex flex-col gap-4 lg:gap-6">
              <h2 id="vacancy-general" className="text-mob-subtitle text-brand-950 lg:text-h5">
                {d.generalInfo}
              </h2>
              <dl className="flex flex-col gap-3 lg:gap-5">
                {rows.map((r) => (
                  <div key={r.label} className="flex flex-col gap-0.5 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
                    <dt className="text-body-md text-gray-700 lg:text-subtitle-2">{r.label}</dt>
                    <dd className="text-body-md text-brand-950 lg:text-subtitle-2">{r.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <div className="flex flex-col gap-3 lg:gap-6">
            <h2 className="text-mob-subtitle text-brand-950 lg:text-h5">{d.about}</h2>
            <Prose text={v.description} />
          </div>
        </article>
        <div className="flex flex-col gap-6 rounded-[10px] border border-gray-200 p-3 lg:col-start-2 lg:row-start-1 lg:gap-10 lg:p-6">
          <div className="flex items-center gap-4">
            <div className="size-10 shrink-0 overflow-hidden rounded-full bg-gray-50 lg:size-[62px]">
              {factory.logo && (
                // eslint-disable-next-line @next/next/no-img-element -- own /media route
                <img
                  src={mediaSrc(factory.logo, 124)}
                  srcSet={mediaSrcSet(factory.logo)}
                  sizes="(min-width:1024px) 62px, 40px"
                  width={62}
                  height={62}
                  alt=""
                  decoding="async"
                  className="size-full object-cover"
                />
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-body-md text-brand-950 [overflow-wrap:anywhere] lg:text-subtitle-1-medium">{factory.legalName}</span>
              <span className="text-body-sm text-gray-700 lg:text-subtitle-2">{t.factoryType[factory.type]}</span>
            </div>
          </div>
          <div className="flex flex-col gap-5">
            {factory.phone && (
              <div className="flex flex-col gap-1.5 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
                <span className="text-body-md text-gray-700 lg:text-subtitle-3">{d.phone}</span>
                <a href={telHref(factory.phone)} className="text-body-md text-brand-950 lg:text-subtitle-3">
                  {factory.phone}
                </a>
              </div>
            )}
            {factory.email && (
              <div className="flex flex-col gap-1.5 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
                <span className="text-body-md text-gray-700 lg:text-subtitle-3">{d.email}</span>
                <a href={`mailto:${factory.email}`} className="min-w-0 [overflow-wrap:anywhere] text-body-md text-brand-950 lg:text-subtitle-3">
                  {factory.email}
                </a>
              </div>
            )}
          </div>
          {expired ? (
            <p role="status" className="text-body-md text-gray-500">
              {d.expired}
            </p>
          ) : (
            <VacancyApplyModal lang={lang} vacancyId={v.id} triggerLabel={d.apply} triggerClassName="w-full" t={t.vacancies.apply} />
          )}
        </div>
      </div>
    </main>
  );
}
