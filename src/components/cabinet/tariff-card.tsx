"use client";

import { useActionState, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatPrice } from "@/features/tariffs/format";
import type { TariffPlan } from "@/features/tariffs/queries";
import type { BillingSettings } from "@/features/billing/settings";
import { activateTariffAction, type ActivateState } from "@/features/billing/actions";
import { Icon } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/date-only";

type Period = "month" | "year";

/** Display-only mirror of the server's `addPeriod` (tariff-change.ts) — the server computes the real
 * `endsAt`; this just shows the factory what to expect before it commits. */
function periodRangeLabel(period: Period): string {
  const start = new Date();
  const end = new Date(start);
  if (period === "year") end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  return `${formatDateOnly(start)} – ${formatDateOnly(end)}`;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 text-body-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium text-brand-950">{value}</dd>
    </div>
  );
}

/**
 * Kabinet tariff card (docs/13 Tapşırıq 2) — same card shape as the public `TariffCard` (157:2313 family),
 * but the CTA opens the "İndi qoşul" → "Ödəniş et" modal flow (475:16472 / 493:13214) instead of linking
 * out, and shows an "Aktiv Tarif" state in place of the button when this is the factory's current plan
 * (493:13527/561:15835). The payment-card fields in the Figma "Ödəniş et" screen are replaced with bank
 * transfer instructions (docs/13 R3) — card data never reaches this site.
 */
