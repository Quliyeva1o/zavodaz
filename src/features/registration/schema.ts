import { z } from "zod";
import { FACTORY_TYPES } from "@/features/catalog/types";

export const REGISTRATION_FIELDS = ["factoryType", "factoryName", "firstName", "lastName", "email", "phone"] as const;

// Error messages are dictionary keys (t.auth.register.errors[key]); the form translates them.
const line = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "required")
    .max(max, "required")
    .regex(/^[^\r\n]*$/, "required"); // single-line (name/phone go into the notification email)

export const registrationSchema = z.object({
  factoryType: z.enum(FACTORY_TYPES, { error: "typeRequired" }),
  factoryName: line(200),
  firstName: line(60),
  lastName: line(60),
  email: z.string().trim().toLowerCase().min(1, "required").max(200, "required").pipe(z.email("email")),
  phone: z.string().trim().min(1, "required").regex(/^\+?[\d ()-]{9,20}$/, "phone"),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;

export function parseRegistrationForm(form: FormData) {
  const raw = Object.fromEntries(REGISTRATION_FIELDS.map((k) => [k, String(form.get(k) ?? "")])) as Record<string, string>;
  const parsed = registrationSchema.safeParse(raw);
  if (parsed.success) return { ok: true as const, data: parsed.data };
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  return { ok: false as const, errors, values: raw };
}
