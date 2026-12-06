import "server-only";
import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { vacancies } from "@/db/schema";

export type MyVacancy = {
  id: string;
  title: string;
  salary: number | null;
  currency: string;
  publishedAt: Date | null;
};

export async function listMyVacancies(factoryId: string): Promise<MyVacancy[]> {
  return db
    .select({ id: vacancies.id, title: vacancies.title, salary: vacancies.salary, currency: vacancies.currency, publishedAt: vacancies.publishedAt })
    .from(vacancies)
    .where(eq(vacancies.factoryId, factoryId))
    .orderBy(desc(vacancies.publishedAt), desc(vacancies.id));
}

export async function getVacancyForEdit(factoryId: string, vacancyId: string) {
  const [row] = await db
    .select({
      id: vacancies.id,
      title: vacancies.title,
      cityId: vacancies.cityId,
      salary: vacancies.salary,
      currency: vacancies.currency,
      employmentType: vacancies.employmentType,
      expiresAt: vacancies.expiresAt,
      description: vacancies.description,
    })
    .from(vacancies)
    .where(and(eq(vacancies.id, vacancyId), eq(vacancies.factoryId, factoryId)));
  return row ?? null;
}

export async function vacancySlugTaken(slug: string, exceptId: string | null): Promise<boolean> {
  const [row] = await db
    .select({ id: vacancies.id })
    .from(vacancies)
    .where(exceptId ? and(eq(vacancies.slug, slug), ne(vacancies.id, exceptId)) : eq(vacancies.slug, slug))
    .limit(1);
  return !!row;
}
