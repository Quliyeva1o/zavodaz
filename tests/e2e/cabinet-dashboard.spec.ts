import { expect, test, type Page } from "@playwright/test";
import { access, rm } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import postgres from "postgres";
import { gotoHydrated, resetRateLimits } from "./db";

// Step 7 "Şəxsi kabinet" main page: cover/logo, gallery, certificates, promo video, PDF catalogues —
// all scoped to the signed-in factory's own row (no factoryId ever comes from the client).
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
const USERNAME = `e2e-dash-${Date.now()}`;
const PASSWORD = "Passw0rd1";
const SAMPLE = "tests/fixtures/sample.jpg";
const PDF = Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n");

const exists = (p: string) => access(p).then(() => true, () => false);

async function cleanup() {
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
  const rows = await sql<{ id: string }[]>`
    select media_id as id from factory_images where factory_id in (select id from factories where slug like 'e2e-dash-%')
    union select media_id from factory_certificates where factory_id in (select id from factories where slug like 'e2e-dash-%')
    union select media_id from factory_files where factory_id in (select id from factories where slug like 'e2e-dash-%')
    union select cover_id from factories where slug like 'e2e-dash-%' and cover_id is not null
    union select logo_id from factories where slug like 'e2e-dash-%' and logo_id is not null`;
  await sql`delete from factories where slug like ${"e2e-dash-%"}`; // cascades
  await sql`delete from users where username like ${"e2e-dash-%"}`;
  for (const r of rows) {
    await sql`delete from media where id = ${r.id}`;
    await rm(path.join(uploadDir, r.id), { recursive: true, force: true });
  }
}

test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeAll(cleanup);
test.afterAll(async () => {
  await cleanup();
  await sql.end();
});
test.afterEach(resetRateLimits);

// Figma repeats "Əlavə et" on all 4 cards, so the submit click is scoped to the form holding the file input.
async function pickAndAdd(page: Page, label: RegExp, submit: string, file: string | { name: string; mimeType: string; buffer: Buffer } = SAMPLE) {
  const form = page.locator("form", { has: page.getByLabel(label) });
  await form.getByLabel(label).setInputFiles(file);
  await expect(form.getByText("Fayl yükləndi")).toBeVisible();
  await form.getByRole("button", { name: submit }).click();
}

test.beforeAll(async () => {
  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const [user] = await sql<{ id: string }[]>`
    insert into users (role, username, name, password_hash, must_change_password, status)
    values ('factory', ${USERNAME}, 'E2E Dashboard', ${passwordHash}, false, 'active') returning id`;
  await sql`insert into factories (user_id, type, slug, name, status, profile_setup_done, youtube_url)
    values (${user.id}, 'fabrik', ${USERNAME}, 'E2E Dashboard Factory', 'draft', true, '')`;
});

test("cover/logo, gallery, certificates, video and PDF catalogues all save to my own factory", async ({ page }) => {
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(USERNAME);
  await page.getByLabel("Şifrə").fill(PASSWORD);
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page).toHaveURL(/\/kabinet$/);

  // Cover + logo
  await page.getByLabel(/^Örtük şəklini seç/).setInputFiles(SAMPLE);
  await expect(page.getByText("Fayl yükləndi")).toHaveCount(1);
  await page.getByLabel(/^Loqo/).setInputFiles(SAMPLE);
  await page.getByRole("button", { name: "Yadda saxla" }).first().click();
  await expect(page.getByRole("status").filter({ hasText: "Yadda saxlanıldı" }).first()).toBeVisible();
  const [factory] = await sql<{ cover_id: string | null; logo_id: string | null }[]>`select cover_id, logo_id from factories where slug = ${USERNAME}`;
  expect(factory.cover_id).not.toBeNull();
  expect(factory.logo_id).not.toBeNull();

  // Gallery: add one photo
  await pickAndAdd(page, /^Şəkillər/, "Əlavə et");
  await expect(page.getByText("Əlavə olundu").first()).toBeVisible();
  const images1 = await sql<{ media_id: string }[]>`select media_id from factory_images where factory_id in (select id from factories where slug = ${USERNAME})`;
  expect(images1.length).toBe(1);

  // Certificate: title + image
  await page.getByLabel("Sertifikatın adı").fill("ISO 9001");
  await pickAndAdd(page, /^Sertifikatlar/, "Əlavə et");
  await expect(page.getByText("ISO 9001")).toBeVisible();
  const [cert] = await sql<{ title: string }[]>`select title from factory_certificates where factory_id in (select id from factories where slug = ${USERNAME})`;
  expect(cert.title).toBe("ISO 9001");

  // Promo video
  const videoForm = page.locator("form", { has: page.getByLabel("Video (Youtube Linki)") });
  await videoForm.getByLabel("Video (Youtube Linki)").fill("https://youtu.be/dQw4w9WgXcQ");
  await expect(videoForm.getByLabel("Video (Youtube Linki)")).toHaveValue("https://youtu.be/dQw4w9WgXcQ");
  await videoForm.getByRole("button", { name: "Əlavə et" }).click();
  await expect(videoForm.getByRole("status").filter({ hasText: "Yadda saxlanıldı" })).toBeVisible();
  const [video] = await sql<{ youtube_url: string }[]>`select youtube_url from factories where slug = ${USERNAME}`;
  expect(video.youtube_url).toContain("dQw4w9WgXcQ");

  // PDF catalogue
  await page.getByLabel("Kataloqun adı").fill("Məhsul kataloqu 01");
  await pickAndAdd(page, /^Fayllar/, "Əlavə et", { name: "catalog.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(page.getByText("Məhsul kataloqu 01")).toBeVisible();
  const [file] = await sql<{ media_id: string }[]>`select media_id from factory_files where factory_id in (select id from factories where slug = ${USERNAME})`;
  expect(await exists(path.join(uploadDir, file.media_id, "file.pdf"))).toBe(true);

  // Now remove the certificate, gallery photo and PDF catalogue — each deletion is its own round trip.
  await page.getByRole("button", { name: "Sil: Məhsul kataloqu 01" }).click();
  await expect(page.getByText("Məhsul kataloqu 01")).toHaveCount(0);
  await page.getByRole("button", { name: "Sil: ISO 9001" }).click();
  await expect(page.getByText("ISO 9001")).toHaveCount(0);
  await page.getByRole("button", { name: /^Şəkil 1: sil/ }).click();
  await expect(page.getByRole("img", { name: "Şəkil 1" })).toHaveCount(0);
});

test("step 8: Məhsullar/Vakansiyalar are now real links; Tariflər/Statistika stay disabled", async ({ page }) => {
  await gotoHydrated(page, "/daxil-ol");
  await page.getByLabel("İstifadəçi adı").fill(USERNAME);
  await page.getByLabel("Şifrə").fill(PASSWORD);
  await page.getByRole("button", { name: "Daxil ol" }).click();
  await expect(page).toHaveURL(/\/kabinet$/);
  for (const label of ["Məhsullar", "Vakansiyalar"]) {
    await expect(page.getByRole("link", { name: label })).toBeVisible();
  }
  for (const label of ["Tariflər", "Statistika"]) {
    await expect(page.getByRole("link", { name: label })).toHaveCount(0);
    await expect(page.locator("nav [aria-disabled]", { hasText: label })).toBeVisible();
  }
});
