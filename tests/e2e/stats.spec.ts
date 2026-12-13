import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated } from "./db";

// Step 9 Statistika (docs/13 Tapşırıq 4, spec §6.4): the client beacons a view/click, a 30s timer flushes
// the buffered counts into `stats_daily`, and the kabinet Statistika page sums them. The flush interval
// itself is real (not mocked), so this test's own timeout accounts for it.
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const SLUG = `e2e-stats-${Date.now()}`;
const PASSWORD = "Passw0rd1";

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  await sql`delete from factories where slug = ${SLUG}`; // cascades stats_daily
  await sql`delete from users where username = ${SLUG}`;
}

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(cleanup);
test.afterAll(async () => {
  await cleanup();
  await sql.end();
});

let factoryId: string;

test.beforeAll(async () => {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${SLUG}, 'E2E Stats', ${passwordHash}, false, 'active') returning id`;
  const [factory] = await sql<{ id: string }[]>`
    insert into factories (user_id, type, slug, name, status, profile_setup_done, website, rating_avg, rating_count)
    values (${user.id}, 'fabrik', ${SLUG}, 'E2E Stats Factory', 'published', true, 'https://example.com', 4.5, 2) returning id`;
  factoryId = factory.id;
});

test("a page view and a website click are beaconed, buffered, and summed in the kabinet", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto(`/fabrik/${SLUG}`);
  await page.getByRole("link", { name: "example.com" }).click();

  await expect
    .poll(
      async () => {
        const [row] = await sql<{ views: number; website_clicks: number }[]>`select views, website_clicks from stats_daily where factory_id = ${factoryId}`;
        return row ?? { views: 0, website_clicks: 0 };
      },
      { timeout: 40_000, intervals: [2_000] },
    )
    .toMatchObject({ views: 1, website_clicks: 1 });

  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(SLUG);
  await page.getByLabel("Şifrə").fill(PASSWORD);
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page).toHaveURL(/\/kabinet$/);
  await gotoHydrated(page, "/kabinet/statistika");
  const text = await page.locator("main").innerText();
  for (const label of ["Zavod səhifəsinə baxışlar", "Vebsayta keçidlər", "Reytinq"]) expect(text).toContain(label);
  // Each label is immediately followed by its number in the page's reading order (one card per line pair).
  expect(text).toMatch(/Zavod səhifəsinə baxışlar\s*\n\s*1\b/);
  expect(text).toMatch(/Vebsayta keçidlər\s*\n\s*1\b/);
  expect(text).toMatch(/Reytinq\s*\n\s*4\.5\b/);
});
