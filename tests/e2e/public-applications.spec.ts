import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated, resetRateLimits } from "./db";

// Step 8: the public vacancy CV application and product inquiry forms — end to end, including a real CV
// upload (docs/12 R1/R7: 200 MB cap, private media never reachable via the public /media/ route).
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const PREFIX = "e2e-step8pub";
const CV = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n");

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  const mediaIds = await sql<{ id: string }[]>`
    select cv_media_id as id from applications where vacancy_id in (
      select id from vacancies where factory_id in (select id from factories where slug like ${PREFIX + "-%"})
    )`;
  await sql`delete from factories where slug like ${PREFIX + "-%"}`; // cascades vacancies/products/applications/inquiries
  await sql`delete from users where username like ${PREFIX + "-%"}`;
  for (const { id } of mediaIds) await sql`delete from media where id = ${id}`;
}

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(cleanup);
test.afterAll(async () => {
  await cleanup();
  await sql.end();
});
test.afterEach(resetRateLimits);

const premiumUsername = `${PREFIX}-premium-${Date.now()}`;
const standartUsername = `${PREFIX}-standart-${Date.now()}`;
let vacancyId: string;
let premiumProductId: number;
let standartProductId: number;

test.beforeAll(async () => {
  const passwordHash = await bcrypt.hash("Passw0rd1", 12);
  const [premiumUser] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${premiumUsername}, 'E2E Premium', ${passwordHash}, false, 'active') returning id`;
  const [premiumFactory] = await sql<{ id: string }[]>`
    insert into factories (user_id, type, slug, name, status, profile_setup_done, tariff_code, phone)
    values (${premiumUser.id}, 'zavod', ${premiumUsername}, 'E2E Premium Zavod', 'published', true, 'premium', '+994500000001')
    returning id`;
  const [vacancy] = await sql<{ id: string }[]>`
    insert into vacancies (factory_id, slug, title, currency, employment_type, description, status, published_at, expires_at)
    values (${premiumFactory.id}, ${premiumUsername + "-vacancy"}, 'E2E Vakansiya', 'AZN', 'Tam ştat', 'E2E test', 'published', now(), now() + interval '30 days')
    returning id`;
  vacancyId = vacancy.id;
  const [premiumProduct] = await sql<{ id: number }[]>`
    insert into products (factory_id, slug, name, description, status) values (${premiumFactory.id}, 'e2e-product', 'E2E Məhsul', 'E2E test', 'published') returning id`;
  premiumProductId = premiumProduct.id;

  const [standartUser] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${standartUsername}, 'E2E Standart', ${passwordHash}, false, 'active') returning id`;
  const [standartFactory] = await sql<{ id: string }[]>`
    insert into factories (user_id, type, slug, name, status, profile_setup_done, tariff_code)
    values (${standartUser.id}, 'zavod', ${standartUsername}, 'E2E Standart Zavod', 'published', true, 'standart') returning id`;
  const [standartProduct] = await sql<{ id: number }[]>`
    insert into products (factory_id, slug, name, description, status) values (${standartFactory.id}, 'e2e-product', 'E2E Məhsul', 'E2E test', 'published') returning id`;
  standartProductId = standartProduct.id;
});

