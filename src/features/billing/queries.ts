import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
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
