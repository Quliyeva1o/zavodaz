// Pure (no server/DB imports): the client-rendered newsletter tab imports this directly, so importing the
// DB-backed features/cabinet/notifications.ts there would pull `server-only` code into the browser bundle.

/** Figma "Xəbər bülleteni" (R10), in its on-screen order. The actual sending (cron) is step 9 — this just stores the choice. */
export const NOTIFICATION_KEYS = ["adminImportant", "infoMessages", "vacancyApplications", "siteNews", "newsArticles", "monthlyStats", "tariffExpiry"] as const;
export type NotificationKey = (typeof NOTIFICATION_KEYS)[number];

export type NotificationPrefs = Record<NotificationKey, boolean>;
