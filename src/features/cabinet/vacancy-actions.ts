"use server";

// Self-service vacancy CRUD — the same ownership pattern as product-actions.ts: `factoryId` is always
// looked up from the session, never taken from the client. New vacancies are published immediately
// (docs/12 R5). Unlike products, the slug is globally unique (spec §4 `vacancies_slug_idx`), so saving
// goes through `uniqueSlug` (features/catalog/slug.ts) — the same pattern as news/factories admin actions.
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { vacancies } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { FACTORIES_TAG, factoryTag, invalidateTags } from "@/lib/cache/tags";
import { hasLocale, type Locale } from "@/i18n/config";
import { cabinetPath } from "@/i18n/routes";
import { parseDateOnly } from "@/lib/date-only";
import { uniqueSlug } from "@/features/catalog/slug";
import { parseVacancy, type VacancyRaw } from "@/features/factory/content-admin";
import { checkVacancyLimit } from "./limits";
import { getMyFactoryId } from "./queries";
import { vacancySlugTaken } from "./vacancies";

export type VacancyFormState = { ok?: boolean; error?: string; errors?: Record<string, string>; values?: VacancyRaw } | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const str = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};
const langOf = (form: FormData): Locale => {
  const lang = str(form, "lang");
  return hasLocale(lang) ? lang : "az";
};

async function myFactoryId(): Promise<string | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "factory") return null;
  return getMyFactoryId(user.id);
}

export async function saveMyVacancy(_prev: VacancyFormState, form: FormData): Promise<VacancyFormState> {
  const factoryId = await myFactoryId();
  if (!factoryId) return { error: "Zavod tapılmadı" };
  const values: VacancyRaw = {
    title: str(form, "title"),
    cityId: str(form, "cityId"),
    salary: str(form, "salary"),
    currency: str(form, "currency"),
    employmentType: str(form, "employmentType"),
    expiresAt: str(form, "expiresAt"),
    description: str(form, "description"),
  };
  const vacancyIdRaw = str(form, "vacancyId");
  const vacancyId = vacancyIdRaw === "" ? null : UUID.test(vacancyIdRaw) ? vacancyIdRaw : "invalid";
  if (vacancyId === "invalid") return { error: "Vakansiya tapılmadı", values };
  const parsed = parseVacancy(values);
  if (!parsed.ok) return { errors: parsed.errors, values };
  const lang = langOf(form);
  // Already validated by vacancyFormSchema (parseDateOnly), so this never returns null — end of day in Baku time.
  const expiresAt = parseDateOnly(parsed.data.expiresAt, true)!;

  if (vacancyId === null) {
    const limit = await checkVacancyLimit(factoryId);
    // The list page re-checks the same limit and shows the modal — this only catches the race where the
    // limit changed between opening the form and submitting it (docs/12 R6: the number is read live, never hardcoded).
    if (!limit.ok) redirect(`${cabinetPath("vacancies", lang)}?form=yeni`);
    const slug = await uniqueSlug(parsed.data.slug, (s) => vacancySlugTaken(s, null));
    const [created] = await db
      .insert(vacancies)
      .values({
        factoryId,
        slug,
        title: parsed.data.title,
        cityId: parsed.data.cityId,
        salary: parsed.data.salary,
        currency: parsed.data.currency,
        employmentType: parsed.data.employmentType,
        expiresAt,
        description: parsed.data.description,
        status: "published",
        publishedAt: new Date(),
      })
      .returning({ id: vacancies.id });
    await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);
    redirect(`${cabinetPath("vacancies", lang)}?form=redakte&id=${created.id}&saved=1`);
  }

  const [existing] = await db.select({ slug: vacancies.slug }).from(vacancies).where(and(eq(vacancies.id, vacancyId), eq(vacancies.factoryId, factoryId)));
  if (!existing) return { error: "Vakansiya tapılmadı", values };
  const slug = parsed.data.slug === existing.slug ? existing.slug : await uniqueSlug(parsed.data.slug, (s) => vacancySlugTaken(s, vacancyId));
  const updated = await db
    .update(vacancies)
    .set({
      slug,
      title: parsed.data.title,
      cityId: parsed.data.cityId,
      salary: parsed.data.salary,
      currency: parsed.data.currency,
      employmentType: parsed.data.employmentType,
      expiresAt,
      description: parsed.data.description,
    })
    .where(and(eq(vacancies.id, vacancyId), eq(vacancies.factoryId, factoryId)))
    .returning({ id: vacancies.id });
  if (updated.length === 0) return { error: "Vakansiya tapılmadı", values };
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);
  return { ok: true, values };
}

export async function deleteMyVacancy(form: FormData): Promise<void> {
  const factoryId = await myFactoryId();
  const vacancyId = str(form, "vacancyId");
  const lang = langOf(form);
  if (!factoryId || !UUID.test(vacancyId)) return;
  const deleted = await db.delete(vacancies).where(and(eq(vacancies.id, vacancyId), eq(vacancies.factoryId, factoryId))).returning({ id: vacancies.id });
  if (deleted.length === 0) return;
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);
  redirect(`${cabinetPath("vacancies", lang)}?deleted=1`);
}