test("açıq vakansiya: siyahı → daxili → CV ilə müraciət → kabinetdə görünür, CV ictimai marşrutdan əlçatan deyil", async ({ page, request }) => {
  await gotoHydrated(page, "/vakansiyalar");
  await expect(page.getByRole("link", { name: "E2E Vakansiya" })).toBeVisible();
  // Navigated (not clicked): a plain <a> does a full page load, and the button below is a client component —
  // clicking it right after a link click can race hydration (see db.ts gotoHydrated), so go there hydrated.
  await gotoHydrated(page, `/vakansiyalar/${premiumUsername}-vacancy`);

  await page.getByRole("button", { name: "Müraciət et" }).click();
  const applyDialog = page.getByRole("dialog");
  // getByLabel matches the <label>'s raw text, which includes the aria-hidden "*" required-mark
  // (so exact:true never matches "Ad"/"Soyad" — only getByRole's real accessible-name computation excludes it).
  await applyDialog.getByRole("textbox", { name: "Ad", exact: true }).fill("Aygün");
  await applyDialog.getByRole("textbox", { name: "Soyad", exact: true }).fill("Əhmədova");
  await page.getByLabel("E-mail Ünvanınız").fill("aygun@example.com");
  await page.getByLabel("Əlaqə nömrəsi").fill("+994501234567");
  await page.getByLabel("CV Yükləyin").setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: CV });
  await page.waitForTimeout(3100); // anti-bot timer (MIN_FILL_MS)
  // Scoped to the dialog: the trigger button underneath shares the same "Müraciət et" label.
  await applyDialog.getByRole("button", { name: "Müraciət et" }).click();
  await expect(page.getByRole("heading", { name: "Qəbul olundu!" })).toBeVisible();

  const [application] = await sql<{ id: string; cv_media_id: string; first_name: string }[]>`
    select id, cv_media_id, first_name from applications where vacancy_id = ${vacancyId}`;
  expect(application.first_name).toBe("Aygün");
  const [cv] = await sql<{ kind: string; is_private: boolean }[]>`select kind, is_private from media where id = ${application.cv_media_id}`;
  expect(cv).toEqual({ kind: "cv", is_private: true });

  // R7: never reachable via the public, session-less /media/ route, under either filename.
  for (const name of ["file.pdf", "cv.pdf"]) {
    const res = await request.get(`/media/${application.cv_media_id}/${name}`);
    expect(res.status()).toBe(404);
  }

  // It lands in the owning factory's own kabinet, downloadable there.
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(premiumUsername);
  await page.getByLabel("Şifrə").fill("Passw0rd1");
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page).toHaveURL(/\/kabinet$/);
  await gotoHydrated(page, "/kabinet/vakansiyalar/muracietler");
  await expect(page.getByText("Aygün Əhmədova")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Yüklə" }).click();
  expect((await download).suggestedFilename()).toBe("cv.pdf");
});

test("məhsul müraciəti: pulsuz tarifdə düymə deaktivdir, ödənişlidə müraciət kabinetə düşür", async ({ page }) => {
  await gotoHydrated(page, `/fabrik/${standartUsername}/mehsullar/${standartProductId}-e2e-product`);
  await expect(page.getByRole("button", { name: "Müraciət et" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ödənişli tariflərə keçin" })).toBeVisible();

  await gotoHydrated(page, `/fabrik/${premiumUsername}/mehsullar/${premiumProductId}-e2e-product`);
  await page.getByRole("button", { name: "Müraciət et" }).click();
  const inquiryDialog = page.getByRole("dialog");
  await inquiryDialog.getByRole("textbox", { name: "Ad", exact: true }).fill("Samir");
  await inquiryDialog.getByRole("textbox", { name: "Soyad", exact: true }).fill("Quliyev");
  await page.getByLabel("E-mail Ünvanınız").fill("samir@example.com");
  await page.getByLabel("Əlaqə nömrəsi").fill("+994502223344");
  await page.waitForTimeout(3100); // anti-bot timer (MIN_FILL_MS)
  await inquiryDialog.getByRole("button", { name: "Müraciət et" }).click();
  await expect(page.getByRole("heading", { name: "Qəbul olundu!" })).toBeVisible();

  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(premiumUsername);
  await page.getByLabel("Şifrə").fill("Passw0rd1");
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page).toHaveURL(/\/kabinet$/);
  await gotoHydrated(page, "/kabinet/mehsullar?tab=inquiries");
  await expect(page.getByText("Samir Quliyev")).toBeVisible();
  await expect(page.getByRole("link", { name: String(premiumProductId) })).toBeVisible();
});
