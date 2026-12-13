import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { factories, payments, tariffPlans } from "@/db/schema";
import type { Localized } from "@/i18n/config";

export type PaymentItem = {
  id: string;
  factoryId: string;
  factoryName: string;
  planCode: string;
  planName: string;
  period: "month" | "year";
  amountQ: number;
  status: "approved" | "cancelled";
  reference: string;
  note: string | null;
  createdAt: Date;
};

/** Admin "Ödənişlər" list (docs/13 R2.1) — newest first, capped: payments only ever happen on a tariff
 * change, so volume stays far below what a real pagination UI would be worth building for v1. */
export async function listPayments(limit = 200): Promise<PaymentItem[]> {
  const rows = await db
    .select({
      id: payments.id,
      factoryId: payments.factoryId,
      factoryName: factories.name,
      planCode: payments.planCode,
      planName: tariffPlans.name,
      period: payments.period,
      amountQ: payments.amountQ,
      status: payments.status,
      reference: payments.reference,
      note: payments.note,
      createdAt: payments.createdAt,
    })
    .from(payments)
    .innerJoin(factories, eq(factories.id, payments.factoryId))
    .innerJoin(tariffPlans, eq(tariffPlans.code, payments.planCode))
    .orderBy(desc(payments.createdAt), desc(payments.id))
    .limit(limit);
  return rows.map((r) => ({ ...r, planName: (r.planName as Localized).az }));
}
