import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPublishedAt, newsRowToRaw, parseNews, parsePublishedAt } from "../../src/features/news/admin.ts";

const RAW = { slug: { az: "", en: "", ru: "" }, title: { az: "", en: "", ru: "" }, excerpt: { az: "", en: "", ru: "" }, body: { az: "", en: "", ru: "" }, videoUrl: "", factoryId: "", publishedAt: "" };

test("parseNews: AZ title/excerpt/body are required, EN/RU may stay empty", () => {
  const r = parseNews(RAW);
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.ok(r.errors["title.az"]);
    assert.ok(r.errors["excerpt.az"]);
    assert.ok(r.errors["body.az"]);
    assert.equal(r.errors["title.en"], undefined);
  }
});

test("parseNews: a filled AZ-only article parses, publishedAt empty = qaralama (null)", () => {
  const r = parseNews({ ...RAW, title: { ...RAW.title, az: "Başlıq" }, excerpt: { ...RAW.excerpt, az: "Qısa" }, body: { ...RAW.body, az: "Mətn" } });
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.data.title.az, "Başlıq");
    assert.equal(r.data.publishedAt, null);
    assert.equal(r.data.factoryId, null);
  }
});

test("parseNews: slug must be ascii-lowercase-dash, empty is allowed (auto-generated later)", () => {
  const good = parseNews({ ...RAW, slug: { az: "yeni-xeber", en: "", ru: "" }, title: { ...RAW.title, az: "B" }, excerpt: { ...RAW.excerpt, az: "Q" }, body: { ...RAW.body, az: "M" } });
  assert.equal(good.ok, true);
  const bad = parseNews({ ...RAW, slug: { az: "Böyük Hərf", en: "", ru: "" }, title: { ...RAW.title, az: "B" }, excerpt: { ...RAW.excerpt, az: "Q" }, body: { ...RAW.body, az: "M" } });
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.match(bad.errors["slug.az"], /kiçik latın hərfləri/);
});

test("parseNews: video_url must be a youtube.com/youtu.be link, empty allowed", () => {
  const base = { ...RAW, title: { ...RAW.title, az: "B" }, excerpt: { ...RAW.excerpt, az: "Q" }, body: { ...RAW.body, az: "M" } };
  assert.equal(parseNews({ ...base, videoUrl: "" }).ok, true);
  assert.equal(parseNews({ ...base, videoUrl: "https://www.youtube.com/watch?v=abc123" }).ok, true);
  assert.equal(parseNews({ ...base, videoUrl: "https://youtu.be/abc123" }).ok, true);
  assert.equal(parseNews({ ...base, videoUrl: "https://vimeo.com/123" }).ok, false);
});

test("parsePublishedAt / formatPublishedAt round-trip; empty / invalid → null", () => {
  assert.equal(parsePublishedAt(""), null);
  assert.equal(parsePublishedAt("not-a-date"), null);
  const d = parsePublishedAt("2026-12-25T10:30");
  assert.ok(d instanceof Date);
  assert.equal(formatPublishedAt(d), "2026-12-25T10:30");
  assert.equal(formatPublishedAt(null), "");
});

test("newsRowToRaw: maps a DB row (null factoryId/publishedAt) to form strings", () => {
  const raw = newsRowToRaw({
    slug: { az: "a", en: "b", ru: "c" },
    title: { az: "T", en: "", ru: "" },
    excerpt: { az: "E", en: "", ru: "" },
    body: { az: "B", en: "", ru: "" },
    videoUrl: "",
    factoryId: null,
    publishedAt: null,
  });
  assert.equal(raw.factoryId, "");
  assert.equal(raw.publishedAt, "");
  assert.equal(raw.slug.en, "b");
});
