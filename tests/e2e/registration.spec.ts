import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { gotoHydrated, resetRateLimits } from "./db";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
test.afterAll(() => sql.end());
test.afterEach(async () => {
  await resetRateLimits();
  await sql`delete from factories where slug like 'e2e-qeydiyyat%'`;
  await sql`delete from registration_requests where factory_name like 'E2E Qeydiyyat%'`;
  await sql`delete from users where username like 'e2e-qeydiyyat%'`;
});

const chooseType = (page: import("@playwright/test").Page, name: string) => page.locator("label", { has: page.getByRole("radio", { name }) }).click();

async function fillStep2(page: import("@playwright/test").Page, email: string) {
  await chooseType(page, "Fabrik");
  await page.getByRole("button", { name: "Davam et" }).click();
  await page.getByLabel("Zavodun adı").fill("E2E Qeydiyyat Fabrik");
  await page.getByLabel("Müraciət edən şəxsin adı").fill("Aysel");
  await page.getByLabel("Müraciət edən şəxsin soyadı").fill("Əliyeva");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Telefon").fill("+994 55 000 00 00");
}

test("application creates the account at once and e-mails the login details", async ({ page, request }) => {
  await request.delete("http://localhost:8027/api/v1/messages");
  const email = `e2e-qeydiyyat-${Date.now()}@test.az`;
  await gotoHydrated(page, "/qeydiyyat");
  await expect(page.getByRole("heading", { name: "Qeydiyyat üçün müraciət et" })).toBeVisible();
  await fillStep2(page, email);
  await page.getByRole("button", { name: "Müraciət et" }).click();
  await expect(page.getByRole("heading", { name: "Müraciətiniz qəbul edildi" })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();

  const [user] = await sql<{ username: string; role: string; must_change_password: boolean }[]>`
    select username, role, must_change_password from users where email = ${email}`;
  if (!user) throw new Error("user row not created");
  expect(user.role).toBe("factory");
  expect(user.must_change_password).toBe(true);

  const [factory] = await sql<{ status: string; type: string }[]>`
    select f.status, f.type from factories f join users u on u.id = f.user_id where u.email = ${email}`;
  expect(factory.status).toBe("draft");
  expect(factory.type).toBe("fabrik");

  const [reg] = await sql<{ status: string }[]>`select status from registration_requests where email = ${email}`;
  expect(reg.status).toBe("approved");

  await expect
    .poll(async () => (await (await request.get("http://localhost:8027/api/v1/messages")).json()).total, { timeout: 10_000 })
    .toBeGreaterThan(0);
  const list = await (await request.get("http://localhost:8027/api/v1/messages")).json();
  const summary = list.messages.find((m: { To: { Address: string }[] }) => m.To.some((to) => to.Address === email));
  expect(summary).toBeTruthy();
  const full = await (await request.get(`http://localhost:8027/api/v1/message/${summary.ID}`)).json();
  expect(full.Text).toContain(user.username);
});

test("missing fields show required errors; the chosen type survives", async ({ page }) => {
  await gotoHydrated(page, "/qeydiyyat");
  await chooseType(page, "Sex");
  await page.getByRole("button", { name: "Davam et" }).click();
  await page.getByRole("button", { name: "Müraciət et" }).click();
  await expect(page.getByText("Bu sahə mütləqdir").first()).toBeVisible();
  await page.getByRole("button", { name: "Geriyə qayıt" }).click();
  await expect(page.getByRole("radio", { name: "Sex" })).toBeChecked();
});

test("a second application with the same e-mail is told to sign in instead", async ({ page }) => {
  const email = `e2e-qeydiyyat-dup-${Date.now()}@test.az`;
  await gotoHydrated(page, "/qeydiyyat");
  await fillStep2(page, email);
  await page.getByRole("button", { name: "Müraciət et" }).click();
  await expect(page.getByRole("heading", { name: "Müraciətiniz qəbul edildi" })).toBeVisible();

  await gotoHydrated(page, "/qeydiyyat");
  await fillStep2(page, email);
  await page.getByRole("button", { name: "Müraciət et" }).click();
  await expect(page.getByText("Bu email ilə artıq hesabınız var")).toBeVisible();
});
