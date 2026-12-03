import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { authCodes } from "@/db/schema";
import { generateResetCode, hashCode } from "./codes";

const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

/** Replaces any earlier code for this user — only one is ever valid. Returns the raw code to email. */
export async function createResetCode(userId: string): Promise<string> {
  await db.delete(authCodes).where(and(eq(authCodes.userId, userId), eq(authCodes.purpose, "reset")));
  const code = generateResetCode();
  await db.insert(authCodes).values({ userId, purpose: "reset", codeHash: hashCode(code), expiresAt: new Date(Date.now() + TTL_MS) });
  return code;
}

export type ResetCodeCheck = "ok" | "invalid" | "expired" | "locked";

/**
 * Checks the code without consuming it (the wizard re-enters this at both the code step and the
 * final new-password step — see auth/actions.ts, task 4). A wrong guess counts as an attempt; the
 * 5th exhausts the code (caller must ask for a new one).
 */
export async function checkResetCode(userId: string, code: string): Promise<ResetCodeCheck> {
  const [row] = await db.select().from(authCodes).where(and(eq(authCodes.userId, userId), eq(authCodes.purpose, "reset"))).limit(1);
  if (!row) return "invalid";
  if (row.attempts >= MAX_ATTEMPTS) return "locked";
  if (row.expiresAt.getTime() < Date.now()) return "expired";
  if (row.codeHash !== hashCode(code)) {
    await db.update(authCodes).set({ attempts: row.attempts + 1 }).where(eq(authCodes.id, row.id));
    return row.attempts + 1 >= MAX_ATTEMPTS ? "locked" : "invalid";
  }
  return "ok";
}

/** Called once the new password is saved — the code must not be reusable. */
export async function consumeResetCode(userId: string): Promise<void> {
  await db.delete(authCodes).where(and(eq(authCodes.userId, userId), eq(authCodes.purpose, "reset")));
}
