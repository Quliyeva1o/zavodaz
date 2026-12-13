// Keeps a factory's published products/vacancies within its tariff's limits whenever that tariff
// changes (docs/13 R11): activation (features/billing/tariff-change.ts), admin cancellation, and the
// step-9 cron (expiry) all funnel through this. Two near-identical blocks instead of one generic
// helper over `products | vacancies` — Drizzle's column types differ (bigint id vs uuid id) enough
// that a shared helper fights the type checker more than it saves.
import { and, asc, eq, inArray } from "drizzle-orm";
import { products, vacancies } from "@/db/schema";
import type { AnyPgDb } from "@/lib/cache/tag-store";

export type ContentLimits = { products: number | null; vacancies: number | null };

/**
 * `limit === null` restores every row this mechanism had hidden (unlimited tariff). Otherwise: the
 * oldest-created `limit` published rows stay published; extra published rows are hidden
 * (`hiddenByLimit = true`, never touching a row the owner hid themselves); if there is now room,
 * previously auto-hidden rows are restored, oldest first, up to the limit. Must run inside the same
 * transaction that changes `factories.tariff_code`, so a concurrent create/edit never sees a
 * half-applied limit.
 */
export async function reconcileContentLimits(tx: AnyPgDb, factoryId: string, limits: ContentLimits): Promise<void> {
  await reconcileProducts(tx, factoryId, limits.products);
  await reconcileVacancies(tx, factoryId, limits.vacancies);
}

async function reconcileProducts(tx: AnyPgDb, factoryId: string, limit: number | null): Promise<void> {
  if (limit === null) {
    await tx.update(products).set({ status: "published", hiddenByLimit: false }).where(and(eq(products.factoryId, factoryId), eq(products.hiddenByLimit, true)));
    return;
  }
  const published = await tx
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.factoryId, factoryId), eq(products.status, "published")))
    .orderBy(asc(products.createdAt), asc(products.id));
  if (published.length > limit) {
    const toHide = published.slice(limit).map((r) => r.id);
    await tx.update(products).set({ status: "hidden", hiddenByLimit: true }).where(inArray(products.id, toHide));
  } else if (published.length < limit) {
    const room = limit - published.length;
    const hidden = await tx
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.factoryId, factoryId), eq(products.hiddenByLimit, true)))
      .orderBy(asc(products.createdAt), asc(products.id))
      .limit(room);
    if (hidden.length) {
      await tx.update(products).set({ status: "published", hiddenByLimit: false }).where(
        inArray(products.id, hidden.map((r) => r.id)),
      );
    }
  }
}

async function reconcileVacancies(tx: AnyPgDb, factoryId: string, limit: number | null): Promise<void> {
  if (limit === null) {
    await tx.update(vacancies).set({ status: "published", hiddenByLimit: false }).where(and(eq(vacancies.factoryId, factoryId), eq(vacancies.hiddenByLimit, true)));
    return;
  }
  const published = await tx
    .select({ id: vacancies.id })
    .from(vacancies)
    .where(and(eq(vacancies.factoryId, factoryId), eq(vacancies.status, "published")))
    .orderBy(asc(vacancies.createdAt), asc(vacancies.id));
  if (published.length > limit) {
    const toHide = published.slice(limit).map((r) => r.id);
    await tx.update(vacancies).set({ status: "hidden", hiddenByLimit: true }).where(inArray(vacancies.id, toHide));
  } else if (published.length < limit) {
    const room = limit - published.length;
    const hidden = await tx
      .select({ id: vacancies.id })
      .from(vacancies)
      .where(and(eq(vacancies.factoryId, factoryId), eq(vacancies.hiddenByLimit, true)))
      .orderBy(asc(vacancies.createdAt), asc(vacancies.id))
      .limit(room);
    if (hidden.length) {
      await tx.update(vacancies).set({ status: "published", hiddenByLimit: false }).where(
        inArray(vacancies.id, hidden.map((r) => r.id)),
      );
    }
  }
}
