import { test } from "node:test";
import assert from "node:assert/strict";
import { parseApplicationForm } from "../../src/features/vacancies/application.ts";

const form = (fields: Partial<Record<"firstName" | "lastName" | "email" | "phone", string>>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ firstName: "Aygün", lastName: "Əhmədova", email: "aygun@example.com", phone: "+994501234567", ...fields })) {
    f.set(k, v);
  }
  return f;
};

test("parseApplicationForm: valid input round-trips", () => {
  const parsed = parseApplicationForm(form({}));
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.data, { firstName: "Aygün", lastName: "Əhmədova", email: "aygun@example.com", phone: "+994501234567" });
});

test("parseApplicationForm: each field is required", () => {
  for (const key of ["firstName", "lastName", "email", "phone"] as const) {
    const parsed = parseApplicationForm(form({ [key]: "" }));
    assert.equal(parsed.ok, false, key);
    if (!parsed.ok) assert.equal(parsed.errors[key], "required", key);
  }
});

test("parseApplicationForm: email and phone are validated, names reject CR/LF (email-injection guard)", () => {
  const badEmail = parseApplicationForm(form({ email: "not-an-email" }));
  assert.equal(badEmail.ok, false);
  if (!badEmail.ok) assert.equal(badEmail.errors.email, "email");

  const badPhone = parseApplicationForm(form({ phone: "abc" }));
  assert.equal(badPhone.ok, false);
  if (!badPhone.ok) assert.equal(badPhone.errors.phone, "phone");

  const badName = parseApplicationForm(form({ firstName: "Aygün\nBcc: evil@example.com" }));
  assert.equal(badName.ok, false);
  if (!badName.ok) assert.equal(badName.errors.firstName, "invalid");
});
