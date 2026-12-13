import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { factories, siteSettings } from "@/db/schema";
import { BILLING_TAG } from "@/lib/cache/tags";
import { mergeBillingSettings, type BillingSettings } from "./settings";

export const BILLING_SETTINGS_KEY = "payment_bank_transfer";

export async function getBillingSettings(): Promise<BillingSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(BILLING_TAG);
  const [row] = await db.select({ value: siteSettings.value }).from(siteSettings).where(eq(siteSettings.key, BILLING_SETTINGS_KEY)).limit(1);
  return mergeBillingSettings(row?.value);
}

export type FactoryTariffState = { tariffCode: string; tariffUntil: Date | null };

/** Not cached (via `use cache`) — read right after an activation needs the fresh row, and this is a single indexed lookup. */
export async function getFactoryTariffState(factoryId: string): Promise<FactoryTariffState | null> {
  const [row] = await db.select({ tariffCode: factories.tariffCode, tariffUntil: factories.tariffUntil }).from(factories).where(eq(factories.id, factoryId));
  return row ?? null;
}
