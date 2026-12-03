import { test } from "node:test";
import assert from "node:assert/strict";
import { generateResetCode, hashCode } from "../../src/lib/auth/codes.ts";

test("generateResetCode: həmişə 4 rəqəm, aparıcı sıfır saxlanılır", () => {
  for (let i = 0; i < 200; i++) {
    const code = generateResetCode();
    assert.match(code, /^\d{4}$/);
  }
});

test("generateResetCode: aparıcı sıfırlı kodlar da üzə çıxır (praktiki olaraq)", () => {
  const codes = Array.from({ length: 500 }, () => generateResetCode());
  assert.ok(codes.some((c) => c.startsWith("0")));
});

test("hashCode: eyni kod eyni hash, fərqli kod fərqli hash", () => {
  assert.equal(hashCode("0493"), hashCode("0493"));
  assert.notEqual(hashCode("0493"), hashCode("0494"));
});
