// The proxy's "gone vacancy" check (spec §7.3): a vacancy whose posting expired more than 30 days ago
// answers with a real HTTP 410 before any page streams (same reasoning as redirect-proxy.ts — a page can
// only stream 200 with Cache Components). Unlike the redirect map, this is a single point lookup on the
// unique slug column, cheap enough to run uncached: a slow or failing database means "not gone" (the page
// still renders, either the listing or its own soft "Müddəti bitib" view), it never holds a request.
import { and, eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { factories, vacancies } from "@/db/schema";

const TIMEOUT_MS = 1_500;

/**
 * True only when a PUBLIC vacancy (published, factory published too — same gate as getVacancyBySlug)
 * with this slug exists and its posting expired 30+ days ago. A draft/hidden one, or one whose factory
 * isn't published, is never public in the first place: it still 404s, same as before this file existed.
 */
export async function isVacancyGone(slug: string): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const row = await Promise.race([
      db
        .select({ id: vacancies.id })
        .from(vacancies)
        .innerJoin(factories, eq(factories.id, vacancies.factoryId))
        .where(
          and(
            eq(vacancies.slug, slug),
            eq(vacancies.status, "published"),
            eq(factories.status, "published"),
            lt(vacancies.expiresAt, sql`now() - interval '30 days'`),
          ),
        )
        .limit(1)
        .then((rows) => rows[0] ?? null),
      new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), TIMEOUT_MS))),
    ]);
    return row !== null;
  } catch (error) {
    console.error("vacancies: could not check the gone status", error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
