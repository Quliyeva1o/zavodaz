import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { factories, statsDaily } from "@/db/schema";

export type FactoryStatsSummary = { views: number; websiteClicks: number; applications: number; rating: number };

/** Kabinet "Statistika" (docs/13 R5): all-time totals, Figma's 4 cards exactly — no period filter yet. */
export async function getFactoryStatsSummary(factoryId: string): Promise<FactoryStatsSummary> {
  const [[totals], [factory]] = await Promise.all([
    db
      .select({
        views: sql<number>`coalesce(sum(${statsDaily.views}), 0)::int`,
        websiteClicks: sql<number>`coalesce(sum(${statsDaily.websiteClicks}), 0)::int`,
        applications: sql<number>`coalesce(sum(${statsDaily.applications}), 0)::int`,
      })
      .from(statsDaily)
      .where(eq(statsDaily.factoryId, factoryId)),
    db.select({ ratingAvg: factories.ratingAvg }).from(factories).where(eq(factories.id, factoryId)),
  ]);
  return { views: totals?.views ?? 0, websiteClicks: totals?.websiteClicks ?? 0, applications: totals?.applications ?? 0, rating: factory?.ratingAvg ?? 0 };
}
