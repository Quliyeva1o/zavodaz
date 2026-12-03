import { expect, test, type Page } from "@playwright/test";
import { access, rm } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { gotoHydrated, loginAsAdmin, resetRateLimits } from "./db";

// R1: own rows only (news title / banner url prefixed "e2e-hb"). Tests run serially and build on each other
// (banners accumulate across tests, same as a real admin would add them one at a time) — order matters here.
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
const SAMPLE = "tests/fixtures/sample.jpg";
const TITLE = "E2E HB xəbəri";

const exists = (p: string) => access(p).then(() => true, () => false);
const section = (page: Page, figma: string) => page.locator(`[data-figma="${figma}"]`);

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  const news = await sql<{ coverId: string }[]>`select cover_id as "coverId" from news where title->>'az' = ${TITLE}`;
  const bannerRows = await sql<{ imageId: unknown }[]>`select image_id as "imageId" from banners where url like 'https://e2e-hb.test%'`;
  const mediaIds = new Set([...news.map((n) => n.coverId), ...bannerRows.flatMap((r) => Object.values(r.imageId as Record<string, string>).filter(Boolean))]);
  await sql`delete from news where title->>'az' = ${TITLE}`;
  await sql`delete from banners where url like 'https://e2e-hb.test%'`;
  for (const id of mediaIds) {
    await sql`delete from media where id = ${id}`;
    await rm(path.join(uploadDir, id), { recursive: true, force: true });
  }
  const now = Date.now();
  await sql`insert into cache_tags (tag, expired_at) values ('news', ${now}), ('banners', ${now}) on conflict (tag) do update set expired_at = excluded.expired_at`;
  await new Promise((r) => setTimeout(r, 3_500));
}

async function createNews(page: Page) {
  await gotoHydrated(page, "/admin/news/new");
  await page.getByLabel(/^Başlıq \(AZ\)/).fill(TITLE);
  await page.getByLabel(/^Qısa təsvir \(AZ\)/).fill("E2E qısa təsvir");
  await page.getByLabel(/^Mətn \(AZ\)/).fill("E2E mətn");
  await page.getByLabel(/^Dərc tarixi/).fill("2020-01-01T10:00");
  await page.getByLabel(/^Örtük şəkli/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/news\/[0-9a-f-]+\?saved=1/);
}

async function createBanner(page: Page, slot: string) {
  await gotoHydrated(page, "/admin/banners/new");
  await page.getByLabel("Yer (slot)").selectOption(slot);
  await page.getByLabel(/^Link/).fill(`https://e2e-hb.test/${slot}`);
  await page.getByLabel(/^Şəkil \(AZ\)/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toBeVisible();
  await page.getByRole("button", { name: "Yadda saxla" }).click();
  await expect(page).toHaveURL(/\/admin\/banners\/[0-9a-f-]+\?saved=1/);
}

test.describe.configure({ mode: "serial" });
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

test("no active banner anywhere: the footer slot renders nothing and does not break the layout", async ({ page }) => {
  await gotoHydrated(page, "/");
  await expect(section(page, "banner")).toHaveCount(0);
  await expect(page.locator("footer")).toBeVisible();
});

test("home: the news section appears with a published article; the footer banner shows on the home and the factory page", async ({ page }) => {
  test.setTimeout(60_000);
  await loginAsAdmin(page);
  await createNews(page);
  await createBanner(page, "footer");

  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHydrated(page, "/");
  await expect(section(page, "home-news")).toContainText(TITLE);
  await expect(page.getByRole("heading", { name: "Xəbərlər" })).toBeVisible();
  await expect(section(page, "banner").last()).toBeVisible();

  const factoryLink = await page.locator('a[href^="/fabrik/"]').first().getAttribute("href");
  test.skip(!factoryLink, "no published factory in this environment");
  await gotoHydrated(page, factoryLink!);
  await expect(section(page, "banner")).toHaveCount(1); // footer only, no sidebar banner seeded yet
});

test("home: the 3 extra slots render in order between Tövsiyə edilənlər and the type sections", async ({ page }) => {
  await loginAsAdmin(page);
  for (const slot of ["home-1", "home-2", "home-3"]) await createBanner(page, slot);

  await gotoHydrated(page, "/");
  const order = await page.evaluate(() => [...document.querySelectorAll("[data-figma]")].map((el) => el.getAttribute("data-figma")));
  const i1 = order.indexOf("home-recommended");
  const i2 = order.indexOf("home-zavod");
  expect(i1).toBeGreaterThan(-1);
  expect(i2).toBeGreaterThan(i1);
  // Exactly one "banner" node sits strictly between the two (home-1); home-2/3 appear later, between other sections.
  const between = order.slice(i1 + 1, i2).filter((f) => f === "banner");
  expect(between.length).toBe(1);
});

test("factory page: the sidebar banner (desktop only) and the shared footer banner both render when active", async ({ page }) => {
  await loginAsAdmin(page);
  await createBanner(page, "factory-sidebar");

  await gotoHydrated(page, "/");
  const factoryLink = await page.locator('a[href^="/fabrik/"]').first().getAttribute("href");
  test.skip(!factoryLink, "no published factory in this environment");

  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoHydrated(page, factoryLink!);
  await expect(section(page, "banner")).toHaveCount(2); // footer (from the earlier test) + sidebar

  await page.setViewportSize({ width: 390, height: 900 });
  await gotoHydrated(page, factoryLink!);
  // The sidebar banner stays in the DOM (`hidden lg:block`, CSS-only) but must not be visible below `lg`.
  await expect(page.locator('[data-figma="banner"]:visible')).toHaveCount(1);
});

test("cleanup leaves no orphan upload", async () => {
  const imageId = (await sql<{ imageId: { az: string } }[]>`select image_id as "imageId" from banners where url = 'https://e2e-hb.test/footer'`)[0].imageId.az;
  expect(await exists(path.join(uploadDir, imageId))).toBe(true);
  await cleanup();
  expect(await exists(path.join(uploadDir, imageId))).toBe(false);
});
