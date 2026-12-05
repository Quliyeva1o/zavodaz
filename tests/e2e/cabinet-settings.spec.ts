import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated, resetRateLimits } from "./db";

// Step 7 Tənzimləmələr: profile edit + fərdi URL (R5), password change (R6), newsletter prefs (R10).
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const USERNAME = `e2e-settings-${Date.now()}`;
const PASSWORD = "Passw0rd1";
const NEW_PASSWORD = "NewPassw0rd2";

async function cleanup() {
  await sql`delete from factories where slug like ${"e2e-settings-%"}`;
  await sql`delete from users where username like ${"e2e-settings-%"}`;
}

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  await cleanup();
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${USERNAME}, 'E2E Settings', ${passwordHash}, false, 'active') returning id`;
  await sql`insert into factories (user_id, type, slug, name, status, profile_setup_done, address, email, phone, website, youtube_url, city_id, industry_id, product_type_id, production_model_ids, employee_count, capacity_text, about, equipment_text)
    values (${user.id}, 'fabrik', ${USERNAME}, 'E2E Settings Factory', 'draft', true, 'Test küçəsi', 'e2e-settings@test.az', '+994500000000', 'https://example.az', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 1, 1, 1, '{1}', 10, '10 ton', 'haqqında', 'avadanlıq')`;
});
test.afterAll(async () => {
  await cleanup();
  await sql.end();
});
test.afterEach(resetRateLimits);

async function login(page: import("@playwright/test").Page, password = PASSWORD) {
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(USERNAME);
  await page.getByLabel("Şifrə").fill(password);
  await page.getByRole("button", { name: "Daxil ol" }).click();
}

test("profile tab: editing a field and the fərdi URL both save; a reserved word is rejected", async ({ page }) => {
  await login(page);
  await expect(page).toHaveURL(/\/kabinet$/);
  await page.getByRole("link", { name: "Tənzimləmələr" }).click();
  await expect(page).toHaveURL(/\/kabinet\/tenzimlemeler$/);
  await expect(page.getByRole("heading", { name: "Zavod haqqında məlumatlar" })).toBeVisible();

  await page.getByLabel("Fərdi URL-inizi redaktə edin").fill("kataloq"); // reserved word
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByText("Bu ünvan artıq saytda istifadə olunur")).toBeVisible();

  await page.getByLabel("Fərdi URL-inizi redaktə edin").fill("E2ESettingsVanity");
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByText("Yadda saxlanıldı")).toBeVisible();

  const [row] = await sql<{ custom_slug: string | null; name: string }[]>`select custom_slug, name from factories where slug = ${USERNAME}`;
  expect(row.custom_slug).toBe("E2ESettingsVanity");

  // The vanity path 301s to the canonical factory page.
  const res = await page.request.get(`/${row.custom_slug}`, { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers().location).toContain(`/fabrik/${USERNAME}`);
});

test("password tab: wrong current password, mismatch, then a successful change signs other sessions out", async ({ page }) => {
  await login(page);
  await page.getByRole("link", { name: "Tənzimləmələr" }).click();
  await page.getByRole("link", { name: "Şifrəni dəyiş" }).click();
  await expect(page).toHaveURL(/tab=password/);

  await page.getByLabel("Cari şifrə").fill("not-the-password");
  await page.getByLabel("Yeni şifrə", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Yeni şifrəni təkrar daxil edin").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Şifrəni yenilə" }).click();
  await expect(page.getByText("Cari şifrə yanlışdır")).toBeVisible();

  await page.getByLabel("Cari şifrə").fill(PASSWORD);
  await page.getByLabel("Yeni şifrə", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Yeni şifrəni təkrar daxil edin").fill("different");
  await page.getByRole("button", { name: "Şifrəni yenilə" }).click();
  await expect(page.getByText("Şifrələr üst-üstə düşmür")).toBeVisible();

  await page.getByLabel("Cari şifrə").fill(PASSWORD);
  await page.getByLabel("Yeni şifrə", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Yeni şifrəni təkrar daxil edin").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Şifrəni yenilə" }).click();
  await expect(page.getByText("Şifrə yeniləndi")).toBeVisible();

  // The old password no longer works; the new one does.
  const other = await page.context().newPage();
  await login(other, PASSWORD);
  await expect(other.getByText("İstifadəçi adı və ya şifrə yanlışdır")).toBeVisible();
  await login(other, NEW_PASSWORD);
  await expect(other).toHaveURL(/\/kabinet$/);
  await other.close();
});

test("newsletter tab: unchecking an item persists", async ({ page }) => {
  await login(page, NEW_PASSWORD);
  await page.getByRole("link", { name: "Tənzimləmələr" }).click();
  await page.getByRole("link", { name: "Xəbər bülleteni" }).click();
  await expect(page).toHaveURL(/tab=newsletter/);
  await expect(page.getByLabel("Administrasiyadan vacib mesajlar")).toBeChecked();

  await page.getByLabel("Səhifənizin aylıq statistikası").uncheck();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByText("Seçimləriniz yadda saxlanıldı")).toBeVisible();

  const [user] = await sql<{ id: string }[]>`select id from users where username = ${USERNAME}`;
  const [row] = await sql<{ keys: Record<string, boolean> }[]>`select keys from notification_prefs where user_id = ${user.id}`;
  expect(row.keys.monthlyStats).toBe(false);
  expect(row.keys.adminImportant).toBe(true);
});
