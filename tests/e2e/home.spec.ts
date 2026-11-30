import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { dict } from "../../src/i18n/dictionaries";
import { clearSearchFixture, gotoHydrated, seedSearchFixture, withTypeUnpublished } from "./db";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(async () => {
  test.setTimeout(30_000);
  await seedSearchFixture(); // "zqxpage" factories (e2e-sp-): the suggestions below find only them
});
test.afterAll(async () => {
  test.setTimeout(30_000);
  await clearSearchFixture();
  await sql.end();
});
test.afterEach(async () => {
  await sql`delete from rate_limits`;
});

const TYPES = ["zavod", "fabrik", "sex", "emalatxana", "kombinat", "aqropark"] as const;
const section = (page: Page, figma: string) => page.locator(`[data-figma="${figma}"]`);

for (const [lang, path] of [
  ["az", "/"],
  ["en", "/en"],
  ["ru", "/ru"],
] as const) {
  test(`${lang}: one h1, the section headings in the Figma order, the tariffs`, async ({ page }) => {
    const t = dict(lang);
    await page.goto(path);
    await expect(page.locator("h1")).toHaveText(t.home.title);
    const expected = [t.recommended, ...TYPES.map((x) => t.factoryTypes[x]), t.home.tariffs];
    // the first h2 of every block of the page (the tariff plan names are h2 too, one level deeper)
    const headings = await page.locator("main > section").evaluateAll((els) => els.map((e) => e.querySelector("h2")?.textContent).filter(Boolean));
    // the last block is the contact section: its title is the admin-editable page title (a language without a translation shows the AZ one)
    expect(headings.slice(0, -1)).toEqual(expected);
    expect(headings.at(-1)).toBeTruthy();
    for (const name of expected) await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
    await expect(section(page, "home-tariffs").locator("article")).toHaveCount(3);
  });
}

test("a type card opens the type page", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("navigation", { name: dict("az").home.typeCards }).getByRole("link");
  await expect(cards).toHaveText(["Zavodlar", "Fabriklər", "Sexlər", "Emalatxanalar", "Kombinatlar", "Aqroparklar"]);
  await cards.nth(1).click();
  await expect(page).toHaveURL("/fabrikler");
  await page.goto("/en");
  await page.getByRole("navigation", { name: dict("en").home.typeCards }).getByRole("link", { name: "Workshops" }).click();
  await expect(page).toHaveURL("/en/workshops");
});

test("'Hamısına bax' opens the recommended page and the type page", async ({ page }) => {
  await page.goto("/");
  await section(page, "home-recommended").getByRole("link", { name: "Hamısına bax" }).click();
  await expect(page).toHaveURL("/kataloq/tovsiyye-edilenler");
  await page.goto("/");
  await section(page, "home-sex").getByRole("link", { name: "Hamısına bax" }).click();
  await expect(page).toHaveURL("/sexler");
});

test("a card opens its factory page; a section holds at most 12 cards", async ({ page }) => {
  await page.goto("/");
  const cards = section(page, "home-zavod").locator("article");
  expect(await cards.count()).toBeLessThanOrEqual(12);
  const link = cards.first().getByRole("link");
  const target = await link.getAttribute("href");
  expect(target).toMatch(/^\/fabrik\//);
  await link.click();
  await expect(page).toHaveURL(target!);
});

test("a type without published factories has no section", async ({ page }) => {
  test.setTimeout(60_000);
  await withTypeUnpublished("aqropark", async () => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2, name: "Aqroparklar", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: "Kombinatlar", exact: true })).toBeVisible();
    // the hero card of the type stays: it is a link to the (empty) catalog page
    await expect(page.getByRole("navigation", { name: dict("az").home.typeCards }).getByRole("link", { name: "Aqroparklar" })).toBeVisible();
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Aqroparklar", exact: true })).toBeVisible();
});

