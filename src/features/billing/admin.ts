import type { BillingSettings } from "./settings";

export type BillingRaw = BillingSettings;

export function rawFromSettings(s: BillingSettings): BillingRaw {
  return { ...s };
}

export function rawFromForm(form: FormData): BillingRaw {
  const get = (k: string) => String(form.get(k) ?? "");
  return { bankName: get("bankName"), accountHolder: get("accountHolder"), iban: get("iban"), note: get("note") };
}

const MAX = { bankName: 120, accountHolder: 120, iban: 60, note: 500 };

export function parseBillingSettings(raw: BillingRaw): { ok: true; data: BillingSettings } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const data = { bankName: raw.bankName.trim(), accountHolder: raw.accountHolder.trim(), iban: raw.iban.trim(), note: raw.note.trim() };
  if (!data.bankName) errors.bankName = "Bank adı məcburidir";
  if (!data.accountHolder) errors.accountHolder = "Hesab sahibinin adı məcburidir";
  if (!data.iban) errors.iban = "IBAN məcburidir";
  for (const [key, max] of Object.entries(MAX) as [keyof BillingSettings, number][]) {
    if (data[key].length > max) errors[key] = `Ən çox ${max} simvol`;
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data };
}
