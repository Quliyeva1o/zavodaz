"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hasLocale, type Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { createSession, getSessionUser } from "@/lib/auth";
import { hashPassword } from "@/lib/auth/password";
import { checkResetCode, consumeResetCode, createResetCode, type ResetCodeCheck } from "@/lib/auth/reset-code";
import { sendMail } from "@/lib/mail";
import { resetCodeEmail } from "@/lib/mail-templates/auth";

const langOf = (form: FormData): Locale => {
  const raw = String(form.get("lang") ?? "az");
  return hasLocale(raw) ? raw : "az";
};

async function factoryByEmail(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), eq(users.role, "factory")))
    .limit(1);
  return user;
}

export type RequestCodeState = { ok?: true; email?: string; error?: "emailInvalid" } | undefined;

/** Always answers "ok" whether or not the e-mail is on file — an unknown address must not be told so. */
export async function requestResetCode(_prev: RequestCodeState, form: FormData): Promise<RequestCodeState> {
  const lang = langOf(form);
  const parsed = z.email().safeParse(String(form.get("email") ?? "").trim());
  if (!parsed.success) return { error: "emailInvalid" };
  const email = parsed.data;
  const user = await factoryByEmail(email);
  if (user) {
    const code = await createResetCode(user.id);
    after(() => {
      const { subject, text } = resetCodeEmail(lang, code);
      return sendMail({ to: [email], subject, text });
    });
  }
  return { ok: true, email };
}

/** The code-check result minus "ok" — that branch never becomes an `error` value. */
type ResetErrorCode = Exclude<ResetCodeCheck, "ok">;

export type VerifyCodeState = { ok?: true; code?: string; error?: ResetErrorCode } | undefined;

export async function verifyResetCode(_prev: VerifyCodeState, form: FormData): Promise<VerifyCodeState> {
  const email = String(form.get("email") ?? "").trim();
  const code = String(form.get("code") ?? "").trim();
  const user = await factoryByEmail(email);
  if (!user) return { error: "invalid" };
  const result = await checkResetCode(user.id, code);
  return result === "ok" ? { ok: true, code } : { error: result };
}

export type SetPasswordState = { error?: ResetErrorCode | "tooShort" } | undefined;

const PASSWORD_MIN = 8;

/** Re-checks the code (it was only peeked at in verifyResetCode, not consumed) before writing the new password. */
export async function setNewPassword(_prev: SetPasswordState, form: FormData): Promise<SetPasswordState> {
  const lang = langOf(form);
  const email = String(form.get("email") ?? "").trim();
  const code = String(form.get("code") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (password.length < PASSWORD_MIN) return { error: "tooShort" };

  const user = await factoryByEmail(email);
  if (!user) return { error: "invalid" };
  const result = await checkResetCode(user.id, code);
  if (result !== "ok") return { error: result };

  await db.update(users).set({ passwordHash: await hashPassword(password), mustChangePassword: false }).where(eq(users.id, user.id));
  await consumeResetCode(user.id);
  await createSession(user.id);
  redirect(href("cabinet", lang));
}

export type ForcedPasswordState = { error?: "tooShort" } | undefined;

/** The forced first-login change (spec §9.1 bənd 3) — no code, the caller is already signed in with `mustChangePassword`. */
export async function setForcedNewPassword(_prev: ForcedPasswordState, form: FormData): Promise<ForcedPasswordState> {
  const lang = langOf(form);
  const password = String(form.get("password") ?? "");
  if (password.length < PASSWORD_MIN) return { error: "tooShort" };

  const user = await getSessionUser();
  if (!user) redirect(href("login", lang));
  await db.update(users).set({ passwordHash: await hashPassword(password), mustChangePassword: false }).where(eq(users.id, user.id));
  redirect(href("cabinet", lang));
}
