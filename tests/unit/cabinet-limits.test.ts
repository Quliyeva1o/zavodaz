import { test } from "node:test";
import assert from "node:assert/strict";
import { withinLimit } from "../../src/features/cabinet/limit-check.ts";

test("withinLimit: null limit (tariff_plans.limits) is always unlimited", () => {
  assert.deepEqual(withinLimit(null, 0), { ok: true });
  assert.deepEqual(withinLimit(null, 1_000_000), { ok: true });
});

test("withinLimit: boundary — a new row is allowed only strictly under the limit", () => {
  assert.deepEqual(withinLimit(1, 0), { ok: true }); // free tariff, no products yet
  assert.deepEqual(withinLimit(1, 1), { ok: false, limit: 1 }); // 1 already used → the 2nd is blocked (Figma 563:17835)
  assert.deepEqual(withinLimit(3, 2), { ok: true });
  assert.deepEqual(withinLimit(3, 3), { ok: false, limit: 3 });
  assert.deepEqual(withinLimit(0, 0), { ok: false, limit: 0 }); // a 0 limit never allows a first row
});
