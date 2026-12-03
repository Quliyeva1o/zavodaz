import { test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { generateTempPassword, hashPassword } from "../../src/lib/auth/password.ts";

test("generateTempPassword: 10 simvol, qarışdırıla bilən hərf/rəqəmlər yoxdur", () => {
  for (let i = 0; i < 50; i++) {
    const p = generateTempPassword();
    assert.equal(p.length, 10);
    assert.match(p, /^[23456789A-HJ-NP-Za-km-z]+$/);
  }
});

test("generateTempPassword: hər çağırış fərqlidir (praktiki olaraq)", () => {
  const seen = new Set(Array.from({ length: 20 }, () => generateTempPassword()));
  assert.equal(seen.size, 20);
});

test("hashPassword: bcrypt ilə yoxlana bilən hash qaytarır", async () => {
  const hash = await hashPassword("super-secret-8");
  assert.ok(await bcrypt.compare("super-secret-8", hash));
  assert.ok(!(await bcrypt.compare("yanlis-sifre", hash)));
});
