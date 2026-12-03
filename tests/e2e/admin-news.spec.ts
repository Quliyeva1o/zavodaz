import { expect, test } from "@playwright/test";
import { access, rm } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { gotoHydrated, loginAsAdmin, resetRateLimits } from "./db";

// R1: own rows only (slug/title prefix "e2e-news").
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
const SAMPLE = "tests/fixtures/sample.jpg";
const TITLE = "E2E Xəbər Başlığı";

const exists = (p: string) => access(p).then(() => true, () => false);

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  const rows = await sql<{ id: string; coverId: string }[]>`select id, cover_id as "coverId" from news where slug->>'az' like 'e2e-news%' or title->>'az' like 'E2E Xəbər%'`;
  const mediaIds = new Set(rows.map((r) => r.coverId));
  const gallery = await sql<{ mediaId: string }[]>`select media_id as "mediaId" from news_images where news_id in ${sql(rows.map((r) => r.id).length ? rows.map((r) => r.id) : ["00000000-0000-0000-0000-000000000000"])}`;
  for (const g of gallery) mediaIds.add(g.mediaId);
  await sql`delete from news where slug->>'az' like 'e2e-news%' or title->>'az' like 'E2E Xəbər%'`;
  for (const id of mediaIds) {
    await sql`delete from media where id = ${id}`;
    await rm(path.join(uploadDir, id), { recursive: true, force: true });
  }
  await sql`delete from redirects where from_path like '%/e2e-news%' or from_path like '%/news/e2e%'`;
  const now = Date.now();
  await sql`insert into cache_tags (tag, expired_at) values ('news', ${now}), ('redirects', ${now}) on conflict (tag) do update set expired_at = excluded.expired_at`;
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

test("admin: creating a news article without a cover is rejected; with one it is saved and listed", async ({ page }) => {
  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/news/new");
  await page.getByLabel(/^Başlıq \(AZ\)/).fill(TITLE);
  await page.getByLabel(/^Qısa təsvir \(AZ\)/).fill("Qısa təsvir");
  await page.getByLabel(/^Mətn \(AZ\)/).fill("Birinci paraqraf.\nİkinci paraqraf.");
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByText("Örtük şəkli mütləqdir")).toBeVisible();

  await page.getByLabel(/^Örtük şəkli/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/news\/[0-9a-f-]+\?saved=1/);

  await gotoHydrated(page, "/admin/news");
  await expect(page.getByRole("row", { name: new RegExp(TITLE) })).toContainText("Qaralama");
});

test("admin: an empty AZ slug is generated from the title; a typed slug is kept, and reusing it is rejected", async ({ page }) => {
  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/news/new");
  await page.getByLabel(/^Başlıq \(AZ\)/).fill("E2E Xəbər Avtomatik Slug");
  await page.getByLabel(/^Qısa təsvir \(AZ\)/).fill("Q");
  await page.getByLabel(/^Mətn \(AZ\)/).fill("M");
  await page.getByLabel(/^Örtük şəkli/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/news\/[0-9a-f-]+\?saved=1/);
  const [row] = await sql<{ slug: { az: string } }[]>`select slug from news where title->>'az' = 'E2E Xəbər Avtomatik Slug'`;
  expect(row.slug.az).toBe("e2e-xeber-avtomatik-slug");

  // A second article reusing the same (manually typed) slug is rejected.
  await gotoHydrated(page, "/admin/news/new");
  await page.getByLabel(/Slug \(AZ\)/).fill("e2e-xeber-avtomatik-slug");
  await page.getByLabel(/^Başlıq \(AZ\)/).fill("E2E Xəbər Toqquşma");
  await page.getByLabel(/^Qısa təsvir \(AZ\)/).fill("Q");
  await page.getByLabel(/^Mətn \(AZ\)/).fill("M");
  await page.getByLabel(/^Örtük şəkli/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByText("Bu slug artıq başqa xəbərdədir")).toBeVisible();
});

test("admin: deleting a news article removes it from the list", async ({ page }) => {
  await loginAsAdmin(page);
  await gotoHydrated(page, "/admin/news/new");
  const title = "E2E Xəbər Silinəcək";
  await page.getByLabel(/^Başlıq \(AZ\)/).fill(title);
  await page.getByLabel(/^Qısa təsvir \(AZ\)/).fill("Q");
  await page.getByLabel(/^Mətn \(AZ\)/).fill("M");
  await page.getByLabel(/^Örtük şəkli/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/news\/[0-9a-f-]+\?saved=1/);
  const coverId = (await sql<{ id: string }[]>`select cover_id as id from news where title->>'az' = ${title}`)[0].id;

  await gotoHydrated(page, "/admin/news");
  await page.getByRole("row", { name: new RegExp(title) }).getByRole("button", { name: "Sil" }).click();
  await page.getByRole("button", { name: "Bəli, sil" }).click();
  await expect(page.getByRole("row", { name: new RegExp(title) })).toHaveCount(0);
  await expect.poll(() => exists(path.join(uploadDir, coverId))).toBe(false);
});
