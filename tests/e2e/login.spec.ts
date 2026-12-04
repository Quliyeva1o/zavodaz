import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated, resetRateLimits } from "./db";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
test.afterAll(() => sql.end());

const PASSWORD = "Passw0rd1";

async function makeUser(username: string, o: { mustChangePassword?: boolean; status?: "active" | "blocked" } = {}) {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${username}, 'E2E Login', ${passwordHash}, ${o.mustChangePassword ?? false}, ${o.status ?? "active"})
    returning id`;
  // profile_setup_done = true: this fixture tests login mechanics, not the step-7 post-registration anket (profile-setup.spec.ts).
  await sql`insert into factories (user_id, type, slug, name, status, profile_setup_done) values (${user.id}, 'fabrik', ${`e2e-login-${username}`}, 'E2E Login Factory', 'draft', true)`;
  return user.id;
}

async function dropUser(username: string) {
  await sql`delete from factories where slug = ${`e2e-login-${username}`}`;
  await sql`delete from users where username = ${username}`;
}

test.afterEach(resetRateLimits);

test("correct credentials sign in and land in the cabinet", async ({ page }) => {
  const username = `e2e-login-ok-${Date.now()}`;
  await makeUser(username);
  try {
    await gotoHydrated(page, "/daxil-ol");
    await page.getByLabel("İstifadəçi adı").fill(username);
    await page.getByLabel("Şifrə").fill(PASSWORD);
    await page.getByRole("button", { name: "Daxil ol" }).click();
    await expect(page).toHaveURL(/\/kabinet$/);
    await expect(page.getByRole("heading", { name: "Şəxsi kabinet", exact: true })).toBeVisible();
    await expect(page.getByText("E2E Login Factory")).toBeVisible();
    await page.getByRole("button", { name: "Çıxış" }).click();
    await expect(page).toHaveURL(/\/daxil-ol$/);
  } finally {
    await dropUser(username);
  }
});

test("wrong password shows a generic error", async ({ page }) => {
  const username = `e2e-login-wrong-${Date.now()}`;
  await makeUser(username);
  try {
    await gotoHydrated(page, "/daxil-ol");
    await page.getByLabel("İstifadəçi adı").fill(username);
    await page.getByLabel("Şifrə").fill("not-the-password");
    await page.getByRole("button", { name: "Daxil ol" }).click();
    await expect(page.getByText("İstifadəçi adı və ya şifrə yanlışdır")).toBeVisible();
  } finally {
    await dropUser(username);
  }
});

test("an unknown username gives the same error (no enumeration)", async ({ page }) => {
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill("no-such-user");
  await page.getByLabel("Şifrə").fill(PASSWORD);
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page.getByText("İstifadəçi adı və ya şifrə yanlışdır")).toBeVisible();
});

test("a blocked account cannot sign in", async ({ page }) => {
  const username = `e2e-login-blocked-${Date.now()}`;
  await makeUser(username, { status: "blocked" });
  try {
    await gotoHydrated(page, "/daxil-ol");
    await page.getByLabel("İstifadəçi adı").fill(username);
    await page.getByLabel("Şifrə").fill(PASSWORD);
    await page.getByRole("button", { name: "Daxil ol" }).click();
    await expect(page.getByText("Hesabınız dayandırılıb")).toBeVisible();
  } finally {
    await dropUser(username);
  }
});

test("a temporary password sends the user to the password-reset screen, not the cabinet", async ({ page }) => {
  const username = `e2e-login-temp-${Date.now()}`;
  await makeUser(username, { mustChangePassword: true });
  try {
    await gotoHydrated(page, "/daxil-ol");
    await page.getByLabel("İstifadəçi adı").fill(username);
    await page.getByLabel("Şifrə").fill(PASSWORD);
    await page.getByRole("button", { name: "Daxil ol" }).click();
    await expect(page).toHaveURL(/\/sifre-berpa$/);
  } finally {
    await dropUser(username);
  }
});

test("an unauthenticated visitor is sent from /kabinet to /daxil-ol", async ({ page }) => {
  await page.goto("/kabinet");
  await expect(page).toHaveURL(/\/daxil-ol$/);
});
