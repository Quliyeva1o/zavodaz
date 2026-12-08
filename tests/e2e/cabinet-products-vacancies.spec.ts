import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated, resetRateLimits } from "./db";

// Step 8: self-service Products/Vacancies CRUD, the tariff limit modal (standart = 1 each, seeded by
// scripts/seed/content-seed.ts), and cross-factory ownership isolation.
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const PREFIX = "e2e-step8";
const USERNAME_A = `${PREFIX}-a-${Date.now()}`;
const USERNAME_B = `${PREFIX}-b-${Date.now()}`;
const PASSWORD = "Passw0rd1";

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  await sql`delete from factories where slug like ${PREFIX + "-%"}`; // cascades products/vacancies/applications
  await sql`delete from users where username like ${PREFIX + "-%"}`;
}

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(cleanup);
test.afterAll(async () => {
  await cleanup();
  await sql.end();
});
test.afterEach(resetRateLimits);

async function makeFactory(username: string, tariffCode: string) {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${username}, 'E2E', ${passwordHash}, false, 'active') returning id`;
  await sql`insert into factories (user_id, type, slug, name, status, profile_setup_done, tariff_code)
    values (${user.id}, 'zavod', ${username}, ${"E2E " + username}, 'published', true, ${tariffCode})`;
}

async function login(page: import("@playwright/test").Page, username: string) {
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(username);
  await page.getByLabel("Şifrə").fill(PASSWORD);
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page).toHaveURL(/\/kabinet$/);
}

test.beforeAll(async () => {
  await makeFactory(USERNAME_A, "standart");
  await makeFactory(USERNAME_B, "standart");
});

test("Məhsullar: yaratma, limit modalı (standart = 1), silmə — başqa zavodun məhsulu görünmür", async ({ page }) => {
  await login(page, USERNAME_A);
  await gotoHydrated(page, "/kabinet/mehsullar?form=yeni");
  await page.getByLabel("Məhsulun adı").fill("E2E test məhsul");
  await page.getByLabel("Məhsul haqqında məlumat").fill("E2E təsvir");
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  // The redirect itself (→ ?form=redakte) is the strongest signal; the DB row confirms it was actually saved.
  await expect(page).toHaveURL(/form=redakte/);

  const [product] = await sql<{ id: number }[]>`select p.id from products p join factories f on f.id = p.factory_id where f.slug = ${USERNAME_A}`;
  expect(product).toBeTruthy();

  // A 2nd product is over the standart limit (1) — the list shows the limit modal, not the form.
  await gotoHydrated(page, "/kabinet/mehsullar?form=yeni");
  await expect(page.getByRole("heading", { name: "Tarifinizi dəyişin" })).toBeVisible();
  await expect(page.getByLabel("Məhsulun adı")).toHaveCount(0);

  // Factory B never sees factory A's product in its own list.
  await login(page, USERNAME_B);
  await gotoHydrated(page, "/kabinet/mehsullar");
  await expect(page.getByText("E2E test məhsul")).toHaveCount(0);

  // Back to A: delete it, the limit modal must then disappear.
  await login(page, USERNAME_A);
  await gotoHydrated(page, "/kabinet/mehsullar");
  await page.getByRole("button", { name: "Sil" }).click();
  await page.getByRole("button", { name: "Məhsulu sil" }).click();
  await expect(page).toHaveURL(/deleted=1/);
  const rows = await sql<{ id: number }[]>`select id from products where factory_id in (select id from factories where slug = ${USERNAME_A})`;
  expect(rows).toHaveLength(0);
});

test("Vakansiyalar: yaratma, limit modalı (standart = 1), müraciətlər marşrutu, silmə", async ({ page }) => {
  await login(page, USERNAME_A);
  await gotoHydrated(page, "/kabinet/vakansiyalar?form=yeni");
  await page.getByLabel("Başlıq (Vəzifənin adı)").fill("E2E test vakansiya");
  await page.getByLabel("Maaş (Aylıq)").fill("1000");
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.getByLabel("Bitmə tarixi").fill(tomorrow);
  await page.getByLabel("Haqqında məlumat").fill("E2E vakansiya təsviri");
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/form=redakte/);

  const [vacancy] = await sql<{ id: string }[]>`select v.id from vacancies v join factories f on f.id = v.factory_id where f.slug = ${USERNAME_A}`;
  expect(vacancy).toBeTruthy();

  // Over the standart limit (1) — the list shows the limit modal instead of the form.
  await gotoHydrated(page, "/kabinet/vakansiyalar?form=yeni");
  await expect(page.getByRole("heading", { name: "Tarifinizi dəyişin" })).toBeVisible();

  // The dedicated applications route (spec §5) resolves for this vacancy, with no applications yet.
  await gotoHydrated(page, `/kabinet/vakansiyalar/${vacancy.id}/muracietler`);
  await expect(page.getByText("Müraciət yoxdur.")).toBeVisible();

  await gotoHydrated(page, "/kabinet/vakansiyalar");
  await page.getByRole("button", { name: "Sil" }).click();
  await page.getByRole("button", { name: "Vakansiyanı sil" }).click();
  await expect(page).toHaveURL(/deleted=1/);
  const rows = await sql<{ id: string }[]>`select id from vacancies where factory_id in (select id from factories where slug = ${USERNAME_A})`;
  expect(rows).toHaveLength(0);
});
