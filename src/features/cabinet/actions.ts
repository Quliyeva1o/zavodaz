"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { factories, users } from "@/db/schema";
import { hasLocale, type Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { createSession, deleteUserSessions, getSessionUser } from "@/lib/auth";
import { hashPassword } from "@/lib/auth/password";
import { FACTORIES_TAG, factoryTag, invalidateTags } from "@/lib/cache/tags";
import { getMyFactoryId, isCustomSlugTaken, missingProfileDictRefs } from "./queries";
import { parseProfile, profileRawFromForm, type ProfileRaw } from "./profile-schema";
import { parseCustomSlug } from "./custom-slug";
import { NOTIFICATION_KEYS, saveNotificationPrefs, type NotificationPrefs } from "./notifications";

export type ProfileState = { ok?: boolean; error?: string; errors?: Record<string, string>; values?: ProfileRaw; customSlug?: string } | undefined;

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

  // Fərdi URL (R5): only the Tənzimləmələr form sends this field — the anket page has no such input.
  let customSlug: string | null | undefined;
  if (form.has("customSlug")) {
    const parsedSlug = parseCustomSlug(String(form.get("customSlug") ?? ""));
    if (!parsedSlug.ok) return { errors: { customSlug: parsedSlug.error }, values: raw, customSlug: String(form.get("customSlug") ?? "") };
    if (parsedSlug.slug && (await isCustomSlugTaken(parsedSlug.slug, factoryId))) {
      return { errors: { customSlug: "Bu ünvan artıq istifadə olunur" }, values: raw, customSlug: String(form.get("customSlug") ?? "") };
    }
    customSlug = parsedSlug.slug;
  }

  const { productionModelIds, ...rest } = parsed.data;
  await db
    .update(factories)
    .set({ ...rest, productionModelIds, profileSetupDone: true, ...(customSlug !== undefined ? { customSlug } : {}) })
    .where(eq(factories.id, factoryId));
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);

  if (String(form.get("onSuccess") ?? "") === "cabinet") redirect(href("cabinet", lang));
  return { ok: true, values: raw, customSlug: customSlug ?? undefined };
}

// ---------- Tənzimləmələr / "Şifrəni dəyiş" (current password known — /sifre-berpa is the forgot-password flow) ----------

export type PasswordState = { ok?: boolean; error?: "current" | "tooShort" | "mismatch" } | undefined;

const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72; // bcrypt silently ignores anything past this

export async function changePassword(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const user = await getSessionUser();
  if (!user || user.role !== "factory") redirect(href("login", "az"));

  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const repeat = String(form.get("repeat") ?? "");
  if (next.length < PASSWORD_MIN || next.length > PASSWORD_MAX) return { error: "tooShort" };
  if (next !== repeat) return { error: "mismatch" };

  const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!row || !(await bcrypt.compare(current, row.passwordHash))) return { error: "current" };

  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, user.id));
  await deleteUserSessions(user.id); // every other open session is signed out
  await createSession(user.id); // the current one is kept alive (same naxış as reset-actions.ts)
  return { ok: true };
}

// ---------- Tənzimləmələr / "Xəbər bülleteni" ----------

export type NewsletterState = { ok?: boolean } | undefined;

export async function saveNewsletterPrefs(_prev: NewsletterState, form: FormData): Promise<NewsletterState> {
  const user = await getSessionUser();
  if (!user || user.role !== "factory") redirect(href("login", "az"));
  const keys = Object.fromEntries(NOTIFICATION_KEYS.map((k) => [k, form.get(k) === "on"])) as NotificationPrefs;
  await saveNotificationPrefs(user.id, keys);
  return { ok: true };
}
