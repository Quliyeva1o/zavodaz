import "server-only";
import { cache } from "react";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { dictCities, dictIndustries, dictProductTypes, dictProductionModels, factories, media } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import type { CoverRef } from "@/features/factories/admin-db";
import type { ProfileInput } from "./profile-schema";

/**
 * The signed-in factory's own `factories` row (admin's `getFactoryForEdit`, keyed by `userId` instead of
 * `id`). Request-memoised: the cabinet layout's guard and the page it wraps both call this once per
 * request, same reasoning as `getSessionUser` (lib/auth/session.ts).
 */
export const getMyFactory = cache(async (userId: string) => {
  const logo = alias(media, "logo");
  const [row] = await db
    .select({
      id: factories.id,
      type: factories.type,
      name: factories.name,
      slug: factories.slug,
      customSlug: factories.customSlug,
      about: factories.about,
      industryId: factories.industryId,
      productTypeId: factories.productTypeId,
      cityId: factories.cityId,
      productionModelIds: factories.productionModelIds,
      cooperation: factories.cooperation,
      profileSetupDone: factories.profileSetupDone,
      legalName: factories.legalName,
      equipmentText: factories.equipmentText,
      employeeCount: factories.employeeCount,
      capacityText: factories.capacityText,
      phone: factories.phone,
      email: factories.email,
      website: factories.website,
      address: factories.address,
      youtubeUrl: factories.youtubeUrl,
      socials: factories.socials,
      coverId: factories.coverId,
      coverVariants: media.variants,
      logoId: factories.logoId,
      logoVariants: logo.variants,
    })
    .from(factories)
    .leftJoin(media, eq(media.id, factories.coverId))
    .leftJoin(logo, eq(logo.id, factories.logoId))
    .where(eq(factories.userId, userId));
  if (!row) return null;
  const { coverId, coverVariants, logoId, logoVariants, ...factory } = row;
  const cover: CoverRef | null = coverId && coverVariants ? { id: coverId, variants: coverVariants } : null;
  const logoRef: CoverRef | null = logoId && logoVariants ? { id: logoId, variants: logoVariants } : null;
  return { factory, cover, logo: logoRef };
});

export type MyFactory = NonNullable<Awaited<ReturnType<typeof getMyFactory>>>["factory"];

/** Just the id (ownership checks in content actions — gallery/certificates/files/video). */
export async function getMyFactoryId(userId: string): Promise<string | null> {
  const [row] = await db.select({ id: factories.id }).from(factories).where(eq(factories.userId, userId));
  return row?.id ?? null;
}

/**
 * The signed-in factory's own id, for self-service CRUD server actions (products/vacancies/applications/
 * inquiries) — `factoryId` is never taken from the client. Denies (returns null) a non-factory session
 * AND a factory still on a temporary password, the same forced-reset-first rule `requireFactory` enforces
 * for page loads (spec §9.1 bənd 3) — these actions call `getSessionUser` directly (not `requireFactory`,
 * which redirects) since a Server Action should return a typed result, not throw a page redirect.
 */
export async function myFactoryId(): Promise<string | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "factory" || user.mustChangePassword) return null;
  return getMyFactoryId(user.id);
}

/** A vacancy's optional city, if set, must reference a real row (the FK has no app-level check otherwise). */
export async function cityExists(cityId: number | null): Promise<boolean> {
  if (cityId === null) return true;
  const [row] = await db.select({ id: dictCities.id }).from(dictCities).where(eq(dictCities.id, cityId));
  return !!row;
}

/** Field errors for dictionary ids that do not exist (admin's `missingDictRefs`, for the self-service schema's shape). */
export async function missingProfileDictRefs(d: Pick<ProfileInput, "cityId" | "industryId" | "productTypeId" | "productionModelIds">): Promise<Record<string, string>> {
  const errors: Record<string, string> = {};
  const one = async (field: string, t: typeof dictCities | typeof dictIndustries | typeof dictProductTypes, id: number) => {
    const [row] = await db.select({ id: t.id }).from(t).where(eq(t.id, id));
    if (!row) errors[field] = "Seçilmiş dəyər tapılmadı";
  };
  await Promise.all([
    one("cityId", dictCities, d.cityId),
    one("industryId", dictIndustries, d.industryId),
    one("productTypeId", dictProductTypes, d.productTypeId),
    (async () => {
      const rows = await db.select({ id: dictProductionModels.id }).from(dictProductionModels).where(inArray(dictProductionModels.id, d.productionModelIds));
      if (rows.length !== d.productionModelIds.length) errors.productionModelIds = "Seçilmiş dəyər tapılmadı";
    })(),
  ]);
  return errors;
}

/** Case-insensitive uniqueness check for the fərdi URL (R5), excluding the factory's own current value. */
export async function isCustomSlugTaken(slug: string, excludeFactoryId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: factories.id })
    .from(factories)
    .where(and(sql`lower(${factories.customSlug}) = lower(${slug})`, ne(factories.id, excludeFactoryId)));
  return !!row;
}
