import { z } from "zod";
import { emailField, nameLine, phoneField } from "@/lib/applicant-fields";

// No CV field (docs/12 R4): the kabinet "Müraciətlər" table and the Figma mobile form both agree there is
// none — the desktop "Pop up" instance showing a CV section is a stale override from reusing the vacancy
// application's component (it even still says "100Mb", the vacancy copy's old placeholder number).
export const PRODUCT_INQUIRY_FIELDS = ["firstName", "lastName", "email", "phone"] as const;

export const productInquirySchema = z.object({
  firstName: nameLine(60),
  lastName: nameLine(60),
  email: emailField,
  phone: phoneField,
});

export type ProductInquiryInput = z.infer<typeof productInquirySchema>;

export function parseProductInquiryForm(form: FormData) {
  const raw = Object.fromEntries(PRODUCT_INQUIRY_FIELDS.map((k) => [k, String(form.get(k) ?? "")])) as Record<string, string>;
  const parsed = productInquirySchema.safeParse(raw);
  if (parsed.success) return { ok: true as const, data: parsed.data };
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  return { ok: false as const, errors, values: raw };
}
