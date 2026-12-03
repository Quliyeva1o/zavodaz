import { createHash, randomInt } from "node:crypto";

/** 4 digits (spec §9.1 bənd 4); a leading zero is kept ("0493", not "493"). */
export function generateResetCode(): string {
  return String(randomInt(10_000)).padStart(4, "0");
}

/** Same hashing as sessions.id (src/lib/auth/session.ts) — the raw code is never stored. */
export const hashCode = (code: string) => createHash("sha256").update(code).digest("hex");
