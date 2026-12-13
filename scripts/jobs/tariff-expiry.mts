// `npm run jobs:tariff-expiry` — daily cron on the server (deploy/cpanel/README.md), same pattern as
// `scripts/media/sweep-orphans.mts`: 7/1 gün qalmış email-lər, bitmiş tariflərin Standart-a salınması.
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { runTariffExpiryJob } from "../../src/features/billing/tariff-expiry";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL təyin olunmalıdır");
  process.exit(1);
}

const client = postgres(process.env.DATABASE_URL, { max: 1 });
try {
  const result = await runTariffExpiryJob(drizzle(client));
  console.log(`${new Date().toISOString()} tariff-expiry: 7 gün=${result.warned7}, 1 gün=${result.warned1}, bitdi=${result.expired}`);
} finally {
  await client.end();
}