test.describe("hero search", () => {
  test("suggestions appear from 2 characters (at most 6), the keyboard selects and opens a factory", async ({ page }) => {
    await gotoHydrated(page, "/");
    const input = page.locator("#hero-search");
    await input.focus(); // the suggestions chunk is requested by the first focus
    await expect(input).toHaveAttribute("role", "combobox");
    await input.fill("z");
    await page.waitForTimeout(500);
    await expect(page.getByRole("option")).toHaveCount(0); // 1 character: nothing
    await input.fill("zqxpage");
    const options = page.getByRole("option");
    await expect(options.first()).toBeVisible();
    expect(await options.count()).toBeLessThanOrEqual(6);
    await expect(options.first()).toContainText("E2E Zqxpage");
    await expect(input).toHaveAttribute("aria-expanded", "true");
    await input.press("ArrowDown");
    await expect(options.first()).toHaveAttribute("aria-selected", "true");
    await expect(input).toHaveAttribute("aria-activedescendant", (await options.first().getAttribute("id"))!);
    await input.press("Escape");
    await expect(input).toHaveAttribute("aria-expanded", "false");
    await expect(options).toHaveCount(0); // the listbox is hidden
    await input.press("ArrowDown");
    await input.press("ArrowDown");
    await input.press("ArrowUp");
    await expect(options.first()).toHaveAttribute("aria-selected", "true");
    await input.press("Enter");
    await expect(page).toHaveURL(/\/fabrik\/e2e-sp-/);
  });

  test("a slow answer of an old query never replaces the newer one", async ({ page }) => {
    await page.route("**/api/search/suggest?q=zq&**", async (route) => {
      await new Promise((r) => setTimeout(r, 1200));
      await route.fulfill({ json: { items: [{ name: "STALE", typeLabel: "Zavod", href: "/fabrik/stale" }] } }).catch(() => {});
    });
    await gotoHydrated(page, "/");
    const input = page.locator("#hero-search");
    await input.focus();
    await input.pressSequentially("zq", { delay: 20 });
    await page.waitForTimeout(400); // the debounce has sent "zq"
    await input.pressSequentially("xpage", { delay: 20 });
    await expect(page.getByRole("option").first()).toContainText("Zqxpage");
    await page.waitForTimeout(1500);
    await expect(page.getByRole("option", { name: /STALE/ })).toHaveCount(0);
  });

  test("Enter without a selected suggestion submits the form to the search page", async ({ page }) => {
    await gotoHydrated(page, "/");
    const input = page.locator("#hero-search");
    await input.fill("zqxpage");
    await expect(page.getByRole("option").first()).toBeVisible();
    await input.press("Enter");
    await expect(page).toHaveURL("/axtaris?q=zqxpage");
    await expect(page.locator("h1")).toContainText("zqxpage");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("the form opens the search page", async ({ page }) => {
      await page.goto("/");
      await page.locator("#hero-search").fill("zqxpage");
      await page.getByRole("button", { name: "Axtar" }).click();
      await expect(page).toHaveURL("/axtaris?q=zqxpage");
      await expect(page.locator("main article h3").first()).toContainText("Zqxpage");
    });
  });
});

test.describe("mobile carousel", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("the cards scroll sideways, 10 of them, the dots follow", async ({ page }) => {
    await gotoHydrated(page, "/");
    const sec = section(page, "home-zavod");
    const track = sec.locator("#home-zavod-cards");
    const visible = await track.locator("article").evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent !== null).length);
    expect(visible).toBe(10);
    const dots = sec.locator("[data-dots] span");
    await expect(dots).toHaveCount(5);
    await expect(dots.nth(0)).toHaveClass(/bg-brand-500/);
    const m = await track.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
    expect(m.scroll).toBeGreaterThan(m.client);
    await track.evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
    await expect(dots.nth(4)).toHaveClass(/bg-brand-500/);
    await expect(dots.nth(0)).toHaveClass(/bg-brand-100/);
    // the page itself does not scroll sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test("the contact form works on the home page", async ({ page }) => {
  const email = `e2e-home-${Date.now()}@test.az`;
  await gotoHydrated(page, "/");
  await page.getByLabel("Adınız", { exact: true }).fill("Aysel");
  await page.getByLabel("Soyadınız").fill("Məmmədova");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Nömrə").fill("+994 50 123 45 67");
  await page.getByRole("combobox", { name: "Mövzu" }).click();
  await page.getByRole("option", { name: "Reklam" }).click();
  await page.getByLabel("Mesajınız").fill("Ana səhifədən göndərilən müraciət.");
  await page.waitForTimeout(3100); // anti-bot timer
  await page.getByRole("button", { name: "Müraciət et" }).click();
  await expect(page.getByRole("dialog")).toContainText("Qəbul olundu!");
  const rows = await sql`select topic_id, first_name from contact_messages where email = ${email}`;
  expect(rows).toEqual([{ topic_id: "advertising", first_name: "Aysel" }]);
});

test("JSON-LD: WebSite with the SearchAction of the language, Organization", async ({ page }) => {
  for (const [path, search] of [
    ["/", "/axtaris"],
    ["/en", "/en/search"],
    ["/ru", "/ru/poisk"],
  ] as const) {
    await page.goto(path);
    const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((s) => JSON.parse(s));
    const site = blocks.find((b) => b["@type"] === "WebSite");
    expect(site.potentialAction["@type"]).toBe("SearchAction");
    expect(site.potentialAction.target.urlTemplate).toMatch(new RegExp(`^https?://[^/]+${search}\\?q=\\{search_term_string\\}$`));
    expect(site.potentialAction["query-input"]).toBe("required name=search_term_string");
    const org = blocks.find((b) => b["@type"] === "Organization");
    expect(org.name).toBe("Zavod.az");
    expect(org.logo).toMatch(/\/brand\/logo-header@3x\.webp$/);
    expect(org.sameAs.length).toBeGreaterThan(0);
  }
});

test("metadata: title, description, canonical and hreflang", async ({ page }) => {
  await page.goto("/en");
  await expect(page).toHaveTitle("Zavod.az — Industrial platform of Azerbaijan");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", dict("en").home.description);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en$/);
  await expect(page.locator('link[rel="alternate"][hreflang="ru"]')).toHaveAttribute("href", /\/ru$/);
});

for (const width of [1024, 1100, 1280]) {
  test(`no sideways overflow at ${width}px: home, search, factory page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/axtaris?q=zqxpage", "/fabrik/e2e-sp-zavod"]) {
      await page.goto(path);
      const m = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      expect(m.scroll, `${path} at ${width}`).toBeLessThanOrEqual(m.client);
    }
  });
}
