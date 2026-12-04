"use server";

import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hasLocale, type Locale } from "@/i18n/config";
import { clientIpHash } from "@/lib/client-ip";
import { sendMail } from "@/lib/mail";
import { credentialsEmail, registrationAdminNotice } from "@/lib/mail-templates/auth";
import { consumeAttempt } from "@/lib/rate-limit";
import { getContactSettings } from "@/features/contact/queries";
import { createFactoryAccount, DuplicateEmailError } from "./create-account";
import { parseRegistrationForm } from "./schema";

export type RegistrationState =
  | { ok?: boolean; errors?: Record<string, string>; values?: Record<string, string>; formError?: "rateLimited" | "duplicate" | "server" }
  | undefined;

const LIMIT = 5; // submissions per IP per hour
const WINDOW_SEC = 60 * 60;

export async function applyForRegistration(_prev: RegistrationState, form: FormData): Promise<RegistrationState> {
  const parsed = parseRegistrationForm(form);
  if (!parsed.ok) return { errors: parsed.errors, values: parsed.values };
  const d = parsed.data;

  const ipHash = await clientIpHash();
  if (!(await consumeAttempt(`register:${ipHash}`, LIMIT, WINDOW_SEC))) {
    return { formError: "rateLimited", values: { ...d } };
  }

  // R2: no admin approval, but a second application with an email already on file must not create
  // a second account (and would hit the users.email unique constraint anyway) — a friendly message
  // instead, pointing at daxil-ol / şifrəni bərpa et. (A concurrent submission can still race past
  // this read; createFactoryAccount's own DuplicateEmailError below catches that case too.)
  const [existing] = await db.select({ id: users.id }).from(users).where(and(eq(users.email, d.email), eq(users.role, "factory"))).limit(1);
  if (existing) return { formError: "duplicate", values: { ...d } };

  const langRaw = String(form.get("lang") ?? "az");
  const lang: Locale = hasLocale(langRaw) ? langRaw : "az";

  let account: Awaited<ReturnType<typeof createFactoryAccount>>;
  try {
    account = await createFactoryAccount(d);
  } catch (error) {
    if (error instanceof DuplicateEmailError) return { formError: "duplicate", values: { ...d } };
    console.error("registration: account creation failed", error);
    return { formError: "server", values: { ...d } };
  }

  // The account exists; a slow or broken mail server must not make the applicant think it failed.
  after(async () => {
    const { subject, text } = credentialsEmail(lang, account.username, account.tempPassword);
    const settings = await getContactSettings();
    await sendMail({ to: [d.email], subject, text });
    if (settings.notifyEmails.length) {
      const notice = registrationAdminNotice(d);
      await sendMail({ to: settings.notifyEmails, subject: notice.subject, text: notice.text });
    }
  });

  return { ok: true, values: { email: d.email } };
}
