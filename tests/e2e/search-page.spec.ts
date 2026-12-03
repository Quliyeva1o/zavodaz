import { expect, test, type Page } from "@playwright/test";
import { clearSearchFixture, seedSearchFixture } from "./db";

test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(async () => {
  test.setTimeout(30_000);
  await seedSearchFixture();
});
test.afterAll(async () => {
  test.setTimeout(30_000);
  await clearSearchFixture();
});

const cards = (page: Page) => page.locator("main article");
const names = (page: Page) => cards(page).locator("h3").allTextContents();
const tabsNav = (page: Page) => page.getByRole("navigation", { name: "Axtarış bölmələri" });
const EMPTY = "Axtarış nəticəsi tapılmadı";
type Suggest = { items: { name: string; typeLabel: string; href: string }[] };

test("name hit: 200, h1, breadcrumb, default tab is the first type with results (Zavodlar)", async ({ page }) => {
  const res = await page.goto("/axtaris?q=zqxpage");
  expect(res?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("“zqxpage” sözü üzrə axtarış nəticəsi");
  await expect(page.getByRole("navigation", { name: "Naviqasiya" })).toContainText("Axtarış nəticəsi");
  await expect(page).toHaveTitle("“zqxpage” — axtarış | Zavod.az");
  expect(await names(page)).toEqual(["E2E Zqxpage Zavod"]);
  await expect(cards(page).first().getByRole("link")).toHaveAttribute("href", "/fabrik/e2e-sp-zavod");
  await expect(tabsNav(page).getByRole("link")).toHaveText(["Zavodlar", "Fabriklər", "Sexlər", "Emalatxanalar", "Kombinatlar", "Aqroparklar", "Xəbərlər"]);
  await expect(tabsNav(page).getByRole("link", { name: "Zavodlar" })).toHaveAttribute("aria-current", "page");
  await expect(tabsNav(page).getByRole("link", { name: "Sexlər" })).toHaveAttribute("href", "/axtaris?q=zqxpage&tab=sexler");
});

test("found by about text and by a published product name; the default tab skips empty types", async ({ page }) => {
  await page.goto("/axtaris?q=zqxpage&tab=fabrikler");
  expect(await names(page)).toEqual(["E2E Plain Fabrik"]); // about text
  await page.goto("/axtaris?q=zqxpage&tab=emalatxanalar");
  expect(await names(page)).toEqual(["E2E Plain Emalatxana"]); // product "Zqxpage Bolt"
  // "zqxonlyprod" exists only as a product of a fabrik: Zavodlar is empty, so Fabriklər is the default tab.
  await page.goto("/axtaris?q=zqxonlyprod");
  expect(await names(page)).toEqual(["E2E Plain Fabrik Two"]);
  await expect(tabsNav(page).getByRole("link", { name: "Fabriklər" })).toHaveAttribute("aria-current", "page");
});

test("tab links switch the list; a wrong tab falls back to the default", async ({ page }) => {
  await page.goto("/axtaris?q=zqxpage");
  await tabsNav(page).getByRole("link", { name: "Fabriklər" }).click();
  await expect(page).toHaveURL("/axtaris?q=zqxpage&tab=fabrikler");
  expect(await names(page)).toEqual(["E2E Plain Fabrik"]);
  await page.goto("/axtaris?q=zqxpage&tab=nonsense");
  expect(await names(page)).toEqual(["E2E Zqxpage Zavod"]);
});

test("Xəbərlər tab: a query with no matching news shows the empty state (the fixture factories are not news)", async ({ page }) => {
  await page.goto("/axtaris?q=zqxpage&tab=xeberler");
  await expect(page.getByText(EMPTY)).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
});

test("'Daha çox nəticəyə bax': 12 → 24 (+ anchor), no button once everything is shown", async ({ page }) => {
  await page.goto("/axtaris?q=zqxpage&tab=sexler");
  await expect(cards(page)).toHaveCount(12);
  const more = page.getByRole("link", { name: "Daha çox nəticəyə bax" });
  await expect(more).toHaveAttribute("href", "/axtaris?q=zqxpage&tab=sexler&n=24#n-13");
  await more.click();
  await expect(page).toHaveURL(/\/axtaris\?q=zqxpage&tab=sexler&n=24#n-13$/);
  await expect(cards(page)).toHaveCount(14);
  await expect(page.locator("#n-13")).toBeVisible();
  await expect(page.getByRole("link", { name: "Daha çox nəticəyə bax" })).toHaveCount(0);
  expect(await names(page)).not.toContain("E2E Zqxpage Hidden");
});

test("'Daha çox' works without JavaScript; n is clamped", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: "http://localhost:3100" });
  const page = await ctx.newPage();
  await page.goto("/axtaris?q=zqxpage&tab=sexler");
  await page.getByRole("link", { name: "Daha çox nəticəyə bax" }).click();
  await expect(cards(page)).toHaveCount(14);
  await page.goto("/axtaris?q=zqxpage&tab=sexler&n=99999");
  await expect(cards(page)).toHaveCount(14);
  await page.goto("/axtaris?q=zqxpage&tab=sexler&n=abc");
  await expect(cards(page)).toHaveCount(12);
  await ctx.close();
});

