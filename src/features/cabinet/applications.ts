import "server-only";
import { and, asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { applications, vacancies } from "@/db/schema";
import type { Paged } from "@/features/factory/types";

export const APPLICATIONS_PAGE_SIZE = 10;

export type ApplicationRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  cvMediaId: string;
  createdAt: Date;
  vacancyId: string;
  vacancyTitle: string;
};

/** Dropdown options (spec §9.3 dizayner əlavəsi): every vacancy of the factory, with its own, non-deleted application count. */
export async function getVacancyOptions(factoryId: string): Promise<{ id: string; title: string; count: number }[]> {
  const rows = await db
    .select({ id: vacancies.id, title: vacancies.title, count: count(applications.id) })
    .from(vacancies)
    .leftJoin(applications, and(eq(applications.vacancyId, vacancies.id), isNull(applications.deletedAt)))
    .where(eq(vacancies.factoryId, factoryId))
    .groupBy(vacancies.id, vacancies.title)
    .orderBy(asc(vacancies.title));
  return rows;
}

/** All applications to the factory's vacancies (`vacancyId: null`) or to one of them; ownership is enforced by the join. */
export async function getVacancyApplications(factoryId: string, vacancyId: string | null, page: number): Promise<Paged<ApplicationRow>> {
  const where = and(eq(vacancies.factoryId, factoryId), isNull(applications.deletedAt), vacancyId ? eq(applications.vacancyId, vacancyId) : undefined);
  const offset = Math.max(0, page - 1) * APPLICATIONS_PAGE_SIZE;
  const [[{ n }], rows] = await Promise.all([
    db
      .select({ n: count() })
      .from(applications)
      .innerJoin(vacancies, eq(vacancies.id, applications.vacancyId))
      .where(where),
    db
      .select({
        id: applications.id,
        firstName: applications.firstName,
        lastName: applications.lastName,
        email: applications.email,
        phone: applications.phone,
        cvMediaId: applications.cvMediaId,
        createdAt: applications.createdAt,
        vacancyId: applications.vacancyId,
        vacancyTitle: vacancies.title,
      })
      .from(applications)
      .innerJoin(vacancies, eq(vacancies.id, applications.vacancyId))
      .where(where)
      .orderBy(desc(applications.createdAt), desc(applications.id))
      .limit(APPLICATIONS_PAGE_SIZE)
      .offset(offset),
  ]);
  return { items: rows, total: n, pageCount: Math.max(1, Math.ceil(n / APPLICATIONS_PAGE_SIZE)) };
}

/** Soft-deletes ("seçib sil") only the given factory's own applications; ids outside it are silently ignored. */
export async function deleteApplications(factoryId: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const owned = db.select({ id: vacancies.id }).from(vacancies).where(eq(vacancies.factoryId, factoryId));
  await db
    .update(applications)
    .set({ deletedAt: new Date() })
    .where(and(inArray(applications.id, ids), inArray(applications.vacancyId, owned)));
}

/** Resolves the file for a CV download: null unless `factoryId` owns the vacancy this application is for. */
export async function getOwnedApplicationCv(factoryId: string, applicationId: string): Promise<{ cvMediaId: string } | null> {
  const [row] = await db
    .select({ cvMediaId: applications.cvMediaId })
    .from(applications)
    .innerJoin(vacancies, eq(vacancies.id, applications.vacancyId))
    .where(and(eq(applications.id, applicationId), eq(vacancies.factoryId, factoryId), isNull(applications.deletedAt)));
  return row ?? null;
}
