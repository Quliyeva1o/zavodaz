"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { submitProductInquiry, type ProductInquiryState } from "@/features/products/inquiry-actions";
import { MIN_FILL_MS } from "@/features/contact/spam";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";

type Submitted = { n: number; result: ProductInquiryState };

// The route returns applicant-fields.ts's raw zod codes (required/email/phone/invalid/tooLong) — translate
// them through the dictionary rather than rendering the bare code (vacancy-apply-modal.tsx's own pattern).
const FIELD_ERROR_KEYS = new Set(["required", "email", "phone", "invalid", "tooLong"]);

/**
 * "Məhsula Müraciət" (Figma Pop up 1247:52842, 656×382 — the desktop instance still shows a stray "CV
 * Yükləyin" section inherited from reusing the vacancy application's component; the mobile frame
 * (1247:53259) and the kabinet "Müraciətlər" table (1249:55200, no CV column) both agree there is no CV
 * field here, so it is dropped, docs/12). Plain Server Action (features/products/inquiry-actions.ts): no
 * file upload, well under Next's default action body limit — unlike the vacancy CV application.
 */
export function ProductInquiryModal({ productId, triggerLabel, t }: { productId: number; triggerLabel: string; t: Dictionary["factory"]["inquiry"] }) {
  const [open, setOpen] = useState(false);
  const startedAt = useRef(0);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (open) startedAt.current = Date.now();
  }, [open]);

  const [state, action, pending] = useActionState<Submitted, FormData>(async (prev, data) => {
    data.set("startedAt", String(startedAt.current));
    data.set("productId", String(productId));
    try {
      return { n: prev.n + 1, result: await submitProductInquiry(prev.result, data) };
    } catch {
      return { n: prev.n + 1, result: { ok: false, formError: "server" } };
    }
  }, { n: 0, result: undefined });

  const r = state.result;
  const v = (r && !r.ok ? r.values : undefined) ?? {};
  const err = (k: string) => {
    const key = r && !r.ok ? r.errors?.[k] : undefined;
    return key && FIELD_ERROR_KEYS.has(key) ? t.errors[key as keyof typeof t.errors] : undefined;
  };
  useEffect(() => {
    if (r && !r.ok && r.errors) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    if (r?.ok) startedAt.current = Date.now();
    if (r && !r.ok && r.formError === "notReady") startedAt.current = Math.min(startedAt.current || Infinity, Date.now() - MIN_FILL_MS);
  }, [r]);

  const success = r?.ok === true;

  return (
    <>
      <Button type="button" size="md" className="w-[148px] shrink-0" onClick={() => setOpen(true)}>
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
            <form key={state.n} ref={form} action={action} className="flex flex-col gap-6">
              <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
              <h3 className="text-subtitle-2s text-brand-950">{t.sectionTitle}</h3>
              <Field name="firstName" label={t.firstName} requiredMark required autoComplete="given-name" maxLength={60} defaultValue={v.firstName} error={err("firstName")} />
              <Field name="lastName" label={t.lastName} requiredMark required autoComplete="family-name" maxLength={60} defaultValue={v.lastName} error={err("lastName")} />
              <Field name="email" type="email" label={t.email} requiredMark required autoComplete="email" maxLength={200} defaultValue={v.email} error={err("email")} />
              <Field name="phone" type="tel" label={t.phone} requiredMark required autoComplete="tel" maxLength={20} defaultValue={v.phone} error={err("phone")} />
              <Button type="submit" size="lg" disabled={pending} className="w-full">
                {t.submit}
              </Button>
              {r && !r.ok && r.formError && (
                <p role="alert" className="text-body-sm text-red-700">
                  {t.errors[r.formError]}
                </p>
              )}
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
