import { test } from "node:test";
import assert from "node:assert/strict";
import { bannerRowToRaw, formatDate, parseBanner, parseDate } from "../../src/features/banners/admin.ts";

const RAW = { slot: "footer", url: "", activeFrom: "", activeTo: "", sort: "0" };

test("parseBanner: unknown slot is rejected", () => {
  const r = parseBanner({ ...RAW, slot: "not-a-slot" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errors.slot);
});

test("parseBanner: url must be absolute http(s), empty allowed", () => {
  assert.equal(parseBanner({ ...RAW, url: "" }).ok, true);
  assert.equal(parseBanner({ ...RAW, url: "https://example.com" }).ok, true);
  const bad = parseBanner({ ...RAW, url: "example.com" });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.match(bad.errors.url, /http/);
});

test("parseBanner: empty active_from/active_to → null (always on); an end before the start is rejected", () => {
  const always = parseBanner(RAW);
  assert.equal(always.ok, true);
  if (always.ok) {
    assert.equal(always.data.activeFrom, null);
    assert.equal(always.data.activeTo, null);
  }
  const backwards = parseBanner({ ...RAW, activeFrom: "2026-12-10", activeTo: "2026-12-01" });
  assert.equal(backwards.ok, false);
  if (!backwards.ok) assert.ok(backwards.errors.activeTo);
});

test("parseDate: start of day vs end of day in Baku time (UTC+4)", () => {
  const start = parseDate("2026-12-25");
  const end = parseDate("2026-12-25", true);
  assert.equal(start!.toISOString(), "2026-12-24T20:00:00.000Z");
  assert.equal(end!.toISOString(), "2026-12-25T19:59:59.999Z");
  assert.equal(parseDate(""), null);
  assert.equal(parseDate("not-a-date"), null);
});

test("parseDate: an overflowing calendar date (2026-02-30) is rejected, not silently rolled to March", () => {
  assert.equal(parseDate("2026-02-30"), null);
  assert.equal(parseDate("2026-02-30", true), null);
  assert.ok(parseDate("2026-02-28"));
});

test("formatDate / bannerRowToRaw round-trip", () => {
  const d = parseDate("2026-12-25");
  assert.equal(formatDate(d), "2026-12-25");
  assert.equal(formatDate(null), "");
  const raw = bannerRowToRaw({ slot: "home-1", url: "https://x", activeFrom: d, activeTo: null, sort: 3 });
  assert.equal(raw.activeFrom, "2026-12-25");
  assert.equal(raw.activeTo, "");
  assert.equal(raw.sort, "3");
});

test("parseBanner: sort must be an integer within range", () => {
  assert.equal(parseBanner({ ...RAW, sort: "1.5" }).ok, false);
  assert.equal(parseBanner({ ...RAW, sort: "abc" }).ok, false);
  assert.equal(parseBanner({ ...RAW, sort: "-5" }).ok, true);
});
