import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated, loginAsAdmin } from "./db";

// Step 9 "Tariflər" (docs/13): v1 self-reported bank transfer, no admin approval (R2) — only a "Ləğv et"
// safety valve (R2.1). Covers the full round trip: kabinet join → DB activation → admin cancel → DB revert.
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const USERNAME = `e2e-tariff-${Date.now()}`;
const PASSWORD = "Passw0rd1";

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  await sql`delete from factories where slug like 'e2e-tariff-%'`; // cascades payments
  await sql`delete from users where username like 'e2e-tariff-%'`;
}

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(cleanup);
test.afterAll(async () => {
  await cleanup();
  await sql.end();
});

test.beforeAll(async () => {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${USERNAME}, 'E2E Tariff', ${passwordHash}, false, 'active') returning id`;
  await sql`insert into factories (user_id, type, slug, name, status, profile_setup_done, youtube_url)
    values (${user.id}, 'fabrik', ${USERNAME}, 'E2E Tariff Factory', 'draft', true, '')`;
});

async function loginAsFactory(page: import("@playwright/test").Page) {
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(USERNAME);
  await page.getByLabel("Şifrə").fill(PASSWORD);
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page).toHaveURL(/\/kabinet$/);
}

test("join → bank transfer → instant activation, then admin cancels it back to Standart", async ({ page }) => {
  await loginAsFactory(page);
  await gotoHydrated(page, "/kabinet/tarifler");
  await expect(page.getByText("Hazırda pulsuz tarif aktivdir")).toBeVisible();

  const premiumCard = page.locator("article", { has: page.getByRole("heading", { name: "Premium" }) });
  await premiumCard.getByRole("button", { name: "İndi qoşul" }).click();
  await expect(page.getByRole("heading", { name: "Premium tarifə qoşul" })).toBeVisible();
  await page.getByRole("button", { name: "Ödəniş et" }).click();

  await expect(page.getByRole("heading", { name: "Bank köçürməsi" })).toBeVisible();
  await expect(page.getByRole("dialog").getByText("IBAN")).toBeVisible();
  await page.getByRole("button", { name: "Ödənişi göndərdim" }).click();

  await expect(page.getByText("Tarifiniz aktivləşdi!")).toBeVisible();
  const [row] = await sql<{ tariff_code: string; tariff_rank: number }[]>`select tariff_code, tariff_rank from factories where slug = ${USERNAME}`;
  expect(row.tariff_code).toBe("premium");
  expect(row.tariff_rank).toBe(1);
  const [payment] = await sql<{ status: string; amount_q: number }[]>`
    select p.status, p.amount_q from payments p join factories f on f.id = p.factory_id where f.slug = ${USERNAME}`;
  expect(payment.status).toBe("approved");
  expect(payment.amount_q).toBe(799);

  // Two "Bağla" buttons in the open dialog: the Modal's own X (aria-label) and this footer action button (last in DOM order).
  await page.getByRole("button", { name: "Bağla" }).last().click();
  await expect(premiumCard.getByText(/Tarif \d{4}-\d{2}-\d{2} tarixində bitəcək/)).toBeVisible();

  // Admin reverts it (R2.1) — the real-world case: the claimed bank transfer never shows up.
  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/payments");
  const paymentRow = page.locator("tr", { hasText: "E2E Tariff Factory" });
  await expect(paymentRow.getByText("Aktiv")).toBeVisible();
  await paymentRow.getByRole("button", { name: "Ləğv et" }).click();
  await paymentRow.getByPlaceholder("Səbəb").fill("E2E test ləğvi");
  await paymentRow.getByRole("button", { name: "Təsdiqlə" }).click();
  await expect(paymentRow.getByText("Ləğv edilib")).toBeVisible();

  const [reverted] = await sql<{ tariff_code: string; tariff_until: Date | null }[]>`select tariff_code, tariff_until from factories where slug = ${USERNAME}`;
  expect(reverted.tariff_code).toBe("standart");
  expect(reverted.tariff_until).toBeNull();
});

test("?plan= auto-opens that plan's join modal", async ({ page }) => {
  await loginAsFactory(page);
  await gotoHydrated(page, "/kabinet/tarifler?plan=vip");
  await expect(page.getByRole("heading", { name: "VİP tarifə qoşul" })).toBeVisible();
  await expect(page).toHaveURL(/\/kabinet\/tarifler$/); // ?plan= cleared once consumed
});
