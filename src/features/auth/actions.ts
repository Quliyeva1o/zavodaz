"use server";

import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hasLocale, type Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { createSession, deleteSession } from "@/lib/auth";
import { clientIpHash } from "@/lib/client-ip";
import { clearAttempts, consumeAttempt } from "@/lib/rate-limit";

const loginSchema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) });
const WINDOW_SEC = 15 * 60;
const MAX_FAILURES = 5;

// Compared against when the username is unknown, so both paths take the same time (admin login naxışı).
const dummyHashPromise = bcrypt.hash("not-a-real-password", 12);

export type LoginState = { error?: "invalid" | "blocked" | "rateLimited" } | undefined;

export async function factoryLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const langRaw = String(formData.get("lang") ?? "az");
  const lang: Locale = hasLocale(langRaw) ? langRaw : "az";

  const key = `factory-login:${await clientIpHash()}`;
  if (!(await consumeAttempt(key, MAX_FAILURES, WINDOW_SEC))) {
    return { error: "rateLimited" };
  }

  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  const [user] = parsed.success
    ? await db
        .select()
        .from(users)
        .where(and(eq(users.username, parsed.data.username), eq(users.role, "factory")))
        .limit(1)
    : [];
  const ok = await bcrypt.compare(parsed.success ? parsed.data.password : "", user?.passwordHash ?? (await dummyHashPromise));
  if (!user || !ok) return { error: "invalid" };
  if (user.status === "blocked") return { error: "blocked" };

  await clearAttempts(key);
  await createSession(user.id);
  redirect(user.mustChangePassword ? href("reset", lang) : href("cabinet", lang));
}

export async function factoryLogout(formData: FormData) {
  const langRaw = String(formData.get("lang") ?? "az");
  const lang: Locale = hasLocale(langRaw) ? langRaw : "az";
  await deleteSession();
  redirect(href("login", lang));
}
