import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated, resetRateLimits } from "./db";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
test.afterAll(() => sql.end());
test.afterEach(resetRateLimits);

const PASSWORD = "Passw0rd1";

async function makeUser(username: string, email: string, mustChangePassword = false) {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, email, name, password_hash, must_change_password, status)
    values ('factory', ${username}, ${email}, 'E2E Reset', ${passwordHash}, ${mustChangePassword}, 'active')
    returning id`;
  // profile_setup_done = true: this fixture tests password reset, not the step-7 post-registration anket.
  await sql`insert into factories (user_id, type, slug, name, status, profile_setup_done) values (${user.id}, 'fabrik', ${`e2e-reset-${username}`}, 'E2E Reset Factory', 'draft', true)`;
  return user.id;
}

async function dropUser(username: string) {
  await sql`delete from factories where slug = ${`e2e-reset-${username}`}`;
  await sql`delete from users where username = ${username}`;
}

async function latestCodeFor(request: import("@playwright/test").APIRequestContext, email: string): Promise<string> {
  const list = await (await request.get("http://localhost:8027/api/v1/messages")).json();
  const summary = list.messages.find((m: { To: { Address: string }[] }) => m.To.some((to) => to.Address === email));
  if (!summary) throw new Error(`no mail to ${email}`);
  const full = await (await request.get(`http://localhost:8027/api/v1/message/${summary.ID}`)).json();
  const match = /kod: (\d{4})/.exec(full.Text);
  if (!match) throw new Error(`no code in mail: ${full.Text}`);
  return match[1];
}

test("forgot password: e-mail → code from Mailpit → new password → signed in", async ({ page, request }) => {
  const username = `e2e-reset-ok-${Date.now()}`;
  const email = `${username}@test.az`;
  await makeUser(username, email);
  try {
    await request.delete("http://localhost:8027/api/v1/messages");
    await gotoHydrated(page, "/sifre-berpa");
    await expect(page.getByRole("heading", { name: "Şifrəni yenilə" })).toBeVisible();
    await page.getByLabel("E-mail").fill(email);
    await page.getByRole("button", { name: "Təsdiq et" }).click();

    await expect(page.getByRole("heading", { name: "Kodu daxil edin" })).toBeVisible();
    await expect
      .poll(async () => (await (await request.get("http://localhost:8027/api/v1/messages")).json()).total, { timeout: 10_000 })
      .toBeGreaterThan(0);
    const code = await latestCodeFor(request, email);
    await page.getByLabel("Kod").fill(code);
    await page.getByRole("button", { name: "Təsdiq et" }).click();

    await expect(page.getByRole("heading", { name: "Şifrəni yenilə" })).toBeVisible();
    await page.getByLabel("Yeni şifrə").fill("YeniSifre9");
    await page.getByRole("button", { name: "Yadda saxla" }).click();
    await expect(page).toHaveURL(/\/kabinet$/);

    const [row] = await sql<{ must_change_password: boolean }[]>`select must_change_password from users where username = ${username}`;
    expect(row.must_change_password).toBe(false);
    const leftoverCodes = await sql`select 1 from auth_codes a join users u on u.id = a.user_id where u.username = ${username}`;
    expect(leftoverCodes).toHaveLength(0);
  } finally {
    await dropUser(username);
  }
});

test("wrong code shows an error and does not advance", async ({ page }) => {
  const username = `e2e-reset-wrongcode-${Date.now()}`;
  const email = `${username}@test.az`;
  await makeUser(username, email);
  try {
    await gotoHydrated(page, "/sifre-berpa");
    await page.getByLabel("E-mail").fill(email);
    await page.getByRole("button", { name: "Təsdiq et" }).click();
    await expect(page.getByRole("heading", { name: "Kodu daxil edin" })).toBeVisible();
    await page.getByLabel("Kod").fill("0000");
    await page.getByRole("button", { name: "Təsdiq et" }).click();
    await expect(page.getByText("Kod yanlışdır")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Kodu daxil edin" })).toBeVisible();
  } finally {
    await dropUser(username);
  }
});

test("an unknown e-mail still moves to the code step (no enumeration), but no mail is sent", async ({ page, request }) => {
  await request.delete("http://localhost:8027/api/v1/messages");
  await gotoHydrated(page, "/sifre-berpa");
  await page.getByLabel("E-mail").fill("no-such-account@test.az");
  await page.getByRole("button", { name: "Təsdiq et" }).click();
  await expect(page.getByRole("heading", { name: "Kodu daxil edin" })).toBeVisible();
  await page.waitForTimeout(500);
  const list = await (await request.get("http://localhost:8027/api/v1/messages")).json();
  expect(list.total).toBe(0);
});

test("a temporary password shows the forced new-password form directly, no code", async ({ page }) => {
  const username = `e2e-reset-forced-${Date.now()}`;
  const email = `${username}@test.az`;
  await makeUser(username, email, true);
  try {
    await gotoHydrated(page, "/daxil-ol");
    await page.getByLabel("İstifadəçi adı").fill(username);
    await page.getByLabel("Şifrə").fill(PASSWORD);
    await page.getByRole("button", { name: "Daxil ol" }).click();
    await expect(page).toHaveURL(/\/sifre-berpa$/);
    await expect(page.getByRole("heading", { name: "Yeni şifrə təyin edin" })).toBeVisible();
    await page.getByLabel("Yeni şifrə").fill("YeniSifre9");
    await page.getByRole("button", { name: "Yadda saxla və daxil ol" }).click();
    await expect(page).toHaveURL(/\/kabinet$/);

    const [row] = await sql<{ must_change_password: boolean }[]>`select must_change_password from users where username = ${username}`;
    expect(row.must_change_password).toBe(false);
  } finally {
    await dropUser(username);
  }
});
