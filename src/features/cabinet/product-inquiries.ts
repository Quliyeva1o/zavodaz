import "server-only";
import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { productInquiries } from "@/db/schema";
import type { Paged } from "@/features/factory/types";

export const PRODUCT_INQUIRIES_PAGE_SIZE = 10;

export type ProductInquiryRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  createdAt: Date;
  productId: number;
};

/** The factory's own, non-deleted product inquiries (docs/12 R3: no email — this list IS the notification). */
export async function getProductInquiries(factoryId: string, page: number): Promise<Paged<ProductInquiryRow>> {
  const where = and(eq(productInquiries.factoryId, factoryId), isNull(productInquiries.deletedAt));
  const offset = Math.max(0, page - 1) * PRODUCT_INQUIRIES_PAGE_SIZE;
  const [[{ n }], rows] = await Promise.all([
    db.select({ n: count() }).from(productInquiries).where(where),
    db
      .select({
        id: productInquiries.id,
        firstName: productInquiries.firstName,
        lastName: productInquiries.lastName,
        email: productInquiries.email,
        phone: productInquiries.phone,
        createdAt: productInquiries.createdAt,
        productId: productInquiries.productId,
      })
      .from(productInquiries)
      .where(where)
      .orderBy(desc(productInquiries.createdAt), desc(productInquiries.id))
      .limit(PRODUCT_INQUIRIES_PAGE_SIZE)
      .offset(offset),
  ]);
  return { items: rows, total: n, pageCount: Math.max(1, Math.ceil(n / PRODUCT_INQUIRIES_PAGE_SIZE)) };
}

/** Soft-deletes ("seçib sil") only the given factory's own inquiries; ids outside it are silently ignored. */
export async function deleteProductInquiries(factoryId: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await db.update(productInquiries).set({ deletedAt: new Date() }).where(and(inArray(productInquiries.id, ids), eq(productInquiries.factoryId, factoryId)));
}
