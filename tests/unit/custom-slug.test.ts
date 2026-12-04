import { test } from "node:test";
import assert from "node:assert/strict";
import { CUSTOM_SLUG_RE, customSlugMatcher, isReservedSlug, parseCustomSlug } from "../../src/features/cabinet/custom-slug.ts";

test("format: letters/digits/hyphen, 2-60 chars, cannot start with a hyphen", () => {
  assert.ok(CUSTOM_SLUG_RE.test("AgroTradeSupply"));
  assert.ok(CUSTOM_SLUG_RE.test("ab"));
  assert.ok(!CUSTOM_SLUG_RE.test("a"));
  assert.ok(!CUSTOM_SLUG_RE.test("-abc"));
  assert.ok(!CUSTOM_SLUG_RE.test("abc def"));
  assert.ok(!CUSTOM_SLUG_RE.test("a".repeat(61)));
});

test("reserved words block existing route segments, case-insensitively, in every language", () => {
  assert.ok(isReservedSlug("kataloq"));
  assert.ok(isReservedSlug("Fabrikler"));
  assert.ok(isReservedSlug("EN"));
  assert.ok(isReservedSlug("admin"));
  assert.ok(isReservedSlug("api"));
  assert.ok(!isReservedSlug("AgroTradeSupply"));
});

test("parseCustomSlug: empty clears, bad format / reserved word error, otherwise kept as typed", () => {
  assert.deepEqual(parseCustomSlug(""), { ok: true, slug: null });
  assert.deepEqual(parseCustomSlug("   "), { ok: true, slug: null });
  assert.deepEqual(parseCustomSlug("AgroTradeSupply"), { ok: true, slug: "AgroTradeSupply" });
  assert.equal(parseCustomSlug("a").ok, false);
  assert.equal(parseCustomSlug("kataloq").ok, false);
});

test("customSlugMatcher: whole single-segment path only, case-insensitive", () => {
  const map = new Map([["agrotradesupply", "/fabrik/agro-trade-supply"]]);
  assert.equal(customSlugMatcher(map, "/AgroTradeSupply"), "/fabrik/agro-trade-supply");
  assert.equal(customSlugMatcher(map, "/agrotradesupply"), "/fabrik/agro-trade-supply");
  assert.equal(customSlugMatcher(map, "/AgroTradeSupply/extra"), null);
  assert.equal(customSlugMatcher(map, "/unknown"), null);
});
