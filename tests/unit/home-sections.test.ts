import assert from "node:assert/strict";
import test from "node:test";
import { activeDot, CAROUSEL_MAX, dotCount, visibleTypes } from "../../src/features/home/sections.ts";

test("dotCount: one dot per two carousel cards, at most 10 cards (Figma: 10 cards, 5 dots)", () => {
  assert.equal(CAROUSEL_MAX, 10);
  assert.equal(dotCount(12), 5);
  assert.equal(dotCount(10), 5);
  assert.equal(dotCount(9), 5);
  assert.equal(dotCount(3), 2);
  assert.equal(dotCount(2), 1);
  assert.equal(dotCount(1), 1);
  assert.equal(dotCount(0), 0);
});

test("activeDot follows the scroll position, first dot at the start, last dot at the end", () => {
  assert.equal(activeDot(0, 500, 5), 0);
  assert.equal(activeDot(500, 500, 5), 4);
  assert.equal(activeDot(250, 500, 5), 2);
  assert.equal(activeDot(100, 500, 5), 1);
  assert.equal(activeDot(60, 500, 5), 0);
});

test("activeDot is safe without anything to scroll or with a single dot", () => {
  assert.equal(activeDot(0, 0, 5), 0);
  assert.equal(activeDot(10, -3, 5), 0);
  assert.equal(activeDot(300, 500, 1), 0);
  assert.equal(activeDot(900, 500, 5), 4); // overscroll bounce
  assert.equal(activeDot(-20, 500, 5), 0);
});

test("visibleTypes keeps the Figma order and drops the types without published factories", () => {
  const some = [{ id: "1" }] as never[];
  const byType = { zavod: some, fabrik: [], sex: some, emalatxana: [], kombinat: [], aqropark: some };
  assert.deepEqual(visibleTypes(byType), ["zavod", "sex", "aqropark"]);
  assert.deepEqual(visibleTypes({ zavod: [], fabrik: [], sex: [], emalatxana: [], kombinat: [], aqropark: [] }), []);
});
