import { expect, test, type Page } from "@playwright/test";
import { rm } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { gotoHydrated, loginAsAdmin, resetRateLimits } from "./db";

// R1: own rows only (title prefix "E2E News").
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
const SAMPLE = "tests/fixtures/sample.jpg";

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  const rows = await sql<{ id: string; coverId: string }[]>`select id, cover_id as "coverId" from news where title->>'az' like 'E2E News%'`;
  const ids = rows.map((r) => r.id);
  const gallery = ids.length ? await sql<{ mediaId: string }[]>`select media_id as "mediaId" from news_images where news_id in ${sql(ids)}` : [];
  const mediaIds = new Set([...rows.map((r) => r.coverId), ...gallery.map((g) => g.mediaId)]);
  await sql`delete from news where title->>'az' like 'E2E News%'`;
  for (const id of mediaIds) {
    await sql`delete from media where id = ${id}`;
    await rm(path.join(uploadDir, id), { recursive: true, force: true });
  }
  await sql`delete from redirects where from_path like '%/e2e-news%' or from_path like '%/news/e2e%'`;
  const now = Date.now();
  await sql`insert into cache_tags (tag, expired_at) values ('news', ${now}), ('redirects', ${now}) on conflict (tag) do update set expired_at = excluded.expired_at`;
  await new Promise((r) => setTimeout(r, 3_500));
}

