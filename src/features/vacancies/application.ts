import { z } from "zod";
import { emailField, nameLine, phoneField } from "@/lib/applicant-fields";

export const APPLICATION_FIELDS = ["firstName", "lastName", "email", "phone"] as const;

export const applicationSchema = z.object({
  firstName: nameLine(60),
  lastName: nameLine(60),
  email: emailField,
  phone: phoneField,
});

export type ApplicationInput = z.infer<typeof applicationSchema>;

export function parseApplicationForm(form: FormData) {
  const raw = Object.fromEntries(APPLICATION_FIELDS.map((k) => [k, String(form.get(k) ?? "")])) as Record<string, string>;
  const parsed = applicationSchema.safeParse(raw);
  if (parsed.success) return { ok: true as const, data: parsed.data };
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  return { ok: false as const, errors, values: raw };
}