test("English and Russian: same data, own paths and labels", async ({ page }) => {
  await page.goto("/en/search?q=zqxpage&tab=workshops");
  await expect(page.locator("h1")).toHaveText("Search results for “zqxpage”");
  await expect(cards(page)).toHaveCount(12);
  await expect(cards(page).first().getByRole("link")).toHaveAttribute("href", /^\/en\/factory\/e2e-sp-sex-/);
  await expect(page.getByRole("link", { name: "Show more results" })).toHaveAttribute("href", "/en/search?q=zqxpage&tab=workshops&n=24#n-13");
  await page.goto("/ru/poisk?q=zqxonlyprod");
  expect(await names(page)).toEqual(["E2E Plain Fabrik Two"]);
  await expect(page.locator("h1")).toContainText("zqxonlyprod");
  await page.goto("/ru/poisk?q=zqxpage&tab=novosti");
  await expect(page.getByText("Ничего не найдено")).toBeVisible();
});

test("empty, short and unmatched queries show the empty state", async ({ page }) => {
  for (const url of ["/axtaris?q=zqxnothingfound", "/axtaris?q=a", "/axtaris?q=%20%20", "/axtaris"]) {
    const res = await page.goto(url);
    expect(res?.status()).toBe(200);
    await expect(page.getByText(EMPTY)).toBeVisible();
    await expect(cards(page)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Daha çox nəticəyə bax" })).toHaveCount(0);
  }
  await page.goto("/axtaris?q=a");
  await expect(tabsNav(page)).toBeVisible();
});

test("noindex, follow; no canonical; robots.txt does not close /axtaris", async ({ page, request }) => {
  await page.goto("/axtaris?q=zqxpage");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /follow/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).not.toMatch(/Disallow: \/axtaris/);
});

test("hostile query text is safe (tsquery syntax, quotes, markup)", async ({ page }) => {
  for (const q of ["zqxpage & | ! ( ) :*", "'; drop table factories; --", "<script>alert(1)</script>"]) {
    const res = await page.goto(`/axtaris?q=${encodeURIComponent(q)}`);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
  }
  await expect(page.locator("main script:not([type])")).toHaveCount(0);
});

test("GET /api/search/suggest: ≤ 6 items, localized type label, factory links, cache header, hidden stays out", async ({ request }) => {
  const res = await request.get("/api/search/suggest?q=zqxpage");
  expect(res.status()).toBe(200);
  expect(res.headers()["cache-control"]).toContain("max-age=60");
  const { items } = (await res.json()) as Suggest;
  expect(items.length).toBe(6);
  for (const it of items) expect(it.href).toMatch(/^\/fabrik\/e2e-sp-/);
  expect(items.map((i) => i.name)).not.toContain("E2E Zqxpage Hidden");

  const en = (await (await request.get("/api/search/suggest?q=zqxpage%20zavod&lang=en")).json()) as Suggest;
  expect(en.items[0]).toEqual({ name: "E2E Zqxpage Zavod", typeLabel: "Plant", href: "/en/factory/e2e-sp-zavod" }); // the exact match first, the trigram net may add more
  const ru = (await (await request.get("/api/search/suggest?q=zqxpage%20zavod&lang=ru")).json()) as Suggest;
  expect(ru.items[0].href).toBe("/ru/fabrika/e2e-sp-zavod");
  const bad = (await (await request.get("/api/search/suggest?q=zqxpage%20zavod&lang=xx")).json()) as Suggest;
  expect(bad.items[0]).toEqual({ name: "E2E Zqxpage Zavod", typeLabel: "Zavod", href: "/fabrik/e2e-sp-zavod" });
});

test("GET /api/search/suggest: short or missing q gives an empty list", async ({ request }) => {
  for (const url of ["/api/search/suggest?q=a", "/api/search/suggest", "/api/search/suggest?q=%20%20", `/api/search/suggest?q=${"x".repeat(500)}`]) {
    const res = await request.get(url);
    expect(res.status()).toBe(200);
    expect(((await res.json()) as Suggest).items).toEqual([]);
  }
});
