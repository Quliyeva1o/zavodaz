"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { MIN_FILL_MS } from "@/features/contact/spam";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";

type Errors = Record<string, string>;
type Result = { ok: true } | { ok: false; errors?: Errors; error?: string } | undefined;
type Submitted = { n: number; result: Result };

const FIELD_ERROR_KEYS = new Set(["required", "email", "phone", "invalid", "tooLong"]);
/** The route's error codes (src/app/api/vakansiya/muraciet/route.ts) → this dict's keys. */
const FORM_ERROR_KEY: Record<string, keyof Dictionary["vacancies"]["apply"]["errors"]> = {
  type: "fileType",
  size: "fileSize",
  rateLimited: "rateLimited",
  notReady: "notReady",
  vacancy: "vacancy",
};

/**
 * Figma "Vakansiyaya müraciət et" 229:8262 (boş) / 235:8976 (CV yüklənib) / 244:9480 (uğurlu), mobil
 * 732:23159/732:23464/732:23660: same "Pop up" naxışı limit modalı ilə (1440×900, list/daxili arxada,
 * overlay). POST /api/vakansiya/muraciet (Tapşırıq 1) — Server Action yox, çünki 200 MB-lıq CV faylı
 * Next-in action body limitindən (1 MB) çox ola bilər.
 */
export function VacancyApplyModal({
  lang,
  vacancyId,
  triggerLabel,
  triggerClassName,
  t,
}: {
  lang: Locale;
  vacancyId: string;
  triggerLabel: string;
  triggerClassName?: string;
  t: Dictionary["vacancies"]["apply"];
}) {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const startedAt = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (open) startedAt.current = Date.now();
  }, [open]);

  const [state, action, pending] = useActionState<Submitted, FormData>(async (prev, data) => {
    data.set("startedAt", String(startedAt.current));
    try {
      const res = await fetch("/api/vakansiya/muraciet", { method: "POST", body: data });
      const json = await res.json().catch(() => ({}));
      if (res.ok) return { n: prev.n + 1, result: { ok: true } };
      return { n: prev.n + 1, result: { ok: false, errors: json.errors, error: json.error } };
    } catch {
      return { n: prev.n + 1, result: { ok: false, error: "server" } };
    }
  }, { n: 0, result: undefined });

  const r = state.result;
  const fieldErr = (k: string) => {
    const key = r && !r.ok ? r.errors?.[k] : undefined;
    return key && FIELD_ERROR_KEYS.has(key) ? t.errors[key as keyof typeof t.errors] : undefined;
  };
  const formError = r && !r.ok && !r.errors ? t.errors[FORM_ERROR_KEY[r.error ?? ""] ?? "server"] : null;
  useEffect(() => {
    if (r?.ok) startedAt.current = Date.now();
    if (r && !r.ok && r.error === "notReady") startedAt.current = Math.min(startedAt.current || Infinity, Date.now() - MIN_FILL_MS);
  }, [r]);
  const success = r?.ok === true;

  return (
    <>
      <Button type="button" size="lg" className={triggerClassName} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      {open && (
        <Modal open onClose={() => setOpen(false)} title={success ? t.successTitle : t.modalTitle} closeLabel={t.close} width={656}>
          {success ? (
            <div className="flex flex-col gap-10">
              <p className="text-body-md text-gray-500">{t.successText}</p>
              <ButtonLink href="/" size="lg" className="w-full">
                {t.home}
              </ButtonLink>
            </div>
          ) : (
            <form ref={formRef} action={action} className="flex flex-col gap-6">
              <input type="hidden" name="lang" value={lang} />
              <input type="hidden" name="vacancyId" value={vacancyId} />
              <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
              <div className="flex flex-col gap-4">
                <h3 className="text-mob-subtitle-2 text-brand-950 lg:text-subtitle-3">{t.sectionTitle}</h3>
                <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
                  <Field name="firstName" label={t.firstName} requiredMark required autoComplete="given-name" maxLength={60} error={fieldErr("firstName")} />
                  <Field name="lastName" label={t.lastName} requiredMark required autoComplete="family-name" maxLength={60} error={fieldErr("lastName")} />
                </div>
                <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2">
                  <Field name="email" type="email" label={t.email} requiredMark required autoComplete="email" maxLength={200} error={fieldErr("email")} />
                  <Field name="phone" type="tel" label={t.phone} requiredMark required autoComplete="tel" maxLength={20} error={fieldErr("phone")} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="f-cv" label={t.cvTitle} requiredMark />
                <label
                  htmlFor="f-cv"
                  className="flex cursor-pointer flex-col items-center gap-2 rounded-[4px] border border-dashed border-gray-200 px-4 py-6 text-center hover:bg-gray-50 lg:gap-3.5 lg:rounded-2xl lg:px-[60px] lg:py-[60px]"
                >
                  <input
                    id="f-cv"
                    name="cv"
                    type="file"
                    accept="application/pdf"
                    required
                    onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
                    className="sr-only"
                  />
                  <Icon name="cloud-arrow-up" size={32} className="hidden lg:block" />
                  <span className="text-body-sm text-gray-700">
                    {fileName || (
                      <>
                        {t.cvDragDrop} <span className="text-brand-700 underline">{t.cvBrowse}</span>
                      </>
                    )}
                  </span>
                </label>
                <span className="text-caption text-gray-500">{t.cvHint}</span>
              </div>
              <Button type="submit" size="lg" disabled={pending} className="w-full">
                {t.submit}
              </Button>
              {formError && (
                <p role="alert" className="text-body-sm text-red-700">
                  {formError}
                </p>
              )}
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
