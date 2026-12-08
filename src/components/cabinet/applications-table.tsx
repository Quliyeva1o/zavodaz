"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { vacancyApplicationsHref } from "@/i18n/routes";
import { Pagination } from "@/components/catalog/pagination";
import type { ApplicationRow } from "@/features/cabinet/applications";
import { deleteMyApplications } from "@/features/cabinet/application-actions";
import type { Paged } from "@/features/factory/types";

/** `<select>` that navigates on change (no dedicated reusable query-string auto-submit fits a path-based route here). */
function VacancyFilterSelect({ value, options, allLabel, countSuffix }: { value: string; options: { id: string; title: string; count: number }[]; allLabel: string; countSuffix: string }) {
  return (
    <select
      value={value}
      onChange={(e) => {
        window.location.href = e.target.value;
      }}
      className="h-10 w-full max-w-xs rounded-[4px] border border-gray-200 bg-white px-3 text-body-md"
    >
      <option value="all">{allLabel}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.title} ({o.count} {countSuffix})
        </option>
      ))}
    </select>
  );
}

/**
 * Vakansiya müraciətləri (Figma 589:18331 / 604:19644 seçim halı): dropdown (spec §9.3 dizayner əlavəsi,
 * default "Bütün vakansiyalar") + Ad Soyad/E-mail/Telefon/CV/Yüklə, seçib-sil, səhifələmə — docs/12 R4-ə
 * görə məhsul müraciətləri cədvəli ilə eyni seçib-sil/səhifələmə naxışı, fərq yalnız CV sütunu və dropdown-dadır.
 */
export function ApplicationsTable({
  lang,
  vacancyId,
  vacancyOptions,
  currentPage,
  page,
  t,
}: {
  lang: Locale;
  vacancyId: string | null;
  vacancyOptions: { id: string; title: string; count: number }[];
  currentPage: number;
  page: Paged<ApplicationRow>;
  t: Dictionary["cabinet"]["vacancies"]["applications"];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const selectOptions = vacancyOptions.map((o) => ({ ...o, id: vacancyApplicationsHref(lang, o.id) }));
  const selectValue = vacancyId ? vacancyApplicationsHref(lang, vacancyId) : "all";
  const base = vacancyApplicationsHref(lang, vacancyId ?? undefined);

  return (
    <div className="flex flex-col gap-4">
      <VacancyFilterSelect value={selectValue} options={selectOptions.map((o) => ({ id: o.id, title: o.title, count: o.count }))} allLabel={t.allVacancies} countSuffix={t.countSuffix} />
      {page.items.length === 0 ? (
        <p className="text-body-sm text-gray-500">{t.empty}</p>
      ) : (
        <>
          <form action={deleteMyApplications} className="flex flex-col gap-3">
            <input type="hidden" name="lang" value={lang} />
            {vacancyId && <input type="hidden" name="vacancyId" value={vacancyId} />}
            {selected.size > 0 && (
              <button type="submit" className="self-start text-body-sm text-red-700 underline hover:no-underline">
                {t.deleteSelected} ({selected.size})
              </button>
            )}
            <table className="w-full overflow-hidden rounded-[10px] bg-white text-left text-body-md">
              <thead className="text-body-sm text-gray-500">
                <tr>
                  <th className="p-3" aria-hidden />
                  <th className="p-3">{t.name}</th>
                  <th className="p-3">{t.email}</th>
                  <th className="p-3">{t.phone}</th>
                  <th className="p-3">{t.cv}</th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((row) => (
                  <tr key={row.id} className="border-t border-gray-100">
                    <td className="p-3">
                      <input type="checkbox" name="id" value={row.id} checked={selected.has(row.id)} onChange={() => toggle(row.id)} aria-label={`${row.firstName} ${row.lastName}`} />
                    </td>
                    <td className="p-3">
                      {row.firstName} {row.lastName}
                    </td>
                    <td className="p-3">{row.email}</td>
                    <td className="p-3">{row.phone}</td>
                    <td className="p-3">
                      <a href={`/api/kabinet/applications/${row.id}/cv`} className="text-brand-700 underline hover:no-underline">
                        {t.download}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </form>
          <Pagination current={currentPage} count={page.pageCount} hrefFor={(n) => `${base}?page=${n}`} label={t.pager} lang={lang} />
        </>
      )}
    </div>
  );
}
