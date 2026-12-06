import "server-only";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { factories, products, vacancies } from "@/db/schema";
import { getTariffs } from "@/features/tariffs/queries";
import { withinLimit, type LimitCheck } from "./limit-check";

export type { LimitCheck };

/**
 * Server-side tariff limit check (docs/12 §9.3, R6): the number itself is never hardcoded here — it comes
 * from `tariff_plans.limits` (admin-editable), so step 9 can change it without touching this code. A row
 * counts against its limit regardless of status (draft/published/hidden): hiding a listing does not free a
 * slot, only deleting it does.
 */
async function limitFor(factoryId: string, kind: "products" | "vacancies"): Promise<LimitCheck> {
  const [factory] = await db.select({ tariffCode: factories.tariffCode }).from(factories).where(eq(factories.id, factoryId));
  if (!factory) return { ok: false, limit: 0 };
  const plans = await getTariffs();
  const plan = plans.find((p) => p.code === factory.tariffCode);
  const limit = plan?.limits[kind] ?? null;

  const table = kind === "products" ? products : vacancies;
  const [row] = await db.select({ n: count() }).from(table).where(eq(table.factoryId, factoryId));
  return withinLimit(limit, row.n);
}

export const checkProductLimit = (factoryId: string): Promise<LimitCheck> => limitFor(factoryId, "products");
export const checkVacancyLimit = (factoryId: string): Promise<LimitCheck> => limitFor(factoryId, "vacancies");
