"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { factories } from "@/db/schema";
import { hasLocale, type Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { getSessionUser } from "@/lib/auth";
import { FACTORIES_TAG, factoryTag, invalidateTags } from "@/lib/cache/tags";
import { getMyFactoryId, missingProfileDictRefs } from "./queries";
import { parseProfile, profileRawFromForm, type ProfileRaw } from "./profile-schema";

export type ProfileState = { ok?: boolean; error?: string; errors?: Record<string, string>; values?: ProfileRaw } | undefined;

const langOf = (form: FormData): Locale => {
  const raw = String(form.get("lang") ?? "az");
  return hasLocale(raw) ? raw : "az";
};

/**
 * Shared by the post-registration anket (`/qeydiyyat/profil`) and the Tənzimləmələr "Şəxsi kabineti
 * tənzimlə" tab. A hidden `onSuccess=cabinet` field (set only by the anket) redirects to `/kabinet`
 * after the first save; the settings tab omits it and just stays on the page.
 */
export async function saveProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const lang = langOf(form);
  const user = await getSessionUser();
  if (!user || user.role !== "factory") redirect(href("login", lang));

  const raw = profileRawFromForm(form);
  const parsed = parseProfile(raw);
  if (!parsed.ok) return { errors: parsed.errors, values: raw };

  const missing = await missingProfileDictRefs(parsed.data);
  if (Object.keys(missing).length > 0) return { errors: missing, values: raw };

  const factoryId = await getMyFactoryId(user.id);
  if (!factoryId) return { error: "Zavod tapılmadı", values: raw };

  const { productionModelIds, ...rest } = parsed.data;
  await db.update(factories).set({ ...rest, productionModelIds, profileSetupDone: true }).where(eq(factories.id, factoryId));
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);

  if (String(form.get("onSuccess") ?? "") === "cabinet") redirect(href("cabinet", lang));
  return { ok: true, values: raw };
}
