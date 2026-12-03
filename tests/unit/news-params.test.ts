import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNewsListParams } from "../../src/features/news/params.ts";

test("parseNewsListParams: n rounds up to a multiple of 12, range 12–96, junk → 12", () => {
  assert.equal(parseNewsListParams({}).n, 12);
  assert.equal(parseNewsListParams({ n: "" }).n, 12);
  assert.equal(parseNewsListParams({ n: "abc" }).n, 12);
  assert.equal(parseNewsListParams({ n: "1" }).n, 12);
  assert.equal(parseNewsListParams({ n: "13" }).n, 24);
  assert.equal(parseNewsListParams({ n: "24" }).n, 24);
  assert.equal(parseNewsListParams({ n: "1000" }).n, 96);
  assert.equal(parseNewsListParams({ n: ["24", "48"] }).n, 24); // first value wins
});
