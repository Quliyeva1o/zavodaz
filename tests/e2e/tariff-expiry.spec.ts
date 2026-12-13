import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";

// Step 9 cron (docs/13 Tapşırıq 5, spec §9.5/§9.9): runs the actual `npm run jobs:tariff-expiry` script
// as a child process — the same artifact cPanel's cron invokes — rather than importing the job function
// directly (it needs the `--conditions=react-server` flag baked into that npm script to resolve
// "server-only" modules like src/lib/mail.ts outside Next's own bundler).
const run = promisify(execFile);
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const PREFIX = `e2e-expiry-${Date.now()}`;
const DAY_MS = 24 * 60 * 60 * 1000;

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  await sql`delete from factories where slug like ${PREFIX + "-%"}`;
  await sql`delete from users where username like ${PREFIX + "-%"}`;
}

test.describe.configure({ mode: "serial" });
test.beforeAll(cleanup);
test.afterAll(async () => {
  await cleanup();
  await sql.end();
});

async function makeFactory(suffix: string, tariffUntil: Date | null, emailDomain = "example.com") {
  const username = `${PREFIX}-${suffix}`;
  const passwordHash = await bcrypt.hash("Passw0rd1", 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${username}, 'E2E Expiry', ${passwordHash}, false, 'active') returning id`;
  const [factory] = await sql<{ id: string }[]>`
    insert into factories (user_id, type, slug, name, status, profile_setup_done, email, tariff_code, tariff_until, tariff_rank)
    values (${user.id}, 'fabrik', ${username}, ${`E2E Expiry ${suffix}`}, 'draft', true, ${`${username}@${emailDomain}`}, 'premium', ${tariffUntil}, 1) returning id`;
  return { username, factoryId: factory.id, email: `${username}@${emailDomain}` };
}

test("7/1 gün qalmış email-lər və bitmiş tarifin Standart-a salınması", async ({ request }) => {
  const in7Days = new Date(Date.now() + 7 * DAY_MS + 60_000); // a minute into the 7-day bucket
  const in1Day = new Date(Date.now() + 1 * DAY_MS + 60_000);
  const yesterday = new Date(Date.now() - DAY_MS);

  const warn7 = await makeFactory("warn7", in7Days);
  const warn1 = await makeFactory("warn1", in1Day);
  const expired = await makeFactory("expired", yesterday);

  await request.delete("http://localhost:8027/api/v1/messages");

  await run("npm", ["run", "--silent", "jobs:tariff-expiry"], { cwd: process.cwd() });

  await expect
    .poll(async () => (await (await request.get("http://localhost:8027/api/v1/messages")).json()).total, { timeout: 10_000 })
    .toBeGreaterThanOrEqual(3);

  const search = async (email: string) => (await (await request.get(`http://localhost:8027/api/v1/search?query=to:${email}`)).json()).messages as { Subject: string }[];
  expect((await search(warn7.email))[0]?.Subject).toContain("7 gün");
  expect((await search(warn1.email))[0]?.Subject).toContain("1 gün");
  expect((await search(expired.email))[0]?.Subject).toContain("tarifiniz bitdi");

  const [row] = await sql<{ tariff_code: string; tariff_until: Date | null; tariff_rank: number }[]>`
    select tariff_code, tariff_until, tariff_rank from factories where id = ${expired.factoryId}`;
  expect(row.tariff_code).toBe("standart");
  expect(row.tariff_until).toBeNull();
  expect(row.tariff_rank).toBe(0);

  const [stillActive] = await sql<{ tariff_code: string }[]>`select tariff_code from factories where id = ${warn7.factoryId}`;
  expect(stillActive.tariff_code).toBe("premium");
});
