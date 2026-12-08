import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cabinetPath } from "@/i18n/routes";
import { mediaSrc } from "@/features/media/url";
import type { MediaRef } from "@/features/media/url";
import { deleteMyProduct } from "@/features/cabinet/product-actions";
import { DeleteModal } from "./delete-modal";

export type ProductListItem = { id: number; name: string; image: MediaRef | null };

/**
 * Figma kabinet məhsul kartı (563:17818, 282×297): şəkil 282×218, altında kod/ad, aşağıda əməliyyatlar.
 * İkon-only düymələr (563:17824) üçün hələ ixrac olunmuş Figma ikonu yoxdur (step 7 R4-dəki eyni qərar) —
 * mətn düymələri istifadə olunur. "Məhsul əlavə edin" kartı (563:17650) siyahının əvvəlində.
 */
export function ProductsList({ lang, items, t }: { lang: Locale; items: ProductListItem[]; t: Dictionary["cabinet"] }) {
  const base = cabinetPath("products", lang);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-sm text-gray-500">{t.products.limitNote}</p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <li>
          <a href={`${base}?form=yeni`} className="flex h-full min-h-[297px] flex-col items-center justify-center gap-4 rounded-[10px] border border-dashed border-gray-200 p-4 text-center hover:bg-gray-50">
            <span className="text-body-sm text-gray-700">{t.products.emptyAdd}</span>
            <span className="rounded-[4px] bg-brand-950 px-4 py-2 text-body-sm text-white">{t.products.add}</span>
          </a>
        </li>
        {items.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 rounded-[10px] bg-gray-50 p-3">
            <div className="aspect-[282/218] overflow-hidden rounded-[6px] bg-photo-placeholder">
              {p.image && (
                // eslint-disable-next-line @next/next/no-img-element -- own /media route, already resized variant
                <img src={mediaSrc(p.image, 320)} alt="" className="size-full object-cover" />
              )}
            </div>
            <div className="flex flex-col gap-0.5">
              <p className="text-caption-tight text-brand-500">{p.id}</p>
              <p className="truncate text-body-sm text-brand-950">{p.name}</p>
            </div>
            <div className="flex items-center gap-4">
              <a href={`${base}?form=redakte&id=${p.id}`} className="text-body-sm text-brand-700 underline hover:no-underline">
                {t.products.edit}
              </a>
              <DeleteModal
                label={t.gallery.delete}
                title={t.products.deleteTitle}
                confirmText={t.products.deleteConfirm}
                cancelLabel={t.products.cancel}
                deleteLabel={t.products.deleteTitle}
                closeLabel={t.products.close}
                action={deleteMyProduct}
                hidden={{ productId: String(p.id), lang }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
