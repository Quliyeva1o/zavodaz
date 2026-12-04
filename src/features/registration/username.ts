import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { slugify, uniqueSlug } from "@/features/catalog/slug";

/** Auto-generated from the factory name (R4 — the applicant does not choose it): `agro-trade-supply`, else `-2`, `-3` … */
export async function generateUsername(factoryName: string): Promise<string> {
  const base = slugify(factoryName).slice(0, 30).replace(/-+$/, "") || "zavod";
  return uniqueSlug(base, async (candidate) => {
    const [row] = await db.select({ id: users.id }).from(users).where(eq(users.username, candidate)).limit(1);
    return !!row;
  });
}
