import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_PROFILE, parseProfile, type ProfileRaw } from "../../src/features/cabinet/profile-schema.ts";

const valid: ProfileRaw = {
  ...EMPTY_PROFILE,
  type: "fabrik",
  name: "Agro Trade Supply",
  about: "Lorem ipsum",
  equipmentText: "CNC, presses",
  industryId: "1",
  productTypeId: "1",
  productionModelIds: ["1"],
  employeeCount: "264",
  capacityText: "150 ton/gün",
  cityId: "1",
  address: "Sumqayıt",
  email: "info@agrotrade.com",
  phone: "+994 50 123 45 67",
  website: "https://agrotradesupply.com",
  youtubeUrl: "https://youtu.be/dQw4w9WgXcQ",
};

test("a fully filled form parses, type included (R1: editable)", () => {
  const r = parseProfile(valid);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.data.type, "fabrik");
    assert.deepEqual(r.data.productionModelIds, [1]);
  }
});

test("almost every field is required (Figma '*'), unlike the admin schema", () => {
  const r = parseProfile(EMPTY_PROFILE);
  assert.equal(r.ok, false);
  if (!r.ok) {
    for (const field of ["name", "about", "equipmentText", "industryId", "productTypeId", "employeeCount", "capacityText", "cityId", "address", "email", "phone", "website", "youtubeUrl"]) {
      assert.ok(field in r.errors, `${field} should be required`);
    }
  }
});

test("productionModelIds must be exactly one (Figma anket is a single select, not the admin's multi-select)", () => {
  const r = parseProfile({ ...valid, productionModelIds: [] });
  assert.equal(r.ok, false);
  const r2 = parseProfile({ ...valid, productionModelIds: ["1", "2"] });
  assert.equal(r2.ok, false);
});

test("socials and cooperation stay optional", () => {
  const r = parseProfile({ ...valid, cooperation: [], socials: { ...valid.socials } });
  assert.ok(r.ok);
});

test("an invalid YouTube link is rejected", () => {
  const r = parseProfile({ ...valid, youtubeUrl: "https://example.com/video" });
  assert.equal(r.ok, false);
});

test("an invalid social-media URL keys its error as social_<network> (ProfileForm looks it up that way, same convention as the admin schema)", () => {
  const r = parseProfile({ ...valid, socials: { ...valid.socials, instagram: "not-a-url" } });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.ok("social_instagram" in r.errors, "error should key as social_instagram, not socials");
    assert.ok(!("socials" in r.errors));
  }
});
