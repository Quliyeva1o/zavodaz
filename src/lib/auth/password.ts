import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";

// 0/O and 1/I/l excluded — a human re-typing a temporary password from an email should not have to guess.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz";
const LENGTH = 10;

/** A random temporary password (spec §9.1 bənd 2), sent once by email — never logged, never stored raw. */
export function generateTempPassword(): string {
  return Array.from({ length: LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

/** Same cost factor as the admin login (src/app/admin/actions.ts). */
export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
