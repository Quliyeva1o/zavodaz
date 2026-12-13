// No "server-only": shared by the cron script (scripts/jobs/tariff-expiry.mts, its own DB client) and,
// potentially, an admin "run now" action later — same reasoning as features/media/sweep.ts. Cache
// invalidation goes through tag-store.ts directly (not lib/cache/tags.ts, which calls next/cache and is
// "server-only") — the same seam the seed scripts already use outside Next's own runtime.
import { and, eq, gte, lt, ne } from "drizzle-orm";
import { factories, notificationPrefs, tariffPlans } from "@/db/schema";
import { FACTORIES_TAG, factoryTag, recordTagInvalidations, type AnyPgDb } from "@/lib/cache/tag-store";
import { formatDateOnly } from "@/lib/date-only";
import { sendMail } from "@/lib/mail";
import { tariffExpiredEmail, tariffExpiringEmail } from "@/lib/mail-templates/billing";
import { reconcileContentLimits } from "./limit-enforcement";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Missing row = every key defaults to on (same opt-out model as features/cabinet/notifications.ts). */
async function tariffExpiryOptedIn(db: AnyPgDb, userId: string): Promise<boolean> {
  const [row] = await db.select({ keys: notificationPrefs.keys }).from(notificationPrefs).where(eq(notificationPrefs.userId, userId));
  return row?.keys.tariffExpiry ?? true;
}

async function planName(db: AnyPgDb, code: string): Promise<string> {
  const [row] = await db.select({ name: tariffPlans.name }).from(tariffPlans).where(eq(tariffPlans.code, code));
  return (row?.name as { az: string } | undefined)?.az ?? code;
}

/**
 * 7/1 gün qalmış email-lər (spec §9.5/§9.9). "That day" = the UTC-day bucket `daysAhead` days from now in
 * Baku's calendar (same ±24h window the cron's own daily run interval already gives it) — a daily cron run
 * naturally sends each warning once, no extra dedup bookkeeping needed.
 */
async function sendExpiryWarnings(db: AnyPgDb, daysAhead: 7 | 1): Promise<number> {
  const from = new Date(Date.now() + daysAhead * DAY_MS);
  const to = new Date(from.getTime() + DAY_MS);
  const rows = await db
    .select({ userId: factories.userId, email: factories.email, tariffCode: factories.tariffCode, tariffUntil: factories.tariffUntil })
    .from(factories)
    .where(and(ne(factories.tariffCode, "standart"), gte(factories.tariffUntil, from), lt(factories.tariffUntil, to)));
  let sent = 0;
  for (const row of rows) {
    if (!row.userId || !row.email || !row.tariffUntil) continue;
    if (!(await tariffExpiryOptedIn(db, row.userId))) continue;
    const name = await planName(db, row.tariffCode);
    await sendMail({ to: [row.email], ...tariffExpiringEmail("az", daysAhead, name, formatDateOnly(row.tariffUntil)) });
    sent++;
  }
  return sent;
}

/**
 * Bitmiş tariflər: Standart-a salır, limitdən artığı gizlədir (R11), email göndərir. Hər zavod öz
 * tranzaksiyasında — biri uğursuz olsa, qalanları dayandırmır.
 */
async function expireOverdueTariffs(db: AnyPgDb): Promise<number> {
  const overdue = await db
    .select({ id: factories.id, userId: factories.userId, email: factories.email, tariffCode: factories.tariffCode })
    .from(factories)
    .where(and(ne(factories.tariffCode, "standart"), lt(factories.tariffUntil, new Date())));
  const [standart] = await db.select({ limits: tariffPlans.limits }).from(tariffPlans).where(eq(tariffPlans.code, "standart"));
  let expired = 0;
  for (const row of overdue) {
    try {
      const expiredPlanName = await planName(db, row.tariffCode);
      // Conditioned on the row still being overdue with the SAME tariff selected above: a factory that
      // renewed (or an admin that extended it) between the select and here must not be overwritten
      // (review finding #3). An empty `returning()` means someone else already changed it — skip the
      // reconcile/email for this row entirely.
      const changed = await db.transaction(async (tx) => {
        const updated = await tx
          .update(factories)
          .set({ tariffCode: "standart", tariffUntil: null, tariffRank: 0 })
          .where(and(eq(factories.id, row.id), eq(factories.tariffCode, row.tariffCode), lt(factories.tariffUntil, new Date())))
          .returning({ id: factories.id });
        if (updated.length === 0) return false;
        await reconcileContentLimits(tx, row.id, standart?.limits ?? { products: 0, vacancies: 0 });
        return true;
      });
      if (!changed) continue;
      await recordTagInvalidations(db, [factoryTag(row.id), FACTORIES_TAG]);
      if (row.userId && row.email && (await tariffExpiryOptedIn(db, row.userId))) {
        await sendMail({ to: [row.email], ...tariffExpiredEmail("az", expiredPlanName) });
      }
      expired++;
    } catch (error) {
      console.error("tariff-expiry: could not expire factory", row.id, error);
    }
  }
  return expired;
}

export type TariffExpiryResult = { warned7: number; warned1: number; expired: number };

export async function runTariffExpiryJob(db: AnyPgDb): Promise<TariffExpiryResult> {
  const warned7 = await sendExpiryWarnings(db, 7);
  const warned1 = await sendExpiryWarnings(db, 1);
  const expired = await expireOverdueTariffs(db);
  return { warned7, warned1, expired };
}
