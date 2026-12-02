import { test } from "node:test";
import assert from "node:assert/strict";
import { azNormalize, normalizeQuery, searchTokens, toPrefixTsQuery } from "../../src/features/search/normalize.ts";

test("azNormalize: 15 Azərbaycan hərfinin hamısı", () => {
  const pairs: [string, string][] = [
    ["Ə", "e"], ["ə", "e"], ["I", "i"], ["ı", "i"], ["İ", "i"], ["Ö", "o"], ["ö", "o"], ["Ü", "u"], ["ü", "u"],
    ["Ğ", "g"], ["ğ", "g"], ["Ş", "s"], ["ş", "s"], ["Ç", "c"], ["ç", "c"],
  ];
  for (const [from, to] of pairs) assert.equal(azNormalize(from), to, from);
  assert.equal(azNormalize("Şəki Ağdaş ÇAY İŞÇİ"), "seki agdas cay isci");
});

test("azNormalize: İ nöqtəli i-yə (i̇) çevrilmir", () => {
  assert.equal(azNormalize("İ").length, 1);
  assert.equal(azNormalize("İSTANBUL"), "istanbul");
});

test("azNormalize: Kiril kiçilir, rəqəm və lazımsız simvol toxunulmaz qalır", () => {
  assert.equal(azNormalize("ЗАВОД Москва"), "завод москва");
  assert.equal(azNormalize("ABC-123 №5"), "abc-123 №5");
});

test("searchTokens: söz ayırma, normallaşdırma, 6 söz limiti", () => {
  assert.deepEqual(searchTokens("  Agro   Trade, Supply! "), ["agro", "trade", "supply"]);
  assert.deepEqual(searchTokens("Şəki-ipək 2026"), ["seki", "ipek", "2026"]);
  assert.deepEqual(searchTokens("aa bb cc dd ee ff gg hh"), ["aa", "bb", "cc", "dd", "ee", "ff"]);
  assert.deepEqual(searchTokens("   "), []);
  assert.deepEqual(searchTokens("!!! ---"), []);
});

test("searchTokens: 1 hərfli sözlər atılır (`e:*` kimi prefiks GIN indeksinin çoxunu açır)", () => {
  assert.deepEqual(searchTokens("a b c d e f"), []);
  assert.deepEqual(searchTokens("a bb c dd"), ["bb", "dd"]);
});

test("searchTokens: sorğu 100 simvola kəsilir", () => {
  const long = `${"a".repeat(100)}bbb ccc`;
  assert.deepEqual(searchTokens(long), ["a".repeat(100)]);
});

test("toPrefixTsQuery: söz:* prefiksləri & ilə birləşir", () => {
  assert.equal(toPrefixTsQuery("agro trade"), "agro:* & trade:*");
  assert.equal(toPrefixTsQuery("Şəki"), "seki:*");
});

test("toPrefixTsQuery: tsquery sintaksisi istifadəçi mətnindən keçmir", () => {
  const q = toPrefixTsQuery("aa&bb | !cc (dd) ee:* ff' g\\hh <-> ii")!;
  assert.ok(q);
  assert.equal(q, "aa:* & bb:* & cc:* & dd:* & ee:* & ff:*");
  const stripped = q.replace(/:\*/g, "").replace(/ & /g, " ");
  assert.doesNotMatch(stripped, /[&|!():*'\<>-]/);
  assert.equal(toPrefixTsQuery("\\"), null);
});

test("toPrefixTsQuery: söz yoxdursa null", () => {
  assert.equal(toPrefixTsQuery(""), null);
  assert.equal(toPrefixTsQuery("  &|!():*'\ "), null);
});

test("normalizeQuery: sözlər tək boşluqla, 2 simvoldan qısa → boş sətir", () => {
  assert.equal(normalizeQuery("  Agro   TRADE "), "agro trade");
  assert.equal(normalizeQuery("a"), "");
  assert.equal(normalizeQuery("ab"), "ab");
  assert.equal(normalizeQuery("!"), "");
});
