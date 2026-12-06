"use client";

import { useActionState, useId, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { MAX_VACANCY_DESCRIPTION, VACANCY_CURRENCIES, VACANCY_EMPLOYMENT_TYPES, type VacancyRaw } from "@/features/factory/content-admin";
import { saveMyVacancy, type VacancyFormState } from "@/features/cabinet/vacancy-actions";

const input = "h-10 w-full rounded-[4px] border border-gray-200 bg-white px-3 text-body-md focus:border-brand-700 focus:outline-none";
const textarea = "w-full rounded-[4px] border border-gray-200 bg-white px-3 py-2 text-body-md focus:border-brand-700 focus:outline-none";
const select = input;

function Fields({ v, e, cities, t }: { v: VacancyRaw; e: Record<string, string>; cities: { id: number; label: string }[]; t: Dictionary["cabinet"]["vacancies"] }) {
  const id = useId();
  const [length, setLength] = useState(v.description.length);
  const err = (k: string) => (e[k] ? <span id={`${id}-${k}`} className="text-caption text-red-700">{e[k]}</span> : null);
  const aria = (k: string) => ({ "aria-invalid": !!e[k], "aria-describedby": e[k] ? `${id}-${k}` : undefined });
  return (
    <>
      <div className="flex flex-col gap-1.5 text-body-sm">
        <label htmlFor={`${id}-title`}>{t.titleField}</label>
        <input id={`${id}-title`} name="title" defaultValue={v.title} maxLength={120} {...aria("title")} className={input} />
        {err("title")}
      </div>
      <div className="flex flex-col gap-1.5 text-body-sm">
        <label htmlFor={`${id}-cityId`}>{t.cityField}</label>
        <select id={`${id}-cityId`} name="cityId" defaultValue={v.cityId} {...aria("cityId")} className={select}>
          <option value="">{t.cityPlaceholder}</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        {err("cityId")}
      </div>
      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1.5 text-body-sm">
          <label htmlFor={`${id}-salary`}>{t.salaryField}</label>
          <input id={`${id}-salary`} name="salary" type="number" min={0} max={1_000_000} defaultValue={v.salary} {...aria("salary")} className={input} />
          {err("salary")}
        </div>
        <div className="flex w-32 flex-col gap-1.5 text-body-sm">
          <label htmlFor={`${id}-currency`}>{t.currencyField}</label>
          <select id={`${id}-currency`} name="currency" defaultValue={v.currency || "AZN"} {...aria("currency")} className={select}>
            {VACANCY_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {err("currency")}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 text-body-sm">
        <label htmlFor={`${id}-employmentType`}>{t.employmentField}</label>
        <select id={`${id}-employmentType`} name="employmentType" defaultValue={v.employmentType || VACANCY_EMPLOYMENT_TYPES[0]} {...aria("employmentType")} className={select}>
          {VACANCY_EMPLOYMENT_TYPES.map((et) => (
            <option key={et} value={et}>
              {et}
            </option>
          ))}
        </select>
        {err("employmentType")}
      </div>
      <div className="flex flex-col gap-1.5 text-body-sm">
        <label htmlFor={`${id}-expiresAt`}>{t.expiresField}</label>
        <input id={`${id}-expiresAt`} name="expiresAt" type="date" defaultValue={v.expiresAt} {...aria("expiresAt")} className={input} />
        {err("expiresAt")}
      </div>
      <div className="flex flex-col gap-1.5 text-body-sm">
        <span className="flex justify-between gap-2">
          <label htmlFor={`${id}-description`}>{t.descriptionField}</label>
          <span className="text-gray-500">
            {length}/{MAX_VACANCY_DESCRIPTION}
          </span>
        </span>
        <textarea
          id={`${id}-description`}
          name="description"
          defaultValue={v.description}
          maxLength={MAX_VACANCY_DESCRIPTION}
          rows={6}
          onChange={(ev) => setLength(ev.target.value.length)}
          {...aria("description")}
          className={textarea}
        />
        {err("description")}
      </div>
    </>
  );
}

/** Yeni vakansiya (Figma 563:19658) / Vakansiyanı tənzimlə (563:20558). */
export function VacancyForm({
  lang,
  vacancyId,
  initial,
  cities,
  saved = false,
  t,
}: {
  lang: Locale;
  vacancyId: string | null;
  initial: VacancyRaw;
  cities: { id: number; label: string }[];
  saved?: boolean;
  t: Dictionary["cabinet"];
}) {
  const [state, action, pending] = useActionState(async (prev: VacancyFormState, form: FormData): Promise<VacancyFormState> => {
    return saveMyVacancy(prev, form);
  }, undefined);
  const v = state?.values ?? initial;
  const ok = state ? state.ok : saved;

  return (
    <form action={action} className="flex max-w-xl flex-col gap-4 rounded-[10px] bg-white p-6">
      <input type="hidden" name="lang" value={lang} />
      {vacancyId !== null && <input type="hidden" name="vacancyId" value={vacancyId} />}
      <Fields v={v} e={state?.errors ?? {}} cities={cities} t={t.vacancies} />
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="h-10 rounded-[4px] bg-brand-950 px-6 text-body-md text-white disabled:opacity-60">
          {t.profile.save}
        </button>
        {ok && !pending && <p role="status" className="text-body-sm text-green-600">{t.profile.saved}</p>}
        {state?.error && <p role="alert" className="text-body-sm text-red-700">{state.error}</p>}
      </div>
    </form>
  );
}
