import "server-only";
import { and, count, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { dictCities, factories, media, vacancies } from "@/db/schema";
import { FACTORIES_TAG } from "@/lib/cache/tags";
import { azNormalize } from "@/features/search/normalize";
import type { Localized } from "@/i18n/config";
import type { MediaImage, Paged } from "@/features/factory/types";

export type PublicVacanciesSort = "recent" | "salary";

export const PUBLIC_VACANCIES_PAGE_SIZE = 12;

const pageCountOf = (total: number, size: number) => Math.ceil(total / size);
const offsetOf = (page: number, size: number) => Math.max(0, page - 1) * size;

/** Published, not expired, and its factory published too (spec §9.3: only open vacancies are public). */
const openPublicVacancies = and(
  eq(vacancies.status, "published"),
  eq(factories.status, "published"),
  or(isNull(vacancies.expiresAt), gt(vacancies.expiresAt, sql`now()`)),
);

export type PublicVacancyCard = {
  id: string;
  slug: string;
  title: string;
  cityId: number | null;
  salary: number | null;
  currency: string;
  employmentType: string;
  publishedAt: Date | null;
  expiresAt: Date | null;
  factoryName: string;
  factorySlug: string;
  logo: MediaImage | null;
};

/**
 * `/vakansiyalar`: every open vacancy across every published factory. `q` (Figma 220:5892/728:22674, title
 * search, `az_norm` + `ILIKE` — no index: a secondary feature, not the catalog/news full-text search) and
 * `sort` (Figma "Dropdown" 220:5894/728:22675: "Ən son paylaşılan" default, "Maaşa görə" the only other option
 * the mockup implies — nothing further is specified, controller choice) narrow/order the list.
 */
export async function getPublicVacancies(page: number, opts?: { q?: string; sort?: PublicVacanciesSort }): Promise<Paged<PublicVacancyCard>> {
  "use cache";
  cacheLife("hours"); // expiresAt elapses silently (no invalidateTags call) — "max" would serve a closed vacancy indefinitely, same reasoning as getFactoryVacancies
  cacheTag(FACTORIES_TAG);
  const q = opts?.q?.trim() ?? "";
  const where = q ? and(openPublicVacancies, sql`az_norm(${vacancies.title}) ilike ${`%${azNormalize(q)}%`}`) : openPublicVacancies;
  const order = opts?.sort === "salary" ? [desc(vacancies.salary), desc(vacancies.id)] : [desc(vacancies.publishedAt), desc(vacancies.id)];
  const [items, [{ n }]] = await Promise.all([
    db
      .select({
        id: vacancies.id,
        slug: vacancies.slug,
        title: vacancies.title,
        cityId: vacancies.cityId,
        salary: vacancies.salary,
        currency: vacancies.currency,
        employmentType: vacancies.employmentType,
        publishedAt: vacancies.publishedAt,
        expiresAt: vacancies.expiresAt,
        factoryName: factories.name,
        factorySlug: factories.slug,
        logoId: media.id,
        logoVariants: media.variants,
        logoBlur: media.blur,
        logoWidth: media.width,
        logoHeight: media.height,
      })
      .from(vacancies)
      .innerJoin(factories, eq(factories.id, vacancies.factoryId))
      .leftJoin(media, eq(media.id, factories.logoId))
      .where(where)
      .orderBy(...order)
      .limit(PUBLIC_VACANCIES_PAGE_SIZE)
      .offset(offsetOf(page, PUBLIC_VACANCIES_PAGE_SIZE)),
    db.select({ n: count() }).from(vacancies).innerJoin(factories, eq(factories.id, vacancies.factoryId)).where(where),
  ]);
  return {
    items: items.map((r) => ({
      ...r,
      logo: r.logoId ? { id: r.logoId, variants: r.logoVariants!, blur: r.logoBlur!, width: r.logoWidth!, height: r.logoHeight! } : null,
    })),
    total: n,
    pageCount: pageCountOf(n, PUBLIC_VACANCIES_PAGE_SIZE),
  };
}

export type VacancyDetail = {
  id: string;
  slug: string;
  title: string;
  cityName: Localized | null;
  salary: number | null;
  currency: string;
  employmentType: string;
  publishedAt: Date | null;
  expiresAt: Date | null;
  description: string;
  factorySlug: string;
};

/**
 * `/vakansiyalar/{slug}`: null unless the vacancy is published and its factory published (→ 404) — open or
 * expired, the page itself tells the two apart (spec §7.3: an expired one shows "Müddəti bitib" and noindex,
 * not a 404; the proxy answers a 410 once 30 days have passed, see lib/cache/vacancy-gone-proxy.ts).
 */
export async function getVacancyBySlug(slug: string): Promise<VacancyDetail | null> {
  "use cache";
  cacheLife("hours"); // expiresAt elapses silently (no invalidateTags call) — "max" would serve a closed vacancy indefinitely, same reasoning as getFactoryVacancies
  cacheTag(FACTORIES_TAG);
  const [row] = await db
    .select({
      id: vacancies.id,
      slug: vacancies.slug,
      title: vacancies.title,
      cityName: dictCities.name,
      salary: vacancies.salary,
      currency: vacancies.currency,
      employmentType: vacancies.employmentType,
      publishedAt: vacancies.publishedAt,
      expiresAt: vacancies.expiresAt,
      description: vacancies.description,
      factorySlug: factories.slug,
    })
    .from(vacancies)
    .innerJoin(factories, eq(factories.id, vacancies.factoryId))
    .leftJoin(dictCities, eq(dictCities.id, vacancies.cityId))
    .where(and(eq(vacancies.slug, slug), eq(vacancies.status, "published"), eq(factories.status, "published")));
  return row ?? null;
}

/** Open vacancies (spec §7.3: an expired one leaves the sitemap), for sitemap.ts. */
export async function getVacancySitemapRows(): Promise<{ slug: string; updatedAt: Date }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(FACTORIES_TAG);
  return db
    .select({ slug: vacancies.slug, updatedAt: vacancies.updatedAt })
    .from(vacancies)
    .innerJoin(factories, eq(factories.id, vacancies.factoryId))
    .where(openPublicVacancies);
}
