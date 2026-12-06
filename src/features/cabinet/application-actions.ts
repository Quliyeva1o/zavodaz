"use server";

import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { hasLocale, type Locale } from "@/i18n/config";
import { vacancyApplicationsHref } from "@/i18n/routes";
import { deleteApplications } from "./applications";
import { getMyFactoryId } from "./queries";

/** "Seçilənləri sil" (vacancy applications table, Figma "Vakansiyalar/Müraciətləri silmək üçün seç" 604:19644). */
export async function deleteMyApplications(form: FormData): Promise<void> {
  const user = await getSessionUser();
  const langRaw = String(form.get("lang") ?? "az");
  const lang: Locale = hasLocale(langRaw) ? langRaw : "az";
  const vacancyIdRaw = String(form.get("vacancyId") ?? "");
  if (!user || user.role !== "factory") return;
  const factoryId = await getMyFactoryId(user.id);
  if (!factoryId) return;
  const ids = form.getAll("id").map(String);
  await deleteApplications(factoryId, ids);
  redirect(vacancyApplicationsHref(lang, vacancyIdRaw || undefined));
}
