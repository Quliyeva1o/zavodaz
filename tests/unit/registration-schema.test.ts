import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRegistrationForm } from "../../src/features/registration/schema.ts";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const valid = { factoryType: "fabrik", factoryName: "Agro Trade Supply", firstName: "Aysel", lastName: "Məmmədova", email: "a@b.az", phone: "+994 50 123 45 67" };

test("valid registration form parses and trims", () => {
  const r = parseRegistrationForm(form({ ...valid, factoryName: "  Agro Trade Supply  " }));
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.data.factoryName, "Agro Trade Supply");
});

test("errors are dictionary keys per field", () => {
  const r = parseRegistrationForm(form({ ...valid, factoryType: "garage", email: "x", phone: "12", factoryName: "" }));
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.errors.factoryType, "typeRequired");
    assert.equal(r.errors.email, "email");
    assert.equal(r.errors.phone, "phone");
    assert.equal(r.errors.factoryName, "required");
  }
});

test("missing fields default to required", () => {
  const r = parseRegistrationForm(new FormData());
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.errors.firstName, "required");
    assert.equal(r.errors.lastName, "required");
  }
});
