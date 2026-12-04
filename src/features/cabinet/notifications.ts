import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notificationPrefs } from "@/db/schema";

/** Figma "Xəbər bülleteni" (R10), in its on-screen order. The actual sending (cron) is step 9 — this just stores the choice. */
export const NOTIFICATION_KEYS = ["adminImportant", "infoMessages", "vacancyApplications", "siteNews", "newsArticles", "monthlyStats", "tariffExpiry"] as const;
export type NotificationKey = (typeof NOTIFICATION_KEYS)[number];

export type NotificationPrefs = Record<NotificationKey, boolean>;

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
