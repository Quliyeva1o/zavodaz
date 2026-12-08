import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cabinetPath } from "@/i18n/routes";
import { formatDay, salaryText } from "@/features/factory/view";
import type { MyVacancy } from "@/features/cabinet/vacancies";
import { deleteMyVacancy } from "@/features/cabinet/vacancy-actions";
import { DeleteModal } from "./delete-modal";

/**
 * Figma kabinet vakansiya kartı (589:18016): tarix + başlıq + maaş/Ay. İkon-only düymələr üçün hələ
 * ixrac olunmuş Figma ikonu yoxdur (step 7 R4-dəki eyni qərar) — mətn düymələri istifadə olunur.
 */
export function VacanciesList({ lang, items, perMonth, t }: { lang: Locale; items: MyVacancy[]; perMonth: string; t: Dictionary["cabinet"] }) {
  const base = cabinetPath("vacancies", lang);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-sm text-gray-500">{t.vacancies.limitNote}</p>
      <ul className="flex flex-col gap-3">
        <li>
          <a href={`${base}?form=yeni`} className="flex items-center justify-center gap-4 rounded-[10px] border border-dashed border-gray-200 p-5 hover:bg-gray-50">
            <span className="text-body-sm text-gray-700">{t.vacancies.emptyAdd}</span>
            <span className="rounded-[4px] bg-brand-950 px-4 py-2 text-body-sm text-white">{t.vacancies.add}</span>
          </a>
        </li>
        {items.map((v) => {
          const salary = salaryText(v.salary, v.currency);
          return (
            <li key={v.id} className="flex items-center justify-between gap-4 rounded-[10px] bg-gray-50 p-4">
              <div className="flex flex-col gap-1">
                {v.publishedAt && <time dateTime={v.publishedAt.toISOString()} className="text-caption-tight text-gray-500">{formatDay(v.publishedAt)}</time>}
                <p className="text-body-sm text-brand-950">{v.title}</p>
              </div>
              {salary && (
                <p className="text-body-sm text-brand-600">
                  {salary}
                  <span className="text-gray-500">{perMonth}</span>
                </p>
              )}
              <div className="flex items-center gap-4">
                <a href={`${base}?form=redakte&id=${v.id}`} className="text-body-sm text-brand-700 underline hover:no-underline">
                  {t.vacancies.edit}
                </a>
                <DeleteModal
                  label={t.gallery.delete}
                  title={t.vacancies.deleteTitle}
                  confirmText={t.vacancies.deleteConfirm}
                  cancelLabel={t.vacancies.cancel}
                  deleteLabel={t.vacancies.deleteTitle}
                  closeLabel={t.vacancies.close}
                  action={deleteMyVacancy}
                  hidden={{ vacancyId: v.id, lang }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
