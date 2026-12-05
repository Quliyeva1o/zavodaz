"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { factories, users } from "@/db/schema";
import { hasLocale, type Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { createSession, deleteUserSessions, requireFactory } from "@/lib/auth";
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

const isUniqueViolation = (e: unknown) => typeof e === "object" && e !== null && (e as { code?: string }).code === "23505";

/**
 * Shared by the post-registration anket (`/qeydiyyat/profil`) and the Tənzimləmələr "Şəxsi kabineti
 * tənzimlə" tab. A hidden `onSuccess=cabinet` field (set only by the anket) redirects to `/kabinet`
 * after the first save; the settings tab omits it and just stays on the page.
 */
export async function saveProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const lang = langOf(form);
  const user = await requireFactory(lang);

  const raw = profileRawFromForm(form);
  // Echoed back on every error path below, so an in-flight fərdi URL edit is never silently discarded
  // just because another field in the same submit failed validation.
  const submittedCustomSlug = form.has("customSlug") ? String(form.get("customSlug") ?? "") : undefined;

  const parsed = parseProfile(raw);
  if (!parsed.ok) return { errors: parsed.errors, values: raw, customSlug: submittedCustomSlug };

  const factoryId = await getMyFactoryId(user.id);
  if (!factoryId) return { error: "Zavod tapılmadı", values: raw, customSlug: submittedCustomSlug };

  const [missing, parsedSlug] = await Promise.all([
    missingProfileDictRefs(parsed.data),
    submittedCustomSlug !== undefined ? resolveCustomSlug(submittedCustomSlug, factoryId) : Promise.resolve(undefined),
  ]);
  if (Object.keys(missing).length > 0) return { errors: missing, values: raw, customSlug: submittedCustomSlug };
  if (parsedSlug && !parsedSlug.ok) return { errors: { customSlug: parsedSlug.error }, values: raw, customSlug: submittedCustomSlug };

  const customSlug = parsedSlug?.ok ? parsedSlug.slug : undefined;
  try {
    await db
      .update(factories)
      .set({ ...parsed.data, profileSetupDone: true, ...(customSlug !== undefined ? { customSlug } : {}) })
      .where(eq(factories.id, factoryId));
  } catch (e) {
    // The uniqueness check above is racy (two concurrent saves of case-variant slugs can both pass it); the
    // case-insensitive unique index (db/schema.ts) is the real guard — this just turns its violation into a normal field error.
    if (isUniqueViolation(e)) return { errors: { customSlug: "Bu ünvan artıq istifadə olunur" }, values: raw, customSlug: submittedCustomSlug };
    throw e;
  }
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);

  if (String(form.get("onSuccess") ?? "") === "cabinet") redirect(href("cabinet", lang));
  return { ok: true, values: raw, customSlug: customSlug ?? undefined };
}

/** Fərdi URL (R5): format + reserved-word check, then DB uniqueness (excluding the factory's own row). */
async function resolveCustomSlug(raw: string, factoryId: string): Promise<{ ok: true; slug: string | null } | { ok: false; error: string }> {
  const parsed = parseCustomSlug(raw);
  if (!parsed.ok) return parsed;
  if (parsed.slug && (await isCustomSlugTaken(parsed.slug, factoryId))) {
    return { ok: false, error: "Bu ünvan artıq istifadə olunur" };
  }
  return parsed;
}

// ---------- Tənzimləmələr / "Şifrəni dəyiş" (current password known — /sifre-berpa is the forgot-password flow) ----------

export type PasswordState = { ok?: boolean; error?: "current" | "tooShort" | "mismatch" } | undefined;

const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72; // bcrypt silently ignores anything past this

export async function changePassword(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const user = await requireFactory(langOf(form));

  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const repeat = String(form.get("repeat") ?? "");

  const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id));
  if (!row || !(await bcrypt.compare(current, row.passwordHash))) return { error: "current" };
  if (next.length < PASSWORD_MIN || next.length > PASSWORD_MAX) return { error: "tooShort" };
  if (next !== repeat) return { error: "mismatch" };

  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, user.id));
  await deleteUserSessions(user.id); // every other open session is signed out
  await createSession(user.id); // the current one is kept alive (same naxış as reset-actions.ts)
  return { ok: true };
}

// ---------- Tənzimləmələr / "Xəbər bülleteni" ----------

export type NewsletterState = { ok?: boolean } | undefined;

export async function saveNewsletterPrefs(_prev: NewsletterState, form: FormData): Promise<NewsletterState> {
  const user = await requireFactory(langOf(form));
  const keys = Object.fromEntries(NOTIFICATION_KEYS.map((k) => [k, form.get(k) === "on"])) as NotificationPrefs;
  await saveNotificationPrefs(user.id, keys);
  return { ok: true };
}
