"use server";

import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { hasLocale, type Locale } from "@/i18n/config";
import { cabinetPath } from "@/i18n/routes";
import { deleteProductInquiries } from "./product-inquiries";
import { getMyFactoryId } from "./queries";

/** "Seçilənləri sil" (the inquiries table's bulk-select-delete row, Figma 1249:53903). */
export async function deleteMyProductInquiries(form: FormData): Promise<void> {
  const user = await getSessionUser();
  const langRaw = String(form.get("lang") ?? "az");
  const lang: Locale = hasLocale(langRaw) ? langRaw : "az";
  if (!user || user.role !== "factory") return;
  const factoryId = await getMyFactoryId(user.id);
  if (!factoryId) return;
  const ids = form.getAll("id").map(String);
  await deleteProductInquiries(factoryId, ids);
  redirect(`${cabinetPath("products", lang)}?tab=inquiries`);
}
