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

/**
 * Creates the user + draft factory + a registration_requests row for one application (R2: no
 * admin approval gate — the account exists the moment this returns). Kept separate from the
 * Server Action (registration/actions.ts) so a future SİMA callback can call it directly with the
 * data SİMA verifies, skipping the public form entirely. The caller checks for a duplicate email
 * first (actions.ts) — this always creates a new account.
 */
export async function createFactoryAccount(input: RegistrationInput): Promise<CreatedAccount> {
  const username = await generateUsername(input.factoryName);
  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);
  const slugBase = slugify(input.factoryName).slice(0, 120).replace(/-+$/, "") || "zavod";
  const slug = await uniqueSlug(slugBase, (s) => factorySlugTaken(s, null));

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
}
