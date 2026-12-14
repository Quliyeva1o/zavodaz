import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import postgres from "postgres";

// Addım 10 cron (deploy/cpanel/README.md "Buraxılışdan əvvəl"): runs the actual `npm run jobs:cleanup-rate-limits`
// script as a child process, the same artifact cPanel's cron invokes (see tests/e2e/tariff-expiry.spec.ts for
// why: the script needs its own --conditions=react-server flag to resolve "server-only" modules outside Next).
const run = promisify(execFile);
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const PREFIX = "e2e-cleanup-rl";

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  await sql`delete from rate_limits where key like ${PREFIX + ":%"}`;
}

test.beforeAll(cleanup);
test.afterAll(async () => {
  await cleanup();
  await sql.end();
});

test("stale rate_limits rows (window closed over a day ago) are deleted; a fresh one is kept", async () => {
  await sql`
    insert into rate_limits (key, window_start, count) values
    (${PREFIX + ":stale"}, now() - interval '2 days', 5),
    (${PREFIX + ":fresh"}, now(), 2)
    on conflict (key) do update set window_start = excluded.window_start, count = excluded.count`;

  await run("npm", ["run", "--silent", "jobs:cleanup-rate-limits"], { cwd: process.cwd() });

  const rows = await sql<{ key: string }[]>`select key from rate_limits where key like ${PREFIX + ":%"}`;
  expect(rows.map((r) => r.key)).toEqual([`${PREFIX}:fresh`]);
});
