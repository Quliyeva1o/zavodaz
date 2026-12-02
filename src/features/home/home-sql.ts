import { and, eq, gt } from "drizzle-orm";
import { factories, media } from "@/db/schema";
import { cardColumns, DEFAULT_ORDER, PUBLISHED, toCardData, type CardRow } from "@/features/catalog/catalog-sql";
import { FACTORY_TYPES, type FactoryCardData, type FactoryType } from "@/features/catalog/types";
import type { AnyPgDb } from "@/lib/cache/tag-store";

// No "server-only" and no next/cache: the uncached SQL, called by ./queries.ts and by the DB test (tests/e2e/home.spec.ts).

/** Cards per home section (desktop: 4 columns × 3 rows; the mobile carousel shows the first 10). */
export const HOME_LIMIT = 12;

export type HomeSections = { recommended: FactoryCardData[]; byType: Record<FactoryType, FactoryCardData[]> };

/**
 * Seven small `LIMIT 12` queries in the catalog's default order (step 2: recommended = tariff_rank > 0, a type section =
 * the type's default order), run in parallel; each one walks a partial index (factories_pub_default_idx / factories_pub_type_idx).
 */
export async function buildHomeSections(db: AnyPgDb): Promise<HomeSections> {
  const list = (extra: ReturnType<typeof gt> | ReturnType<typeof eq>) =>
    db
      .select(cardColumns)
      .from(factories)
      .leftJoin(media, eq(media.id, factories.coverId))
      .where(and(PUBLISHED, extra))
      .orderBy(...DEFAULT_ORDER)
      .limit(HOME_LIMIT)
      .then((rows) => (rows as unknown as CardRow[]).map(toCardData));
  const [recommended, ...perType] = await Promise.all([list(gt(factories.tariffRank, 0)), ...FACTORY_TYPES.map((t) => list(eq(factories.type, t)))]);
  return { recommended, byType: Object.fromEntries(FACTORY_TYPES.map((t, i) => [t, perType[i]])) as Record<FactoryType, FactoryCardData[]> };
}
