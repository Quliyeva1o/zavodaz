import "server-only";
import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { factories, media } from "@/db/schema";
import type { CoverRef } from "@/features/factories/admin-db";

/** The signed-in factory's own `factories` row (admin's `getFactoryForEdit`, keyed by `userId` instead of `id`). */
export async function getMyFactory(userId: string) {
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
}

export type MyFactory = NonNullable<Awaited<ReturnType<typeof getMyFactory>>>["factory"];

/** Just the id (ownership checks in content actions — gallery/certificates/files/video). */
export async function getMyFactoryId(userId: string): Promise<string | null> {
  const [row] = await db.select({ id: factories.id }).from(factories).where(eq(factories.userId, userId));
  return row?.id ?? null;
}
