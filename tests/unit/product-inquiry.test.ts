import { test } from "node:test";
import assert from "node:assert/strict";
import { parseProductInquiryForm } from "../../src/features/products/inquiry.ts";

const form = (fields: Partial<Record<"firstName" | "lastName" | "email" | "phone", string>>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ firstName: "Aygün", lastName: "Əhmədova", email: "aygun@example.com", phone: "+994501234567", ...fields })) {
    f.set(k, v);
  }
  return f;
};

test("parseProductInquiryForm: valid input round-trips", () => {
  const parsed = parseProductInquiryForm(form({}));
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.data, { firstName: "Aygün", lastName: "Əhmədova", email: "aygun@example.com", phone: "+994501234567" });
});

test("parseProductInquiryForm: each field is required, email/phone validated", () => {
  for (const key of ["firstName", "lastName", "email", "phone"] as const) {
    const parsed = parseProductInquiryForm(form({ [key]: "" }));
    assert.equal(parsed.ok, false, key);
    if (!parsed.ok) assert.equal(parsed.errors[key], "required", key);
  }
  const badEmail = parseProductInquiryForm(form({ email: "not-an-email" }));
  assert.equal(badEmail.ok, false);
  if (!badEmail.ok) assert.equal(badEmail.errors.email, "email");
});
