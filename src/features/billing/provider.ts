// Spec §9.5: a `PaymentProvider` seam so a later real gateway (redirect or hosted-fields widget — docs/13's
// iticket.az research note) drops in as a second adapter without the UI, DB shape or server actions above it
// changing. `handleCallback`/`verify` are unused by v1's manual adapter (nothing calls us back — the factory
// self-reports) but are part of the contract a real adapter will need.
import type { TariffCode } from "@/features/factories/admin";
import type { TariffPeriod } from "./tariff-change";

export type CheckoutRequest = {
  factoryId: string;
  planCode: TariffCode;
  period: TariffPeriod;
  /** docs/13 R3 — shown to the factory on the bank-transfer screen *before* it clicks "Ödənişi göndərdim"
   * (so it can be written in the transfer's "Təyinat" field), client-generated when that screen opens. The
   * manual adapter trusts and reuses it instead of minting its own after the fact. */
  reference: string;
};
export type CheckoutResult = { ok: true; paymentId: string; reference: string } | { ok: false; error: "invalidPlan" | "notFound" | "server" };

export interface PaymentProvider {
  /** Starts a payment for `req`. The manual adapter activates the tariff at once (docs/13 R2); a real
   * gateway adapter would instead open a checkout session/redirect and leave activation to `handleCallback`. */
  createCheckout(req: CheckoutRequest): Promise<CheckoutResult>;
  /** Provider webhook or redirect-return handling. The manual adapter has nothing to call it back, so it is omitted. */
  handleCallback?(payload: unknown): Promise<void>;
  /** Re-checks a payment against the provider's own record. The manual adapter has no such record. */
  verify?(paymentId: string): Promise<"approved" | "pending" | "failed">;
}
