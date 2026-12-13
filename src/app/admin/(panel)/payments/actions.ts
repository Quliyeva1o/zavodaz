"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { BILLING_TAG, invalidateTags } from "@/lib/cache/tags";
import { BILLING_SETTINGS_KEY } from "@/features/billing/queries";
import { parseBillingSettings, rawFromForm, rawFromSettings, type BillingRaw } from "@/features/billing/admin";
import { cancelPayment } from "@/features/billing/tariff-change";

export type BillingSaveState = { ok?: boolean; errors?: Record<string, string>; values?: BillingRaw } | undefined;

export async function saveBillingSettings(_prev: BillingSaveState, form: FormData): Promise<BillingSaveState> {
  await requireAdmin();
  const values = rawFromForm(form);
  const parsed = parseBillingSettings(values);
  if (!parsed.ok) return { errors: parsed.errors, values };
  await db.insert(siteSettings).values({ key: BILLING_SETTINGS_KEY, value: parsed.data }).onConflictDoUpdate({ target: siteSettings.key, set: { value: parsed.data } });
  await invalidateTags([BILLING_TAG]);
  return { ok: true, values: rawFromSettings(parsed.data) };
}

const idSchema = z.uuid();

export type CancelState = { ok: boolean; error?: string };

/** docs/13 R2.1 — the only admin action on a payment: reverts a self-reported one with no matching bank transfer. */
export async function cancelPaymentAction(paymentId: string, note: string): Promise<CancelState> {
  const admin = await requireAdmin();
  const parsedId = idSchema.safeParse(paymentId);
  if (!parsedId.success) return { ok: false, error: "invalid" };
  const result = await cancelPayment(parsedId.data, note.trim().slice(0, 500), admin.id);
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/payments");
  return { ok: true };
}
