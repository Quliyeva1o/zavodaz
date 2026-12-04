import "server-only";
import { and, eq, lt, sql } from "drizzle-orm";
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
 * Checks the code (wizard's code step). Every call — right guess or wrong — first atomically
 * claims one of the 5 attempts with a single `UPDATE ... WHERE attempts < 5 RETURNING`: under
 * concurrent guesses (e.g. someone racing all 10 000 four-digit codes in parallel), Postgres
 * serializes the row update, so at most 5 guesses ever get compared against the real hash, however
 * many requests arrive at once. A row that fails to claim (already at the limit) is "locked"
 * without even reading the hash.
 */
export async function checkResetCode(userId: string, code: string): Promise<ResetCodeCheck> {
  const [claimed] = await db
    .update(authCodes)
    .set({ attempts: sql`${authCodes.attempts} + 1` })
    .where(and(eq(authCodes.userId, userId), eq(authCodes.purpose, "reset"), lt(authCodes.attempts, MAX_ATTEMPTS)))
    .returning({ id: authCodes.id, codeHash: authCodes.codeHash, expiresAt: authCodes.expiresAt });
  if (!claimed) return "locked";
  if (claimed.expiresAt.getTime() < Date.now()) return "expired";
  return claimed.codeHash === hashCode(code) ? "ok" : "invalid";
}

/**
 * Atomically consumes the code once the new password is about to be saved: a `DELETE ... WHERE
 * code_hash = $hash RETURNING` succeeds for at most one of several concurrent submissions with the
 * same correct code (the others find the row already gone). Does not touch `attempts` — the code
 * step already claimed one.
 */
export async function consumeResetCode(userId: string, code: string): Promise<boolean> {
  const rows = await db
    .delete(authCodes)
    .where(and(eq(authCodes.userId, userId), eq(authCodes.purpose, "reset"), eq(authCodes.codeHash, hashCode(code))))
    .returning({ id: authCodes.id });
  return rows.length > 0;
}
