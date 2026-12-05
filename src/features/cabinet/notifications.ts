import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notificationPrefs } from "@/db/schema";
import { NOTIFICATION_KEYS, type NotificationPrefs } from "./notification-keys";

export { NOTIFICATION_KEYS, type NotificationKey, type NotificationPrefs } from "./notification-keys";

const ALL_ON = (): NotificationPrefs => Object.fromEntries(NOTIFICATION_KEYS.map((k) => [k, true])) as NotificationPrefs;

/** Missing row, or a missing key within it, defaults to on (opt-out model). */
export async function getNotificationPrefs(userId: string): Promise<NotificationPrefs> {
  const [row] = await db.select({ keys: notificationPrefs.keys }).from(notificationPrefs).where(eq(notificationPrefs.userId, userId));
  if (!row) return ALL_ON();
  const saved = row.keys;
  return Object.fromEntries(NOTIFICATION_KEYS.map((k) => [k, saved[k] ?? true])) as NotificationPrefs;
}

export async function saveNotificationPrefs(userId: string, keys: NotificationPrefs): Promise<void> {
  await db
    .insert(notificationPrefs)
    .values({ userId, keys })
    .onConflictDoUpdate({ target: notificationPrefs.userId, set: { keys, updatedAt: new Date() } });
}
