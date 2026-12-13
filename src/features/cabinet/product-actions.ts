"use server";

// Self-service product CRUD — the admin pattern (app/admin/(panel)/factories/[id]/actions.ts, products
// section), scoped to the signed-in factory's own row instead of a path parameter. `factoryId` is never
// taken from the client: it is looked up from the session every time. New products are published
// immediately (docs/12 R5) — the status field is not exposed to the factory.
import { and, asc, count, eq, max, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { products, productImages } from "@/db/schema";
import { FACTORIES_TAG, factoryTag, invalidateTags } from "@/lib/cache/tags";
import { hasLocale, type Locale } from "@/i18n/config";
import { cabinetPath } from "@/i18n/routes";
import { uploadUsable } from "@/features/factory/admin-content-db";
import { MAX_PRODUCT_IMAGES, moveItem, parseProduct, type ProductRaw } from "@/features/factory/content-admin";
import { deleteImage } from "@/features/media/store";
import type { ContentState } from "./content-actions";
import { checkProductLimit } from "./limits";
import { myFactoryId } from "./queries";

export type ProductFormState = { ok?: boolean; error?: string; errors?: Record<string, string>; values?: ProductRaw } | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PRODUCT_ID = /^[1-9]\d{0,15}$/;
const UPLOAD_GONE = "Yüklənmiş fayl tapılmadı, faylı yenidən seçin";

const str = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};
const uuidOf = (form: FormData, key: string) => (UUID.test(str(form, key)) ? str(form, key) : null);
const productIdOf = (form: FormData) => (PRODUCT_ID.test(str(form, "productId")) ? Number(str(form, "productId")) : null);
const langOf = (form: FormData): Locale => {
  const lang = str(form, "lang");
  return hasLocale(lang) ? lang : "az";
};

const productBelongs = async (factoryId: string, productId: number) => {
  const [p] = await db.select({ id: products.id }).from(products).where(and(eq(products.id, productId), eq(products.factoryId, factoryId)));
  return !!p;
};

async function dropMedia(ids: string[]) {
  await Promise.all(
    ids.map(async (id) => {
      try {
        await deleteImage(id);
      } catch (e) {
        console.error("cabinet product: could not delete media", id, e);
      }
    }),
  );
}

/** Create (limit-checked, docs/12 R6: the number is read live by checkProductLimit, never hardcoded here) or edit. */
export async function saveMyProduct(_prev: ProductFormState, form: FormData): Promise<ProductFormState> {
  const factoryId = await myFactoryId();
  if (!factoryId) return { error: "Zavod tapılmadı" };
  const values: ProductRaw = { name: str(form, "name"), description: str(form, "description"), status: "published" };
  const idRaw = str(form, "productId");
  const productId = idRaw === "" ? null : productIdOf(form);
  if (idRaw !== "" && productId === null) return { error: "Məhsul tapılmadı", values };
  const parsed = parseProduct(values);
  if (!parsed.ok) return { errors: parsed.errors, values };
  const row = { name: parsed.data.name, slug: parsed.data.slug, description: parsed.data.description, status: parsed.data.status };
  const lang = langOf(form);

  if (productId === null) {
    const limit = await checkProductLimit(factoryId);
    // The list page re-checks the same limit and shows the modal (docs/12 R6) — this only catches the
    // race where the limit changed between opening the form and submitting it.
    if (!limit.ok) redirect(`${cabinetPath("products", lang)}?form=yeni`);
    const [created] = await db.insert(products).values({ ...row, factoryId }).returning({ id: products.id });
    await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);
    redirect(`${cabinetPath("products", lang)}?form=redakte&id=${created.id}&saved=1`);
  }
  // The edit form always submits status "published" (it has no status field), but a row the tariff limit
  // hid (`hidden_by_limit`) must stay hidden until `reconcileContentLimits` restores it — otherwise a
  // plain edit-and-save would silently republish it past the limit (review finding #2). `CASE` keeps this
  // atomic: no separate read-then-branch that a concurrent reconcile could race.
  const updated = await db
    .update(products)
    .set({ ...row, status: sql`case when ${products.hiddenByLimit} then ${products.status} else ${row.status} end` })
    .where(and(eq(products.id, productId), eq(products.factoryId, factoryId)))
    .returning({ id: products.id });
  if (updated.length === 0) return { error: "Məhsul tapılmadı", values };
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);
  return { ok: true, values: { name: row.name, description: row.description, status: row.status } };
}

