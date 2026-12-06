"use client";

import { useActionState, useId, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { MAX_PRODUCT_DESCRIPTION, MAX_PRODUCT_IMAGES, type ProductRaw } from "@/features/factory/content-admin";
import { addMyProductImage, deleteMyProductImage, moveMyProductImage, saveMyProduct, type ProductFormState } from "@/features/cabinet/product-actions";
import type { MediaRef } from "@/features/media/url";
import { ImageGrid } from "./image-grid";
import { CabinetUploadForm } from "./upload-form";

const input = "h-10 w-full rounded-[4px] border border-gray-200 bg-white px-3 text-body-md focus:border-brand-700 focus:outline-none";
const textarea = "w-full rounded-[4px] border border-gray-200 bg-white px-3 py-2 text-body-md focus:border-brand-700 focus:outline-none";

function Fields({ v, e, t }: { v: ProductRaw; e: Record<string, string>; t: Dictionary["cabinet"]["products"] }) {
  const id = useId();
  const [length, setLength] = useState(v.description.length);
  const err = (k: string) => (e[k] ? <span id={`${id}-${k}`} className="text-caption text-red-700">{e[k]}</span> : null);
  const aria = (k: string) => ({ "aria-invalid": !!e[k], "aria-describedby": e[k] ? `${id}-${k}` : undefined });
  return (
    <>
      <div className="flex flex-col gap-1.5 text-body-sm">
        <label htmlFor={`${id}-name`}>{t.nameField}</label>
        <input id={`${id}-name`} name="name" defaultValue={v.name} maxLength={120} {...aria("name")} className={input} />
        <span className="text-caption text-gray-500">{t.nameHint}</span>
        {err("name")}
      </div>
      <div className="flex flex-col gap-1.5 text-body-sm">
        <span className="flex justify-between gap-2">
          <label htmlFor={`${id}-description`}>{t.descriptionField}</label>
          <span className="text-gray-500">
            {length}/{MAX_PRODUCT_DESCRIPTION}
          </span>
        </span>
        <textarea
          id={`${id}-description`}
          name="description"
          defaultValue={v.description}
          maxLength={MAX_PRODUCT_DESCRIPTION}
          rows={5}
          onChange={(ev) => setLength(ev.target.value.length)}
          {...aria("description")}
          className={textarea}
        />
        {err("description")}
      </div>
    </>
  );
}

/**
 * Yeni məhsul (Figma 563:18020) / Məhsulu tənzimlə (563:18826): ad + təsvir (0/400) + şəkillər (max 6,
 * yalnız redaktədə — yeni məhsul əvvəlcə yaradılmalıdır ki, `productId` olsun, admin-in öz axını kimi).
 */
export function ProductForm({
  lang,
  productId,
  initial,
  images,
  saved = false,
  t,
}: {
  lang: Locale;
  productId: number | null;
  initial: ProductRaw;
  images: MediaRef[];
  saved?: boolean;
  t: Dictionary["cabinet"];
}) {
  const [state, action, pending] = useActionState(async (prev: ProductFormState, form: FormData): Promise<ProductFormState> => {
    return saveMyProduct(prev, form);
  }, undefined);
  const v = state?.values ?? initial;
  const ok = state ? state.ok : saved;

  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="flex max-w-xl flex-col gap-4 rounded-[10px] bg-white p-6">
        <input type="hidden" name="lang" value={lang} />
        {productId !== null && <input type="hidden" name="productId" value={productId} />}
        <Fields v={v} e={state?.errors ?? {}} t={t.products} />
        <div className="flex items-center gap-4">
          <button type="submit" disabled={pending} className="h-10 rounded-[4px] bg-brand-950 px-6 text-body-md text-white disabled:opacity-60">
            {t.profile.save}
          </button>
          {ok && !pending && <p role="status" className="text-body-sm text-green-600">{t.profile.saved}</p>}
          {state?.error && <p role="alert" className="text-body-sm text-red-700">{state.error}</p>}
        </div>
      </form>

      {productId !== null && (
        <section className="flex flex-col gap-4 rounded-[10px] bg-white p-6">
          <h2 className="text-subtitle-1-medium text-brand-950">{t.products.imagesField}</h2>
          <ImageGrid items={images} max={MAX_PRODUCT_IMAGES} onMove={withProduct(moveMyProductImage, productId)} onDelete={withProduct(deleteMyProductImage, productId)} hint={t.profile.imagesHint} t={t.gallery} />
          {images.length < MAX_PRODUCT_IMAGES && (
            <CabinetUploadForm action={addWithProduct(addMyProductImage, productId)} fileLabel={t.products.imagesField} submitLabel={images.length > 0 ? t.main.addAnother : t.main.add} t={t} />
          )}
        </section>
      )}
    </div>
  );
}

/** The grid/upload actions take no productId of their own (admin's take it from the path) — this adds it as a hidden field. */
function withProduct(fn: (form: FormData) => Promise<void>, productId: number) {
  return (form: FormData) => {
    form.set("productId", String(productId));
    return fn(form);
  };
}
function addWithProduct<S>(fn: (prev: S, form: FormData) => Promise<S>, productId: number) {
  return (prev: S, form: FormData) => {
    form.set("productId", String(productId));
    return fn(prev, form);
  };
}
