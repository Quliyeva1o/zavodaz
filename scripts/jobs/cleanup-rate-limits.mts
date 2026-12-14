// `npm run jobs:cleanup-rate-limits` — daily cron on the server (deploy/cpanel/README.md), same pattern as
// scripts/media/sweep-orphans.mts: deletes rate_limits rows whose window has long since closed (Addım 10).
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { cleanupRateLimits } from "../../src/lib/rate-limit";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL təyin olunmalıdır");
  process.exit(1);
}

const client = postgres(process.env.DATABASE_URL, { max: 1 });
try {
  const deleted = await cleanupRateLimits(drizzle(client));
  console.log(`${new Date().toISOString()} cleanup-rate-limits: ${deleted} köhnə sətir silindi`);
} finally {
  await client.end();
}
