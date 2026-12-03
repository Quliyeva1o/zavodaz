import { expect, test } from "@playwright/test";
import { access, rm } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { gotoHydrated, loginAsAdmin, resetRateLimits } from "./db";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
const SAMPLE = "tests/fixtures/sample.jpg";

const exists = (p: string) => access(p).then(() => true, () => false);

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  const rows = await sql<{ imageId: unknown }[]>`select image_id as "imageId" from banners where url like 'https://e2e-banner.test%'`;
  const mediaIds = new Set(rows.flatMap((r) => Object.values(r.imageId as Record<string, string>).filter(Boolean)));
  await sql`delete from banners where url like 'https://e2e-banner.test%'`;
  for (const id of mediaIds) {
    await sql`delete from media where id = ${id}`;
    await rm(path.join(uploadDir, id), { recursive: true, force: true });
  }
  const now = Date.now();
  await sql`insert into cache_tags (tag, expired_at) values ('banners', ${now}) on conflict (tag) do update set expired_at = excluded.expired_at`;
  await new Promise((r) => setTimeout(r, 3_500));
}

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(async () => {
  test.setTimeout(30_000);
  await cleanup();
});
test.afterAll(async () => {
  test.setTimeout(30_000);
  await cleanup();
  await sql.end();
});
test.afterEach(resetRateLimits);

test("admin: creating a banner without an AZ image is rejected; with one it is saved and listed as active", async ({ page }) => {
  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/banners/new");
  await page.getByLabel(/^Link/).fill("https://e2e-banner.test/one");
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByText("AZ şəkli mütləqdir")).toBeVisible();

  await page.getByLabel(/^Şəkil \(AZ\)/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/banners\/[0-9a-f-]+\?saved=1/);

  await gotoHydrated(page, "/admin/banners");
  await expect(page.getByRole("row", { name: /e2e-banner\.test\/one/ })).toContainText("Aktiv");
});

test("admin: a future start date makes the banner show as inactive in the list", async ({ page }) => {
  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/banners/new");
  await page.getByLabel(/^Link/).fill("https://e2e-banner.test/future");
  await page.getByLabel(/^Başlanğıc/).fill("2099-01-01");
  await page.getByLabel(/^Şəkil \(AZ\)/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/banners\/[0-9a-f-]+\?saved=1/);

  await gotoHydrated(page, "/admin/banners");
  await expect(page.getByRole("row", { name: /e2e-banner\.test\/future/ })).toContainText("Qeyri-aktiv");
});

test("admin: an end date before the start date is rejected", async ({ page }) => {
  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/banners/new");
  await page.getByLabel(/^Link/).fill("https://e2e-banner.test/backwards");
  await page.getByLabel(/^Başlanğıc/).fill("2026-12-10");
  await page.getByLabel(/^Bitmə/).fill("2026-12-01");
  await page.getByLabel(/^Şəkil \(AZ\)/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByText("Bitmə tarixi başlanğıcdan əvvəl ola bilməz")).toBeVisible();
});

test("admin: deleting a banner removes it and its image", async ({ page }) => {
  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/banners/new");
  await page.getByLabel(/^Link/).fill("https://e2e-banner.test/delete-me");
  await page.getByLabel(/^Şəkil \(AZ\)/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/banners\/[0-9a-f-]+\?saved=1/);
  const imageId = (await sql<{ imageId: { az: string } }[]>`select image_id as "imageId" from banners where url = 'https://e2e-banner.test/delete-me'`)[0].imageId.az;

  await gotoHydrated(page, "/admin/banners");
  await page.getByRole("row", { name: /e2e-banner\.test\/delete-me/ }).getByRole("button", { name: "Sil" }).click();
  await page.getByRole("button", { name: "Bəli, sil" }).click();
  await expect(page.getByRole("row", { name: /e2e-banner\.test\/delete-me/ })).toHaveCount(0);
  await expect.poll(() => exists(path.join(uploadDir, imageId))).toBe(false);
});
