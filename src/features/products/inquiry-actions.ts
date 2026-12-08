"use server";

// Public "Məhsula müraciət" form (spec §9.3 dizayner əlavəsi): no file upload (docs/12, features/products/
// inquiry.ts), so — unlike the vacancy CV application — a plain Server Action is fine (well under Next's
// default 1 MB action body limit).
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { factories, products, productInquiries } from "@/db/schema";
import { isPaidTariff } from "@/features/catalog/types";
import { spamCheck } from "@/features/contact/spam";
import { clientIpHash } from "@/lib/client-ip";
import { consumeAttempt } from "@/lib/rate-limit";
import { parseProductInquiryForm, PRODUCT_INQUIRY_FIELDS } from "./inquiry";

export type ProductInquiryState =
  | { ok: true }
  | { ok: false; errors?: Record<string, string>; values?: Record<string, string>; formError?: "rateLimited" | "server" | "notReady" | "unavailable" }
  | undefined;

const LIMIT = 5; // per IP per hour — same cap as the contact form and the vacancy application
const WINDOW_SEC = 60 * 60;

export async function submitProductInquiry(_prev: ProductInquiryState, form: FormData): Promise<ProductInquiryState> {
  // Spam traps first, same as the contact form: a caught bot gets a fake success, never told it was caught.
  const spam = spamCheck(form);
  if (spam === "bot") return { ok: true };
  if (spam === "notReady") return { ok: false, formError: "notReady", values: Object.fromEntries(PRODUCT_INQUIRY_FIELDS.map((k) => [k, String(form.get(k) ?? "")])) };

  const productId = Number(form.get("productId"));
  if (!Number.isSafeInteger(productId) || productId <= 0) return { ok: false, formError: "unavailable" };

  const [row] = await db
    .select({ productId: products.id, factoryId: products.factoryId, tariffCode: factories.tariffCode })
    .from(products)
    .innerJoin(factories, eq(factories.id, products.factoryId))
    .where(and(eq(products.id, productId), eq(products.status, "published"), eq(factories.status, "published")));
  // The CTA is only active for a paid tariff (R2) — re-checked here, since a disabled button is a client hint, not a guard.
  if (!row || !isPaidTariff(row.tariffCode)) return { ok: false, formError: "unavailable" };

  const ipHash = await clientIpHash();
  if (!(await consumeAttempt(`product-inquiry:${ipHash}`, LIMIT, WINDOW_SEC))) return { ok: false, formError: "rateLimited" };

  const parsed = parseProductInquiryForm(form);
  if (!parsed.ok) return { ok: false, errors: parsed.errors, values: parsed.values };

  await db.insert(productInquiries).values({ productId: row.productId, factoryId: row.factoryId, ...parsed.data });
  // No email (docs/12 R3): the kabinet "Müraciətlər" list IS the notification, like tap.az.
  return { ok: true };
}
