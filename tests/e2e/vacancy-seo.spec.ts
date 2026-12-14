import { expect, test } from "@playwright/test";
import postgres from "postgres";

// Addım 10 (spec §7.1, §7.3, §7.5): the vacancy detail page's title template, an expired vacancy's soft
// "Müddəti bitib" view (noindex, out of the sitemap) and the real 410 once 30 days have passed.
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const PREFIX = "e2e-vseo";

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  await sql`delete from factories where slug like ${PREFIX + "%"}`; // cascades vacancies; matches PREFIX itself too (no dash), not just its "-child" slugs
  await sql`delete from dict_cities where slug = ${PREFIX + "-city"}`;
}

/** Marks the tags expired in cache_tags; the server applies it on its next tag sync (3 s). */
async function invalidate(tags: string[]) {
  const now = Date.now();
  for (const tag of tags) {
    await sql`insert into cache_tags (tag, expired_at) values (${tag}, ${now}) on conflict (tag) do update set expired_at = excluded.expired_at`;
  }
  await new Promise((r) => setTimeout(r, 3_500));
}

let factoryId: string;
let draftFactoryId: string;
const OPEN = `${PREFIX}-open`;
const EXPIRED_RECENT = `${PREFIX}-expired-recent`;
const EXPIRED_OLD = `${PREFIX}-expired-old`;
const EXPIRED_OLD_DRAFT = `${PREFIX}-expired-old-draft`;
const EXPIRED_OLD_DRAFT_FACTORY = `${PREFIX}-expired-old-draftfactory`;

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1440, height: 900 } });

test.beforeAll(async () => {
  test.setTimeout(30_000);
  await cleanup();
  const [city] = await sql<{ id: number }[]>`
    insert into dict_cities (slug, name, sort) values (${PREFIX + "-city"}, ${sql.json({ az: "E2E VSEO şəhər", en: "E2E VSEO city", ru: "E2E VSEO город" })}, 9003)
    on conflict (slug) do update set slug = excluded.slug returning id`;
  const [f] = await sql<{ id: string }[]>`
    insert into factories (type, slug, name, status, verified, city_id)
    values ('zavod', ${PREFIX}, 'E2E VSEO Zavod', 'published', false, ${city.id}) returning id`;
  factoryId = f.id;
  const [df] = await sql<{ id: string }[]>`
    insert into factories (type, slug, name, status, verified, city_id)
    values ('zavod', ${PREFIX + "-draftfactory"}, 'E2E VSEO Qaralama Zavod', 'draft', false, ${city.id}) returning id`;
  draftFactoryId = df.id;
  await sql`
    insert into vacancies (factory_id, slug, title, status, published_at, expires_at, description, city_id) values
    (${factoryId}, ${OPEN}, 'E2E Açıq Vakansiya', 'published', now(), now() + interval '10 days', 'Təsvir', ${city.id}),
    (${factoryId}, ${EXPIRED_RECENT}, 'E2E Yaxında Bitmiş', 'published', now() - interval '20 days', now() - interval '5 days', 'Təsvir', ${city.id}),
    (${factoryId}, ${EXPIRED_OLD}, 'E2E Çoxdan Bitmiş', 'published', now() - interval '60 days', now() - interval '31 days', 'Təsvir', ${city.id}),
    (${factoryId}, ${EXPIRED_OLD_DRAFT}, 'E2E Qaralama Vakansiya', 'draft', now() - interval '60 days', now() - interval '31 days', 'Təsvir', ${city.id}),
    (${draftFactoryId}, ${EXPIRED_OLD_DRAFT_FACTORY}, 'E2E Qaralama Zavodun Vakansiyası', 'published', now() - interval '60 days', now() - interval '31 days', 'Təsvir', ${city.id})`;
  await invalidate(["factories", "dictionaries"]);
});

test.afterAll(async () => {
  await cleanup();
  await sql.end();
});

test("open vacancy: title is 'Vəzifə — Şirkət, Şəhər | Zavod.az' (spec §7.1), indexable, in the sitemap", async ({ page, request }) => {
  await page.goto(`/vakansiyalar/${OPEN}`);
  await expect(page).toHaveTitle("E2E Açıq Vakansiya — E2E VSEO Zavod, E2E VSEO şəhər | Zavod.az");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Müraciət et" })).toBeVisible();
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain(`/vakansiyalar/${OPEN}`);
  expect(xml).not.toContain(EXPIRED_RECENT);
  expect(xml).not.toContain(EXPIRED_OLD);
});

test("expired vacancy (under 30 days): 200, 'Müddəti bitib' shown instead of apply, noindex, out of the sitemap", async ({ page }) => {
  const res = await page.goto(`/vakansiyalar/${EXPIRED_RECENT}`);
  expect(res?.status()).toBe(200);
  await expect(page.getByText("Bu vakansiyanın müddəti bitib, artıq müraciət qəbul olunmur.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Müraciət et" })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
});

test("expired vacancy (30+ days): a real HTTP 410 with a plain-text explanation, not a blank body", async ({ request }) => {
  const res = await request.get(`/vakansiyalar/${EXPIRED_OLD}`, { maxRedirects: 0 });
  expect(res.status()).toBe(410);
  expect(await res.text()).toContain("Bu vakansiyanın müddəti bitib");
});

test("a non-public vacancy 30+ days past its expiry (draft, or its factory is draft) stays a soft 404, never 410", async ({ page }) => {
  for (const slug of [EXPIRED_OLD_DRAFT, EXPIRED_OLD_DRAFT_FACTORY]) {
    // Cache Components: a page's own notFound() commits status 200 before it can stream a real 404
    // (same as every other factory/catalog/vacancy "unknown slug" case) — the proxy's 410 must not override it.
    const res = await page.goto(`/vakansiyalar/${slug}`);
    expect(res?.status(), slug).toBe(200);
    await expect(page.getByRole("heading", { name: "Səhifə tapılmadı" }), slug).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first(), slug).toBeAttached();
  }
});
