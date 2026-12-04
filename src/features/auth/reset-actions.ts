"use server";

import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hasLocale, type Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { createSession, deleteUserSessions, getSessionUser } from "@/lib/auth";
import { clientIpHash } from "@/lib/client-ip";
import { hashPassword } from "@/lib/auth/password";
import { checkResetCode, consumeResetCode, createResetCode, type ResetCodeCheck } from "@/lib/auth/reset-code";
import { sendMail } from "@/lib/mail";
import { resetCodeEmail } from "@/lib/mail-templates/auth";
import { consumeAttempt } from "@/lib/rate-limit";

const langOf = (form: FormData): Locale => {
  const raw = String(form.get("lang") ?? "az");
  return hasLocale(raw) ? raw : "az";
};

const emailOf = (form: FormData) => String(form.get("email") ?? "").trim().toLowerCase();

/** Only an active factory account can reset its password this way (a blocked one must contact support). */
async function factoryByEmail(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), eq(users.role, "factory"), eq(users.status, "active")))
    .limit(1);
  return user;
}

const REQUEST_IP_LIMIT = 5;
const REQUEST_EMAIL_LIMIT = 3;
const REQUEST_WINDOW_SEC = 60 * 60;
const VERIFY_LIMIT = 20;
const VERIFY_WINDOW_SEC = 15 * 60;

export type RequestCodeState = { ok?: true; email?: string; error?: "emailInvalid" } | undefined;

/**
 * Always answers "ok" whether or not the e-mail is on file — an unknown address must not be told
 * so, including by timing: the DB write + email send for a *real* account happen only after the
 * response (`after()`), so a hit and a miss cost the same wall-clock time here.
 */
export async function requestResetCode(_prev: RequestCodeState, form: FormData): Promise<RequestCodeState> {
  const lang = langOf(form);
  const parsed = z.email().safeParse(emailOf(form));
  if (!parsed.success) return { error: "emailInvalid" };
  const email = parsed.data;

  const ipHash = await clientIpHash();
  const ipOk = await consumeAttempt(`reset-request:ip:${ipHash}`, REQUEST_IP_LIMIT, REQUEST_WINDOW_SEC);
  const emailHash = createHash("sha256").update(email).digest("hex");
  const emailOk = await consumeAttempt(`reset-request:email:${emailHash}`, REQUEST_EMAIL_LIMIT, REQUEST_WINDOW_SEC);
  if (ipOk && emailOk) {
    after(async () => {
      const user = await factoryByEmail(email);
      if (!user) return;
      const code = await createResetCode(user.id);
      const { subject, text } = resetCodeEmail(lang, code);
      await sendMail({ to: [email], subject, text });
    });
  }
  // Rate-limited or not, on file or not: the same answer either way (enumeration/abuse protection).
  return { ok: true, email };
}

/** The code-check result minus "ok" — that branch never becomes an `error` value. */
type ResetErrorCode = Exclude<ResetCodeCheck, "ok">;

export type VerifyCodeState = { ok?: true; code?: string; error?: ResetErrorCode } | undefined;

export async function verifyResetCode(_prev: VerifyCodeState, form: FormData): Promise<VerifyCodeState> {
  const ipHash = await clientIpHash();
  if (!(await consumeAttempt(`reset-verify:${ipHash}`, VERIFY_LIMIT, VERIFY_WINDOW_SEC))) return { error: "locked" };

  const email = emailOf(form);
  const code = String(form.get("code") ?? "").trim();
  const user = await factoryByEmail(email);
  if (!user) return { error: "invalid" };
  const result = await checkResetCode(user.id, code);
  return result === "ok" ? { ok: true, code } : { error: result };
}

export type SetPasswordState = { error?: ResetErrorCode | "tooShort" } | undefined;

const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72; // bcrypt silently ignores anything past this

export async function setNewPassword(_prev: SetPasswordState, form: FormData): Promise<SetPasswordState> {
  const lang = langOf(form);
  const ipHash = await clientIpHash();
  if (!(await consumeAttempt(`reset-verify:${ipHash}`, VERIFY_LIMIT, VERIFY_WINDOW_SEC))) return { error: "locked" };

  const email = emailOf(form);
  const code = String(form.get("code") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) return { error: "tooShort" };

  const user = await factoryByEmail(email);
  if (!user) return { error: "invalid" };
  // Atomic delete-if-matches: of several concurrent submissions with the same right code, only one
  // ever finds the row still there (src/lib/auth/reset-code.ts).
  if (!(await consumeResetCode(user.id, code))) return { error: "invalid" };

  await db.update(users).set({ passwordHash: await hashPassword(password), mustChangePassword: false }).where(eq(users.id, user.id));
  await deleteUserSessions(user.id); // a session open elsewhere (e.g. a stolen cookie) is signed out
  await createSession(user.id);
  redirect(href("cabinet", lang));
}

export type ForcedPasswordState = { error?: "tooShort" } | undefined;

/** The forced first-login change (spec §9.1 bənd 3) — no code, the caller is already signed in with a temporary password. */
export async function setForcedNewPassword(_prev: ForcedPasswordState, form: FormData): Promise<ForcedPasswordState> {
  const lang = langOf(form);
  const password = String(form.get("password") ?? "");
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) return { error: "tooShort" };

  const user = await getSessionUser();
  // Anyone signed in without a pending forced change (including an admin) has no business here.
  if (!user || user.role !== "factory" || !user.mustChangePassword) redirect(href("login", lang));

  await db.update(users).set({ passwordHash: await hashPassword(password), mustChangePassword: false }).where(eq(users.id, user.id));
  await deleteUserSessions(user.id);
  await createSession(user.id);
  redirect(href("cabinet", lang));
}
