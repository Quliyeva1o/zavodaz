import "server-only";
import { desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { factories, registrationRequests, users } from "@/db/schema";

export const USER_STATUSES = ["active", "blocked"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];
export const isUserStatus = (v: string): v is UserStatus => (USER_STATUSES as readonly string[]).includes(v);

export type RegistrationRow = {
  id: string;
  createdAt: Date;
  factoryType: string;
  factoryName: string;
  applicant: string;
  email: string;
  phone: string;
  userId: string | null;
  username: string | null;
  userStatus: "active" | "blocked" | null;
  factoryId: string | null;
};

/** Informational only (R2 — admin no longer approves/rejects; the account already exists). */
export async function listRegistrations(): Promise<RegistrationRow[]> {
  const rows = await db
    .select({
      id: registrationRequests.id,
      createdAt: registrationRequests.createdAt,
      factoryType: registrationRequests.factoryType,
      factoryName: registrationRequests.factoryName,
      firstName: registrationRequests.firstName,
      lastName: registrationRequests.lastName,
      email: registrationRequests.email,
      phone: registrationRequests.phone,
      userId: registrationRequests.userId,
      username: users.username,
      userStatus: users.status,
      factoryId: factories.id,
    })
    .from(registrationRequests)
    .leftJoin(users, eq(users.id, registrationRequests.userId))
    .leftJoin(factories, eq(factories.userId, registrationRequests.userId))
    .orderBy(desc(registrationRequests.createdAt));
  return rows.map(({ firstName, lastName, ...r }) => ({ ...r, applicant: `${firstName} ${lastName}` }));
}

/** How many registrations came in today (UTC) — admin dashboard counter. */
export async function todayRegistrationCount(): Promise<number> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const rows = await db.select({ id: registrationRequests.id }).from(registrationRequests).where(gte(registrationRequests.createdAt, since));
  return rows.length;
}

/** Suspends or reactivates the account a registration created (spec §9.1 bənd 5) — fake/bad accounts, since there is no approval gate anymore. */
export async function setUserStatus(userId: string, status: UserStatus): Promise<void> {
  await db.update(users).set({ status }).where(eq(users.id, userId));
}
