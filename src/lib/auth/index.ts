import "server-only";
import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { getSessionUser, type SessionUser } from "./session";

/** Every admin page and admin server action calls this first. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") redirect("/admin/login");
  return user;
}

/**
 * Every `/kabinet` page calls this first (step 6+). A factory account that still has a temporary
 * password (`mustChangePassword`) is sent to `/sifre-berpa` instead of into the cabinet — spec §9.1
 * bənd 3: the forced change comes before anything else, including the profile questionnaire (step 7).
 */
export async function requireFactory(lang: Locale): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "factory") redirect(href("login", lang));
  if (user.mustChangePassword) redirect(href("reset", lang));
  return user;
}

export { createSession, deleteSession, deleteUserSessions, getSessionUser, type SessionUser } from "./session";
