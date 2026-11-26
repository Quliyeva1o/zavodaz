import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSearchParams } from "../../src/features/search/params.ts";
import { SEARCH_TABS, searchHref } from "../../src/i18n/routes.ts";

test("SEARCH_TABS: Figma order, news last", () => {
  assert.deepEqual([...SEARCH_TABS], ["zavod", "fabrik", "sex", "emalatxana", "kombinat", "aqropark", "news"]);
});

test("searchHref: localized path, encoded query, tab segment, n only above the first page", () => {
  assert.equal(searchHref("az", "agro trade"), "/axtaris?q=agro%20trade");
  assert.equal(searchHref("en", "Şəki", "fabrik"), "/en/search?q=%C5%9E%C9%99ki&tab=factories");
  assert.equal(searchHref("ru", "abc", "news", 24), "/ru/poisk?q=abc&tab=novosti&n=24");
  assert.equal(searchHref("az", "abc", "zavod", 12), "/axtaris?q=abc&tab=zavodlar");
  assert.equal(searchHref("az", "a&b=c#d"), "/axtaris?q=a%26b%3Dc%23d");
});

test("parseSearchParams: q is trimmed, cut to 100, first value wins", () => {
  assert.equal(parseSearchParams({ q: "  agro  " }, "az").q, "agro");
  assert.equal(parseSearchParams({ q: "x".repeat(150) }, "az").q.length, 100);
  assert.equal(parseSearchParams({ q: ["a", "b"] }, "az").q, "a");
  assert.equal(parseSearchParams({}, "az").q, "");
});

test("parseSearchParams: tab is the localized segment of the language, anything else is null", () => {
  assert.equal(parseSearchParams({ tab: "fabrikler" }, "az").tab, "fabrik");
  assert.equal(parseSearchParams({ tab: "factories" }, "en").tab, "fabrik");
  assert.equal(parseSearchParams({ tab: "novosti" }, "ru").tab, "news");
  assert.equal(parseSearchParams({ tab: "xeberler" }, "az").tab, "news");
  assert.equal(parseSearchParams({ tab: "factories" }, "az").tab, null);
  assert.equal(parseSearchParams({ tab: "fabrik" }, "az").tab, null);
  assert.equal(parseSearchParams({ tab: ["zavodlar", "sexler"] }, "az").tab, "zavod");
});

test("parseSearchParams: n rounds up to a multiple of 12, range 12–96, junk → 12", () => {
  const n = (v: string | string[] | undefined) => parseSearchParams({ n: v }, "az").n;
  assert.equal(n(undefined), 12);
  assert.equal(n("24"), 24);
  assert.equal(n("13"), 24);
  assert.equal(n("96"), 96);
  assert.equal(n("97"), 96);
  assert.equal(n("100000"), 96);
  assert.equal(n("0"), 12);
  assert.equal(n("-5"), 12);
  assert.equal(n("abc"), 12);
  assert.equal(n("1e3"), 12);
  assert.equal(n(""), 12);
  assert.equal(n(["36", "12"]), 36);
});
