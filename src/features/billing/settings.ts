// Admin-editable bank transfer details (docs/13 R4): shown to a factory on the "Ödənişi göndərdim" screen
// instead of a card form (docs/13 R3 — card data never touches our own site). No real account is known yet
// (no merchant agreement), so the defaults are an obvious placeholder until an admin fills the real ones in.

export type BillingSettings = { bankName: string; accountHolder: string; iban: string; note: string };

export const defaultBillingSettings: BillingSettings = {
  bankName: "Bank adı hələ doldurulmayıb",
  accountHolder: "Hesab sahibinin adı hələ doldurulmayıb",
  iban: "AZ00 XXXX XXXX XXXX XXXX XXXX XXXX",
  note: "",
};

const isPlainString = (v: unknown): v is string => typeof v === "string";

/** Stored JSON → settings; anything malformed falls back to the defaults as a whole (logged). */
export function mergeBillingSettings(stored: unknown): BillingSettings {
  if (!stored || typeof stored !== "object") return defaultBillingSettings;
  const s = stored as Partial<BillingSettings>;
  const ok = isPlainString(s.bankName) && isPlainString(s.accountHolder) && isPlainString(s.iban) && isPlainString(s.note);
  if (!ok) {
    console.error("billing settings: stored value is invalid, using defaults");
    return defaultBillingSettings;
  }
  return { bankName: s.bankName!, accountHolder: s.accountHolder!, iban: s.iban!, note: s.note! };
}
