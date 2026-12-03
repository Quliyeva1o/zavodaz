import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { gotoHydrated, loginAsAdmin, resetRateLimits } from "./db";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
test.afterAll(() => sql.end());
test.afterEach(resetRateLimits);

async function registerViaForm(page: import("@playwright/test").Page, email: string) {
  await gotoHydrated(page, "/qeydiyyat");
  await page.locator("label", { has: page.getByRole("radio", { name: "Kombinat" }) }).click();
  await page.getByRole("button", { name: "Davam et" }).click();
  await page.getByLabel("Zavodun adı").fill("E2E Admin Reg Kombinat");
  await page.getByLabel("Müraciət edən şəxsin adı").fill("Tural");
  await page.getByLabel("Müraciət edən şəxsin soyadı").fill("Hüseynov");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Telefon").fill("+994 55 111 22 33");
  await page.getByRole("button", { name: "Müraciət et" }).click();
  await expect(page.getByRole("heading", { name: "Müraciətiniz qəbul edildi" })).toBeVisible();
}

test.afterEach(async () => {
  await sql`delete from factories where name = 'E2E Admin Reg Kombinat'`;
  await sql`delete from registration_requests where factory_name = 'E2E Admin Reg Kombinat'`;
  await sql`delete from users where email like 'e2e-admin-reg%'`;
});

test("a new application appears in the admin list at once, with no approve/reject button", async ({ page }) => {
  const email = `e2e-admin-reg-${Date.now()}@test.az`;
  await registerViaForm(page, email);

  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/registrations");
  const row = page.getByRole("row", { name: new RegExp(email) });
  await expect(row).toContainText("Kombinat");
  await expect(row).toContainText("Tural Hüseynov");
  await expect(row).toContainText("Aktiv");
  await expect(page.getByRole("button", { name: "Təsdiqlə" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Rədd et" })).toHaveCount(0);
});

test("suspending the account from the list blocks it at /daxil-ol", async ({ page, request }) => {
  await request.delete("http://localhost:8027/api/v1/messages");
  const email = `e2e-admin-reg-block-${Date.now()}@test.az`;
  await registerViaForm(page, email);
  const [user] = await sql<{ username: string }[]>`select username from users where email = ${email}`;

  await expect
    .poll(async () => (await (await request.get("http://localhost:8027/api/v1/messages")).json()).total, { timeout: 10_000 })
    .toBeGreaterThan(0);
  const list = await (await request.get("http://localhost:8027/api/v1/messages")).json();
  const summary = list.messages.find((m: { To: { Address: string }[] }) => m.To.some((to) => to.Address === email));
  const full = await (await request.get(`http://localhost:8027/api/v1/message/${summary.ID}`)).json();
  const password = /Müvəqqəti şifrə: (\S+)/.exec(full.Text)![1];

  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/registrations");
  const row = page.getByRole("row", { name: new RegExp(email) });
  await row.getByRole("button", { name: "Dayandır" }).click();
  await expect(row.getByText("Dayandırılıb")).toBeVisible();

  await page.context().clearCookies();
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(user.username);
  await page.getByLabel("Şifrə").fill(password);
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page.getByText("Hesabınız dayandırılıb")).toBeVisible();
});

test("dashboard shows today's registration count", async ({ page }) => {
  const email = `e2e-admin-reg-dash-${Date.now()}@test.az`;
  await registerViaForm(page, email);

  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin");
  await expect(page.getByText("Bu gün yeni qeydiyyat")).toBeVisible();
});
