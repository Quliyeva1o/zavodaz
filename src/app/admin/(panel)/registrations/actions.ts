"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { isUserStatus, setUserStatus } from "@/features/admin/registrations";

const idSchema = z.uuid();

/** Suspends/reactivates the account a registration created (spec §9.1 bənd 5) — there is no approve/reject step anymore (R2), only this. */
export async function toggleUserStatus(userId: string, status: string): Promise<void> {
  await requireAdmin();
  const parsedId = idSchema.safeParse(userId);
  if (!parsedId.success || !isUserStatus(status)) return;
  await setUserStatus(parsedId.data, status);
  revalidatePath("/admin/registrations");
}