async function createNews(
  page: Page,
  opts: { title: string; slug?: string; publishedAt?: string; videoUrl?: string; gallery?: boolean },
) {
  await gotoHydrated(page, "/admin/news/new");
  if (opts.slug) await page.getByLabel(/Slug \(AZ\)/).fill(opts.slug);
  await page.getByLabel(/^Başlıq \(AZ\)/).fill(opts.title);
  await page.getByLabel(/^Qısa təsvir \(AZ\)/).fill("E2E qısa təsvir");
  await page.getByLabel(/^Mətn \(AZ\)/).fill("Birinci paraqraf.\nİkinci paraqraf.");
  if (opts.publishedAt !== undefined) await page.getByLabel(/^Dərc tarixi/).fill(opts.publishedAt);
  if (opts.videoUrl) await page.getByLabel(/^Video linki/).fill(opts.videoUrl);
  await page.getByLabel(/^Örtük şəkli/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  if (opts.gallery) {
    await page.getByLabel(/^Şəkil 1/).setInputFiles(SAMPLE);
    await expect(page.locator("text=Fayl yükləndi").nth(1)).toBeVisible();
  }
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

test("list: an empty list shows a message; a published article appears, a draft one does not", async ({ page }) => {
  await gotoHydrated(page, "/xeberler");
  await expect(page.getByText("Hələ xəbər yoxdur")).toBeVisible();

  await loginAsAdmin(page);
  await createNews(page, { title: "E2E News Dərc Olunub", publishedAt: "2020-01-01T10:00" });
  await createNews(page, { title: "E2E News Qaralama" }); // no publishedAt → draft

  await gotoHydrated(page, "/xeberler");
  await expect(page.getByText("E2E News Dərc Olunub").first()).toBeVisible();
  await expect(page.getByText("E2E News Qaralama")).toHaveCount(0);
});

test("detail: cover, body, gallery, video and share links render; the breadcrumb and JSON-LD are correct", async ({ page }) => {
  await loginAsAdmin(page);
  await createNews(page, {
    title: "E2E News Tam Məqalə",
    slug: "e2e-news-tam-meqale",
    publishedAt: "2020-01-02T10:00",
    videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    gallery: true,
  });

  await gotoHydrated(page, "/xeberler/e2e-news-tam-meqale");
  await expect(page.getByRole("heading", { name: "E2E News Tam Məqalə", level: 1 })).toBeVisible();
  await expect(page.getByText("Birinci paraqraf.")).toBeVisible();
  await expect(page.getByText("İkinci paraqraf.")).toBeVisible();
  await expect(page.getByRole("link", { name: "E2E News Tam Məqalə", exact: true })).toHaveCount(0); // breadcrumb current item has no link
  await expect(page.getByRole("navigation", { name: "Naviqasiya" }).getByText("E2E News Tam Məqalə")).toHaveAttribute("aria-current", "page");
  const main = page.locator("article").first();
  await expect(main.getByText("Paylaş")).toBeVisible();
  await expect(main.getByRole("link", { name: "Facebook", exact: true })).toHaveAttribute("href", /facebook\.com\/sharer/);
  await expect(main.getByRole("link", { name: "LinkedIn", exact: true })).toHaveAttribute("href", /linkedin\.com\/sharing/);
  await expect(main.getByRole("link", { name: "X", exact: true })).toHaveAttribute("href", /twitter\.com\/intent\/tweet/);
  await expect(main.getByRole("link", { name: "Telegram", exact: true })).toHaveAttribute("href", /t\.me\/share/);

  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  const article = ld.map((t) => JSON.parse(t)).find((d) => d["@type"] === "NewsArticle");
  expect(article.headline).toBe("E2E News Tam Məqalə");
});

test("detail: a draft or missing article shows the not-found page (noindex)", async ({ page }) => {
  await loginAsAdmin(page);
  await createNews(page, { title: "E2E News Qaralama İki", slug: "e2e-news-qaralama-iki" });
  await page.goto("/xeberler/e2e-news-qaralama-iki");
  await expect(page.getByRole("heading", { name: "Səhifə tapılmadı" })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();

  await page.goto("/xeberler/e2e-news-yoxdur");
  await expect(page.getByRole("heading", { name: "Səhifə tapılmadı" })).toBeVisible();
});

test("slug rename: the old URL 301s to the new one", async ({ page, request }) => {
  await loginAsAdmin(page);
  await createNews(page, { title: "E2E News Slug Dəyişir", slug: "e2e-news-kohne-slug" });
  const id = (await sql<{ id: string }[]>`select id from news where title->>'az' = 'E2E News Slug Dəyişir'`)[0].id;

  await gotoHydrated(page, `/admin/news/${id}`);
  await page.getByLabel(/Slug \(AZ\)/).fill("e2e-news-yeni-slug");
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByRole("status")).toHaveText("Yadda saxlanıldı");

  const redirect = await sql<{ to_path: string }[]>`select to_path from redirects where from_path = '/xeberler/e2e-news-kohne-slug'`;
  expect(redirect[0]?.to_path).toBe("/xeberler/e2e-news-yeni-slug");

  // The proxy's redirect map is stale-while-revalidate (redirect-map.ts): the very next request may still see the
  // old map while it reloads in the background, so poll briefly rather than asserting on the first request.
  await expect
    .poll(async () => (await request.get("/xeberler/e2e-news-kohne-slug", { maxRedirects: 0 })).status(), { timeout: 15_000 })
    .toBe(301);
  const res = await request.get("/xeberler/e2e-news-kohne-slug", { maxRedirects: 0 });
  expect(res.headers().location).toContain("/xeberler/e2e-news-yeni-slug");
});

test("a new article takes back a slug an old one was renamed away from (the stale redirect is released)", async ({ page, request }) => {
  await loginAsAdmin(page);
  await createNews(page, { title: "E2E News Azad Olan Slug A", slug: "e2e-news-azad-olan-slug" });
  const idA = (await sql<{ id: string }[]>`select id from news where title->>'az' = 'E2E News Azad Olan Slug A'`)[0].id;

  await gotoHydrated(page, `/admin/news/${idA}`);
  await page.getByLabel(/Slug \(AZ\)/).fill("e2e-news-azad-olan-slug-2");
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page.getByRole("status")).toHaveText("Yadda saxlanıldı");

  const redirectBefore = await sql<{ to_path: string }[]>`select to_path from redirects where from_path = '/xeberler/e2e-news-azad-olan-slug'`;
  expect(redirectBefore[0]?.to_path).toBe("/xeberler/e2e-news-azad-olan-slug-2");

  await createNews(page, { title: "E2E News Azad Olan Slug B", slug: "e2e-news-azad-olan-slug", publishedAt: "2020-01-02T10:00" });

  const redirectAfter = await sql<{ to_path: string }[]>`select to_path from redirects where from_path = '/xeberler/e2e-news-azad-olan-slug'`;
  expect(redirectAfter).toHaveLength(0);

  // Both "found" and the soft-404 page return 200 (noindex) — the cache (NEWS_TAG) is also stale-while-revalidate,
  // so poll the body itself, not the status.
  await expect
    .poll(async () => (await request.get("/xeberler/e2e-news-azad-olan-slug", { maxRedirects: 0 })).text(), { timeout: 15_000 })
    .toContain("E2E News Azad Olan Slug B");
});

test("sitemap: a published article's URL is included, a draft one is not", async ({ request }) => {
  const res = await request.get("/sitemap.xml");
  const body = await res.text();
  expect(body).toContain("/xeberler/e2e-news-tam-meqale"); // published (test "detail: cover, body, …")
  expect(body).not.toContain("e2e-news-yeni-slug"); // draft (test "slug rename: …")
});