export async function deleteMyProduct(form: FormData): Promise<void> {
  const factoryId = await myFactoryId();
  const productId = productIdOf(form);
  const lang = langOf(form);
  if (!factoryId || productId === null) return;
  const mediaIds = await db.transaction(async (tx) => {
    const images = await tx.select({ mediaId: productImages.mediaId }).from(productImages).where(eq(productImages.productId, productId));
    const deleted = await tx.delete(products).where(and(eq(products.id, productId), eq(products.factoryId, factoryId))).returning({ id: products.id });
    return deleted.length === 0 ? null : images.map((i) => i.mediaId);
  });
  if (mediaIds === null) return;
  await dropMedia(mediaIds);
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);
  redirect(`${cabinetPath("products", lang)}?deleted=1`);
}

export async function addMyProductImage(_prev: ContentState, form: FormData): Promise<ContentState> {
  const factoryId = await myFactoryId();
  const productId = productIdOf(form);
  const mediaId = uuidOf(form, "mediaId");
  if (!factoryId || productId === null) return { error: "Məhsul tapılmadı" };
  if (!mediaId) return { error: UPLOAD_GONE };
  const error = await db.transaction(async (tx) => {
    const [p] = await tx.select({ id: products.id }).from(products).where(and(eq(products.id, productId), eq(products.factoryId, factoryId))).for("update");
    if (!p) return "Məhsul tapılmadı";
    const [{ n, top }] = await tx.select({ n: count(), top: max(productImages.sort) }).from(productImages).where(eq(productImages.productId, productId));
    if (n >= MAX_PRODUCT_IMAGES) return `Ən çox ${MAX_PRODUCT_IMAGES} şəkil əlavə etmək olar`;
    if (!(await uploadUsable(mediaId, "image", tx))) return UPLOAD_GONE;
    await tx.insert(productImages).values({ productId, mediaId, sort: (top ?? -1) + 1 });
    return null;
  });
  if (error) {
    if (error !== UPLOAD_GONE) await dropMedia([mediaId]);
    return { error };
  }
  await invalidateTags([factoryTag(factoryId)]);
  return { ok: true };
}

export async function deleteMyProductImage(form: FormData): Promise<void> {
  const factoryId = await myFactoryId();
  const productId = productIdOf(form);
  const mediaId = uuidOf(form, "mediaId");
  if (!factoryId || productId === null || !mediaId || !(await productBelongs(factoryId, productId))) return;
  const deleted = await db.delete(productImages).where(and(eq(productImages.productId, productId), eq(productImages.mediaId, mediaId))).returning({ id: productImages.mediaId });
  if (deleted.length === 0) return;
  await dropMedia([mediaId]);
  await invalidateTags([factoryTag(factoryId)]);
}

export async function moveMyProductImage(form: FormData): Promise<void> {
  const factoryId = await myFactoryId();
  const productId = productIdOf(form);
  const mediaId = uuidOf(form, "mediaId");
  const dir = str(form, "dir");
  if (!factoryId || productId === null || !mediaId || (dir !== "up" && dir !== "down")) return;
  await db.transaction(async (tx) => {
    const [p] = await tx.select({ id: products.id }).from(products).where(and(eq(products.id, productId), eq(products.factoryId, factoryId))).for("update");
    if (!p) return;
    const rows = await tx.select({ mediaId: productImages.mediaId }).from(productImages).where(eq(productImages.productId, productId)).orderBy(asc(productImages.sort), asc(productImages.mediaId));
    const order = moveItem(
      rows.map((r) => r.mediaId),
      mediaId,
      dir,
    );
    for (const [sort, id] of order.entries()) {
      await tx.update(productImages).set({ sort }).where(and(eq(productImages.productId, productId), eq(productImages.mediaId, id)));
    }
  });
  await invalidateTags([factoryTag(factoryId)]);
}
