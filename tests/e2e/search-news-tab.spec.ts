import { expect, test, type Page } from "@playwright/test";
import { rm } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { gotoHydrated, loginAsAdmin, resetRateLimits } from "./db";

// R1: own rows only (title prefix "E2E Snt").
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
const SAMPLE = "tests/fixtures/sample.jpg";

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  const rows = await sql<{ coverId: string }[]>`select cover_id as "coverId" from news where title->>'az' like 'E2E Snt%'`;
  await sql`delete from news where title->>'az' like 'E2E Snt%'`;
  for (const r of rows) {
    await sql`delete from media where id = ${r.coverId}`;
    await rm(path.join(uploadDir, r.coverId), { recursive: true, force: true });
  }
  const now = Date.now();
  await sql`insert into cache_tags (tag, expired_at) values ('news', ${now}) on conflict (tag) do update set expired_at = excluded.expired_at`;
  await new Promise((r) => setTimeout(r, 3_500));
}

async function createNews(page: Page, title: string, publishedAt: string | null) {
  await gotoHydrated(page, "/admin/news/new");
  await page.getByLabel(/^Başlıq \(AZ\)/).fill(title);
  await page.getByLabel(/^Qısa təsvir \(AZ\)/).fill("E2E axtarış üçün qısa təsvir");
  await page.getByLabel(/^Mətn \(AZ\)/).fill("Mətn.");
  if (publishedAt) await page.getByLabel(/^Dərc tarixi/).fill(publishedAt);
  await page.getByLabel(/^Örtük şəkli/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/news\/[0-9a-f-]+\?saved=1/);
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

test("search: the Xəbərlər tab finds a published article by title; a draft with the same word is not found, nor is an unrelated article", async ({ page }) => {
  await loginAsAdmin(page);
  await createNews(page, "E2E Snt Zqxriver sözü üzrə", "2020-01-01T10:00");
  await createNews(page, "E2E Snt Plain", "2020-01-01T10:00");
  await createNews(page, "E2E Snt Zqxriver Qaralama", null); // draft, same word — must not be found

  for (const [base, tab] of [
    ["/axtaris", "xeberler"],
    ["/en/search", "news"],
    ["/ru/poisk", "novosti"],
  ] as const) {
    await gotoHydrated(page, `${base}?q=zqxriver&tab=${tab}`);
    await expect(page.getByText("E2E Snt Zqxriver sözü üzrə", { exact: true })).toBeVisible();
    await expect(page.getByText("E2E Snt Zqxriver Qaralama")).toHaveCount(0);
    await expect(page.getByText("E2E Snt Plain")).toHaveCount(0);
  }
});

test("search: a query with only news matches defaults to the Xəbərlər tab", async ({ page }) => {
  await gotoHydrated(page, "/axtaris?q=zqxriver");
  await expect(page.getByRole("navigation", { name: "Axtarış bölmələri" }).getByRole("link", { name: "Xəbərlər", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByText("E2E Snt Zqxriver sözü üzrə", { exact: true })).toBeVisible();
});

test("search: no match shows the empty state, same as the other tabs", async ({ page }) => {
  await gotoHydrated(page, "/axtaris?q=e2e-snt-heckimtapmir&tab=xeberler");
  await expect(page.getByText("Axtarış nəticəsi tapılmadı")).toBeVisible();
});
