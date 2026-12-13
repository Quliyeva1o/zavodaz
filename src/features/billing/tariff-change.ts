import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import { factories, payments } from "@/db/schema";
import type { Locale } from "@/i18n/config";
import { tariffRankOf, type TariffCode } from "@/features/factories/admin";
import { getTariffs } from "@/features/tariffs/queries";
import { getContactSettings } from "@/features/contact/queries";
import { FACTORIES_TAG, factoryTag, invalidateTags } from "@/lib/cache/tags";
import { formatDateOnly } from "@/lib/date-only";
import { sendMail } from "@/lib/mail";
import { tariffActivatedAdminNotice, tariffActivatedEmail, tariffCancelledEmail } from "@/lib/mail-templates/billing";
import { reconcileContentLimits } from "./limit-enforcement";
import type { CheckoutRequest, CheckoutResult } from "./provider";

export type TariffPeriod = "month" | "year";

const REFERENCE = /^ZV-[A-Z0-9]{6,12}$/;

function addPeriod(from: Date, period: TariffPeriod): Date {
  const d = new Date(from);
  if (period === "year") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d;
}

/**
 * docs/13 R2 — the v1 "manual bank transfer" `PaymentProvider.createCheckout()`: there is no real
 * gateway to redirect to, so the factory's "Ödənişi göndərdim" click activates the tariff at once
 * (R2.1: an admin can still `cancelPayment` it back out if the bank transfer turns out not to exist).
 */
export async function activateTariff(req: CheckoutRequest, lang: Locale): Promise<CheckoutResult> {
  if (req.planCode === "standart") return { ok: false, error: "invalidPlan" };
  const plan = (await getTariffs()).find((p) => p.code === req.planCode);
  if (!plan) return { ok: false, error: "invalidPlan" };
  const amountQ = req.period === "year" ? plan.priceYearQ : plan.priceMonthQ;
  if (amountQ == null) return { ok: false, error: "invalidPlan" };

  const now = new Date();
  const endsAt = addPeriod(now, req.period);
  // docs/13 R3: the factory saw this reference on the bank-transfer screen before sending money, so it
  // (not a fresh one) is what it could have written in the transfer's "Təyinat" field. Only trusted once
  // validated — a malformed/missing one (hand-crafted request) still gets a fresh, well-formed one.
  const reference = REFERENCE.test(req.reference) ? req.reference : `ZV-${randomUUID().slice(0, 8).toUpperCase()}`;

  const row = await db.transaction(async (tx) => {
    const [factory] = await tx.select({ id: factories.id, email: factories.email, name: factories.name }).from(factories).where(eq(factories.id, req.factoryId)).for("update");
    if (!factory) return null;
    const [inserted] = await tx
      .insert(payments)
      .values({ factoryId: req.factoryId, planCode: req.planCode, period: req.period, amountQ, reference, startsAt: now, endsAt })
      .returning({ id: payments.id });
    await tx
      .update(factories)
      .set({ tariffCode: req.planCode, tariffUntil: endsAt, tariffRank: tariffRankOf(req.planCode, endsAt, now) })
      .where(eq(factories.id, req.factoryId));
    await reconcileContentLimits(tx, req.factoryId, plan.limits);
    return { paymentId: inserted.id, factoryEmail: factory.email, factoryName: factory.name };
  });
  if (!row) return { ok: false, error: "notFound" };

  // FACTORIES_TAG too: catalog/home/search order by tariffRank, and the public vacancy list reads the
  // same tag — both must drop their cache along with this factory's own page (review finding #1).
  await invalidateTags([factoryTag(req.factoryId), FACTORIES_TAG]);

  after(async () => {
    const until = formatDateOnly(endsAt);
    if (row.factoryEmail) await sendMail({ to: [row.factoryEmail], ...tariffActivatedEmail(lang, plan.name[lang], until) });
    const adminEmails = (await getContactSettings()).notifyEmails;
    if (adminEmails.length) {
      await sendMail({
        to: adminEmails,
        ...tariffActivatedAdminNotice({ factoryName: row.factoryName, planName: plan.name.az, period: req.period, amountQ, reference }),
      });
    }
  });

  return { ok: true, paymentId: row.paymentId, reference };
}

export type CancelResult = { ok: true } | { ok: false; error: "notFound" | "notCurrent" };

/**
 * docs/13 R2.1 — an admin's only lever over a self-reported payment: when the bank statement shows no
 * matching transfer, this reverts the factory to the Standard tariff and hides whatever no longer fits
 * (features/billing/limit-enforcement.ts). Refuses when the factory has since paid for a *different*
 * tariff than this payment's (an older, already-superseded payment must not undo a newer one).
 */
export async function cancelPayment(paymentId: string, note: string, adminId: string): Promise<CancelResult> {
  const standart = (await getTariffs()).find((p) => p.code === "standart");

  const row = await db.transaction(async (tx) => {
    const [payment] = await tx.select().from(payments).where(eq(payments.id, paymentId)).for("update");
    if (!payment || payment.status !== "approved") return "notFound" as const;
    const [factory] = await tx
      .select({ id: factories.id, email: factories.email, tariffCode: factories.tariffCode, tariffUntil: factories.tariffUntil })
      .from(factories)
      .where(eq(factories.id, payment.factoryId))
      .for("update");
    if (!factory) return "notFound" as const;
    if (factory.tariffCode !== payment.planCode) return "notCurrent" as const;
    // Not just "same plan code" — this payment must still BE the factory's current period: its own
    // `endsAt` has to match what's on the factory row. Plan code alone would also let cancelling an old,
    // already-superseded payment (same plan paid twice, or an admin's manual grant/extension since) undo
    // a period it never set up.
    if (!factory.tariffUntil || factory.tariffUntil.getTime() !== payment.endsAt.getTime()) return "notCurrent" as const;
    const [latest] = await tx
      .select({ id: payments.id })
      .from(payments)
      .where(and(eq(payments.factoryId, factory.id), eq(payments.status, "approved")))
      .orderBy(desc(payments.createdAt), desc(payments.id))
      .limit(1);
    if (latest?.id !== payment.id) return "notCurrent" as const;
    await tx.update(payments).set({ status: "cancelled", note, decidedAt: new Date(), decidedBy: adminId }).where(eq(payments.id, paymentId));
    await tx.update(factories).set({ tariffCode: "standart", tariffUntil: null, tariffRank: 0 }).where(eq(factories.id, factory.id));
    await reconcileContentLimits(tx, factory.id, standart?.limits ?? { products: 0, vacancies: 0 });
    return { factoryId: factory.id, factoryEmail: factory.email, planCode: payment.planCode as TariffCode };
  });
  if (row === "notFound") return { ok: false, error: "notFound" };
  if (row === "notCurrent") return { ok: false, error: "notCurrent" };

  await invalidateTags([factoryTag(row.factoryId), FACTORIES_TAG]);

  after(async () => {
    if (!row.factoryEmail) return;
    const plans = await getTariffs();
    const planName = plans.find((p) => p.code === row.planCode)?.name.az ?? row.planCode;
    // No stored language preference for a factory account — admin-initiated, so AZ (every factory operates in AZ).
    await sendMail({ to: [row.factoryEmail], ...tariffCancelledEmail("az", planName, note) });
  });

  return { ok: true };
}
