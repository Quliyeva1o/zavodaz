import "server-only";
import { db } from "@/db";
import { factories, registrationRequests, users } from "@/db/schema";
import type { FactoryType } from "@/features/catalog/types";
import { factorySlugTaken } from "@/features/factories/admin-db";
import { slugify, uniqueSlug } from "@/features/catalog/slug";
import { generateTempPassword, hashPassword } from "@/lib/auth/password";
import { generateUsername } from "./username";

export type RegistrationInput = { factoryType: FactoryType; factoryName: string; firstName: string; lastName: string; email: string; phone: string };
export type CreatedAccount = { username: string; tempPassword: string };

/** `users.email` was taken by a concurrent submission (actions.ts already checked before calling — this is only the race). */
export class DuplicateEmailError extends Error {}

const isUniqueViolation = (e: unknown, constraint: string) =>
  typeof e === "object" && e !== null && (e as { code?: string }).code === "23505" && (e as { constraint_name?: string }).constraint_name === constraint;

const MAX_RETRIES = 3;

/**
 * Creates the user + draft factory + a registration_requests row for one application (R2: no
 * admin approval gate — the account exists the moment this returns). Kept separate from the
 * Server Action (registration/actions.ts) so a future SİMA callback can call it directly with the
 * data SİMA verifies, skipping the public form entirely. The caller checks for a duplicate email
 * first (actions.ts) — this always creates a new account.
 *
 * `username`/`slug` are regenerated and retried a couple of times if a concurrent request takes the
 * same one first (two "Agro Trade" applications arriving together); a genuinely taken `email`
 * throws `DuplicateEmailError` instead of retrying, since trying again can never fix that.
 */
export async function createFactoryAccount(input: RegistrationInput): Promise<CreatedAccount> {
  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);
  const slugBase = slugify(input.factoryName).slice(0, 120).replace(/-+$/, "") || "zavod";

  for (let attempt = 1; ; attempt++) {
    const username = await generateUsername(input.factoryName);
    const slug = await uniqueSlug(slugBase, (s) => factorySlugTaken(s, null));
    try {
      await db.transaction(async (tx) => {
        const [user] = await tx
          .insert(users)
          .values({ role: "factory", username, email: input.email, name: `${input.firstName} ${input.lastName}`, passwordHash, mustChangePassword: true })
          .returning({ id: users.id });
        await tx.insert(factories).values({ userId: user.id, type: input.factoryType, slug, name: input.factoryName, status: "draft" });
        await tx.insert(registrationRequests).values({
          factoryType: input.factoryType,
          factoryName: input.factoryName,
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          email: input.email,
          status: "approved",
          userId: user.id,
        });
      });
      return { username, tempPassword };
    } catch (error) {
      if (isUniqueViolation(error, "users_email_unique")) throw new DuplicateEmailError();
      const retryable = isUniqueViolation(error, "users_username_unique") || isUniqueViolation(error, "factories_slug_unique");
      if (retryable && attempt < MAX_RETRIES) continue;
      throw error;
    }
  }
}
