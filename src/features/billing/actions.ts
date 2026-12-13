"use server";

import type { Locale } from "@/i18n/config";
import { requireFactory } from "@/lib/auth";
import { getMyFactoryId } from "@/features/cabinet/queries";
import { TARIFF_CODES, type TariffCode } from "@/features/factories/admin";
import { activateTariff, type TariffPeriod } from "./tariff-change";

export type ActivateState = { ok?: boolean; error?: string; reference?: string } | undefined;

const langOf = (form: FormData): Locale => {
  const raw = String(form.get("lang") ?? "az");
  return (["az", "en", "ru"] as const).includes(raw as Locale) ? (raw as Locale) : "az";
};

/** Kabinet "Ödənişi göndərdim" — docs/13 R2: this single click both records the self-reported bank
 * transfer and activates the tariff (no pending/admin-approval step in v1). */
export async function activateTariffAction(_prev: ActivateState, form: FormData): Promise<ActivateState> {
  const lang = langOf(form);
  const user = await requireFactory(lang);
  const factoryId = await getMyFactoryId(user.id);
  if (!factoryId) return { error: "server" };

  const planCode = String(form.get("planCode") ?? "");
  const period: TariffPeriod = String(form.get("period") ?? "") === "year" ? "year" : "month";
  if (!TARIFF_CODES.includes(planCode as TariffCode) || planCode === "standart") return { error: "invalidPlan" };
  // docs/13 R3: generated client-side when the bank-transfer screen opened, so it is what the factory saw
  // (and could have written in the transfer) — re-validated in activateTariff before being trusted.
  const reference = String(form.get("reference") ?? "");

  const result = await activateTariff({ factoryId, planCode: planCode as TariffCode, period, reference }, lang);
  if (!result.ok) return { error: result.error };
  return { ok: true, reference: result.reference };
}
