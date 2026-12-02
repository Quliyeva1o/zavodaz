import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { FACTORIES_TAG } from "@/lib/cache/tags";
import { buildHomeSections, type HomeSections } from "./home-sql";

export type { HomeSections } from "./home-sql";

/** Home page sections; `hours` as the catalog cards (rating votes refresh only their own page), admin writes drop it at once. */
export async function getHomeSections(): Promise<HomeSections> {
  "use cache";
  cacheLife("hours");
  cacheTag(FACTORIES_TAG);
  return buildHomeSections(db);
}
