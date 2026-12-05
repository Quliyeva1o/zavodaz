import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated, resetRateLimits } from "./db";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
test.afterAll(() => sql.end());
test.afterEach(resetRateLimits);

const TEMP_PASSWORD = "Temp0rar1";
const NEW_PASSWORD = "Passw0rd1";

/** A freshly "registered" account: must change its temporary password, and has never saved the anket. */
async function makeFreshUser(username: string) {
  const passwordHash = await bcrypt.hash(TEMP_PASSWORD, 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${username}, 'E2E Profile', ${passwordHash}, true, 'active')
    returning id`;
  await sql`insert into factories (user_id, type, slug, name, status) values (${user.id}, 'fabrik', ${`e2e-profile-${username}`}, 'E2E Profile Factory', 'draft')`;
  return user.id;
}

async function dropUser(username: string) {
  await sql`delete from factories where slug = ${`e2e-profile-${username}`}`;
  await sql`delete from users where username = ${username}`;
}

async function signInAndChangePassword(page: import("@playwright/test").Page, username: string) {
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(username);
  await page.getByLabel("Şifrə").fill(TEMP_PASSWORD);
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page).toHaveURL(/\/sifre-berpa$/);
  await page.getByLabel("Yeni şifrə").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Yadda saxla və daxil ol" }).click();
}

async function fillRequiredFields(page: import("@playwright/test").Page) {
  await page.getByLabel("Zavodun adı").fill("E2E Profile Factory");
  await page.getByLabel("Zavod haqqında məlumat").fill("E2E test üçün qısa təsvir");
  await page.getByLabel("Texniki avadanlıqların siyahısı").fill("CNC maşınları, preslər");
  await page.locator("label", { has: page.getByRole("radio", { name: "Fabrik" }) }).click();
  await page.getByRole("combobox", { name: "İstehsal sahəsi" }).click();
  await page.getByRole("option", { name: "Metal emalı" }).click();
  await page.getByRole("combobox", { name: "Məhsul tipi" }).click();
  await page.getByRole("option", { name: "Ərzaq məhsulları" }).click();
  await page.getByRole("combobox", { name: "İstehsalat Modeli" }).click();
  await page.getByRole("option", { name: "İxrac yönümlü" }).click();
  await page.getByLabel("Ümumi işçi sayı").fill("50");
  await page.getByLabel("Gündəlik/Aylıq istehsal gücü").fill("100 ton/ay");
  await page.getByRole("combobox", { name: "Şəhər / Region" }).click();
  await page.getByRole("option", { name: "Abşeron" }).click();
  await page.getByLabel("Ünvan").fill("Test küçəsi 1");
  await page.getByLabel("E-mail").fill("e2e-profile@test.az");
  await page.getByLabel("Telefon").fill("+994 50 000 00 00");
  await page.getByLabel("Vebsayt").fill("https://example.az");
  await page.getByLabel("Video (Youtube Linki)").fill("https://youtu.be/dQw4w9WgXcQ");
}

test("a fresh account is forced through the anket before reaching the cabinet", async ({ page }) => {
  const username = `e2e-profile-${Date.now()}`;
  await makeFreshUser(username);
  try {
    await signInAndChangePassword(page, username);
    await expect(page).toHaveURL(/\/qeydiyyat\/profil$/);
    await expect(page.getByRole("heading", { name: "Şəxsi kabinetin qurulması" })).toBeVisible();

    // Visiting /kabinet directly still bounces back here.
    await page.goto("/kabinet");
    await expect(page).toHaveURL(/\/qeydiyyat\/profil$/);

    // Missing required fields show errors and stay on the page (the name itself is already pre-filled
    // from registration, so it is the "about" field that is still genuinely empty here).
    await page.getByRole("button", { name: "Yadda saxla" }).click();
    await expect(page.getByText("Zavod haqqında məlumat məcburidir")).toBeVisible();

    await fillRequiredFields(page);
    await page.getByRole("button", { name: "Yadda saxla" }).click();
    await expect(page).toHaveURL(/\/kabinet$/);

    const [factory] = await sql<{ profile_setup_done: boolean; type: string; city_id: number | null }[]>`
      select f.profile_setup_done, f.type, f.city_id from factories f join users u on u.id = f.user_id where u.username = ${username}`;
    expect(factory.profile_setup_done).toBe(true);
    expect(factory.type).toBe("fabrik");
    expect(factory.city_id).not.toBeNull();

    // A second visit to the anket no longer shows the form: the factory already set it up.
    await page.goto("/qeydiyyat/profil");
    await expect(page).toHaveURL(/\/kabinet$/);
  } finally {
    await dropUser(username);
  }
});