export function CabinetTariffCard({
  lang,
  plan,
  isActive,
  activeUntilLabel,
  billing,
  t,
  autoOpen = false,
}: {
  lang: Locale;
  plan: TariffPlan;
  isActive: boolean;
  activeUntilLabel: string | null;
  billing: BillingSettings;
  t: Dictionary["cabinet"]["tariffs"];
  /** `?plan=` from the public Tariflər/home "İndi qoşul" link (features/tariffs/join.ts) — opens this
   * card's modal on first paint instead of requiring a second click once the factory lands here. */
  autoOpen?: boolean;
}) {
  const [step, setStep] = useState<"closed" | "period" | "bank">(autoOpen ? "period" : "closed");
  const [period, setPeriod] = useState<Period>("month");
  // docs/13 R3 — generated once, when the bank screen opens, so it is shown BEFORE the transfer (not only
  // in the post-activation receipt): the factory can write it in the transfer's "Təyinat" field.
  const [reference, setReference] = useState("");
  const [state, action, pending] = useActionState<ActivateState, FormData>(activateTariffAction, undefined);
  const router = useRouter();

  // Clears `?plan=` once the modal has opened from it, so a refresh/back doesn't reopen it and the URL
  // stays clean (the page itself has no other query-driven state to preserve).
  useEffect(() => {
    if (autoOpen) window.history.replaceState(null, "", window.location.pathname);
  }, [autoOpen]);

  const name = plan.name[lang] || plan.name.az;
  const amountQ = period === "year" ? plan.priceYearQ : plan.priceMonthQ;
  const features = plan.features[lang]?.length ? plan.features[lang] : plan.features.az;

  // Closing after a successful activation must also refresh the page (so the card shows "Aktiv Tarif"
  // instead of "İndi qoşul") — regardless of HOW it closes (the footer button below, the dialog's own X,
  // Escape, or a backdrop click), since `state.ok` already reflects the outcome at that point.
  const close = () => {
    setStep("closed");
    if (state?.ok) router.refresh();
  };

  return (
    <article className="flex flex-col gap-6 rounded-[16px] bg-gray-50 px-2.5 pb-5 pt-2.5 lg:min-h-[559px] lg:flex-1 lg:basis-0 lg:p-2.5">
      <div className="flex min-h-[170px] flex-col gap-6 rounded-[13px] bg-white p-3 shadow-[0_16px_40px_0_rgba(119,127,168,0.15)] lg:min-h-[218px] lg:p-4">
        <div className="flex flex-col gap-8 lg:gap-12">
          <div className="flex items-center gap-2">
            <Icon name={plan.icon} size={24} className="lg:size-7" />
            <h2 className="text-mob-subtitle text-brand-950 lg:text-h5">{name}</h2>
          </div>
          <div className="flex items-end gap-1.5 lg:gap-2.5">
            <span className="text-mob-h2 text-brand-950 lg:text-h2">{formatPrice(plan.priceMonthQ)}</span>
            <span className="text-body-sm text-gray-500 lg:text-subtitle-1">{t.perMonth}</span>
          </div>
        </div>
        {isActive ? (
          <span className="flex w-full items-center justify-center rounded-[500px] bg-brand-100 px-4 py-2 text-center text-body-sm text-brand-950">
            {activeUntilLabel}
          </span>
        ) : (
          <Button type="button" size="responsive" className="w-full" onClick={() => setStep("period")}>
            {t.join}
          </Button>
        )}
      </div>
      <ul className="flex flex-col gap-4 lg:px-4">
        {features.map((f, i) => (
          <li key={i} className="flex items-start gap-1.5 text-body-sm text-gray-700">
            <Icon name="check-circle" size={20} className="shrink-0" />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      {/* A single <dialog> throughout the flow (period → bank) — two separate native dialogs
          swapping open state in the same render caused the browser to drop both (verified in
          manual testing), since showModal()/close() on different elements race each other. */}
      <Modal
        open={step !== "closed"}
        onClose={close}
        title={step === "bank" ? t.bankTitle : t.modalTitle.replace("{plan}", name)}
        closeLabel={t.close}
        actions={
          step === "period" ? (
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={() => {
                setReference(`ZV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
                setStep("bank");
              }}
            >
              {t.pay}
            </Button>
          ) : state?.ok ? (
            <Button type="button" size="lg" className="w-full" onClick={close}>
              {t.close}
            </Button>
          ) : (
            <form action={action} className="w-full">
              <input type="hidden" name="lang" value={lang} />
              <input type="hidden" name="planCode" value={plan.code} />
              <input type="hidden" name="period" value={period} />
              <input type="hidden" name="reference" value={reference} />
              <Button type="submit" size="lg" className="w-full" disabled={pending}>
                {t.sendConfirm}
              </Button>
            </form>
          )
        }
      >
        {step === "period" ? (
          <fieldset className="flex flex-col gap-3">
            <label className="flex items-center gap-2 text-body-md text-brand-950">
              <input type="radio" name="period" checked={period === "month"} onChange={() => setPeriod("month")} />
              {t.monthly.replace("{price}", formatPrice(plan.priceMonthQ))}
            </label>
            {plan.priceYearQ != null && (
              <label className="flex items-center gap-2 text-body-md text-brand-950">
                <input type="radio" name="period" checked={period === "year"} onChange={() => setPeriod("year")} />
                {t.yearly.replace("{price}", formatPrice(plan.priceYearQ))}
              </label>
            )}
          </fieldset>
        ) : state?.ok ? (
          <div className="flex flex-col gap-2">
            <p className="text-body-md text-green-600">{t.activatedSuccess}</p>
            <Row label={t.reference} value={state.reference ?? reference} />
          </div>
        ) : (
          <dl className="flex flex-col gap-3">
            <p className="text-body-sm text-gray-700">{t.bankIntro}</p>
            <Row label={t.bankName} value={billing.bankName} />
            <Row label={t.accountHolder} value={billing.accountHolder} />
            <Row label={t.iban} value={billing.iban} />
            <Row label={t.amountDue} value={amountQ != null ? formatPrice(amountQ) : "—"} />
            <Row label={t.periodLabel} value={periodRangeLabel(period)} />
            <Row label={t.reference} value={reference} />
            {billing.note && <p className="text-caption text-gray-500">{billing.note}</p>}
            {state?.error && <p className="text-caption text-red-700">{t.error}</p>}
          </dl>
        )}
      </Modal>
    </article>
  );
}
