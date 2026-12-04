// Step 7: translated one-level sub-pages (`/kabinet/tenzimlemeler`, `/qeydiyyat/profil`) — the internal
// folder is named by the section's key, resolved through the same per-language reverse map pattern as
// factory tabs (routes.test.ts covers those).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cabinetPath, registerProfileHref, resolvePublicPath, switchLocalePath } from "../../src/i18n/routes.ts";

test("cabinet sub-page: public segment per language resolves to the internal (English) key", () => {
  assert.equal(cabinetPath("settings", "az"), "/kabinet/tenzimlemeler");
  assert.equal(cabinetPath("settings", "en"), "/en/cabinet/settings");
  assert.equal(cabinetPath("settings", "ru"), "/ru/lichnyj-kabinet/nastrojki");
  assert.deepEqual(resolvePublicPath("/kabinet/tenzimlemeler"), { kind: "rewrite", internal: "/az/cabinet/settings" });
  assert.deepEqual(resolvePublicPath("/en/cabinet/settings"), { kind: "rewrite", internal: "/en/cabinet/settings" });
  assert.deepEqual(resolvePublicPath("/ru/lichnyj-kabinet/nastrojki"), { kind: "rewrite", internal: "/ru/cabinet/settings" });
});

test("cabinet sub-page: wrong-language segment, too many segments, or an unknown section → notFound", () => {
  assert.deepEqual(resolvePublicPath("/kabinet/settings"), { kind: "notFound", locale: "az" });
  assert.deepEqual(resolvePublicPath("/kabinet/tenzimlemeler/x"), { kind: "notFound", locale: "az" });
  assert.deepEqual(resolvePublicPath("/kabinet"), { kind: "rewrite", internal: "/az/cabinet" });
});

test("register sub-page: the post-registration anket resolves per language, outside /kabinet", () => {
  assert.equal(registerProfileHref("az"), "/qeydiyyat/profil");
  assert.equal(registerProfileHref("en"), "/en/register/profile");
  assert.equal(registerProfileHref("ru"), "/ru/registraciya/profil");
  assert.deepEqual(resolvePublicPath("/qeydiyyat/profil"), { kind: "rewrite", internal: "/az/register/profile" });
  assert.deepEqual(resolvePublicPath("/en/register/profile"), { kind: "rewrite", internal: "/en/register/profile" });
  assert.deepEqual(resolvePublicPath("/ru/registraciya/profil"), { kind: "rewrite", internal: "/ru/register/profile" });
  assert.deepEqual(resolvePublicPath("/qeydiyyat/profile"), { kind: "notFound", locale: "az" });
});

test("switchLocalePath keeps the cabinet/register sub-page when changing language", () => {
  assert.equal(switchLocalePath("/kabinet/tenzimlemeler", "en"), "/en/cabinet/settings");
  assert.equal(switchLocalePath("/en/cabinet/settings", "ru"), "/ru/lichnyj-kabinet/nastrojki");
  assert.equal(switchLocalePath("/qeydiyyat/profil", "en"), "/en/register/profile");
  assert.equal(switchLocalePath("/en/register/profile", "ru"), "/ru/registraciya/profil");
});
