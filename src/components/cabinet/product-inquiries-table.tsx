"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cabinetPath, productHref } from "@/i18n/routes";
import { Pagination } from "@/components/catalog/pagination";
import type { ProductInquiryRow } from "@/features/cabinet/product-inquiries";
import { deleteMyProductInquiries } from "@/features/cabinet/product-inquiry-actions";
import type { Paged } from "@/features/factory/types";

/**
 * Figma "Şəxsi kabinet/Məhsullara müraciət" (1249:55200) + "Məhsulları seçib silmək" (1249:53903, seçim halı):
 * Ad Soyad / E-mail / Telefon / Məhsulun kodu, səhifələmə "1 2 3 … 10". CV sütunu yoxdur (R4 of docs/12 —
 * forma fayl yükləməsi tələb etmir), vakansiya cədvəlindən fərqli, seçib-silmə naxışı EYNİdir.
 */
export function ProductInquiriesTable({
  lang,
  factorySlug,
  currentPage,
  page,
  t,
}: {
  lang: Locale;
  factorySlug: string;
  currentPage: number;
  page: Paged<ProductInquiryRow>;
  t: Dictionary["cabinet"]["products"]["inquiries"];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (page.items.length === 0) return <p className="text-body-sm text-gray-500">{t.empty}</p>;
  const base = `${cabinetPath("products", lang)}?tab=inquiries`;

  return (
    <div className="flex flex-col gap-4">
      <form action={deleteMyProductInquiries} className="flex flex-col gap-3">
        <input type="hidden" name="lang" value={lang} />
        {selected.size > 0 && (
          <button type="submit" className="self-start text-body-sm text-red-700 underline hover:no-underline">
            {t.deleteSelected} ({selected.size})
          </button>
        )}
        <table className="w-full overflow-hidden rounded-[10px] bg-white text-left text-body-md">
          <thead className="text-body-sm text-gray-500">
            <tr>
              <th className="p-3" aria-hidden />
              <th className="p-3">{t.name}</th>
              <th className="p-3">{t.email}</th>
              <th className="p-3">{t.phone}</th>
              <th className="p-3">{t.product}</th>
            </tr>
          </thead>
          <tbody>
            {page.items.map((row) => (
              <tr key={row.id} className="border-t border-gray-100">
                <td className="p-3">
                  <input type="checkbox" name="id" value={row.id} checked={selected.has(row.id)} onChange={() => toggle(row.id)} aria-label={`${row.firstName} ${row.lastName}`} />
                </td>
                <td className="p-3">
                  {row.firstName} {row.lastName}
                </td>
                <td className="p-3">{row.email}</td>
                <td className="p-3">{row.phone}</td>
                <td className="p-3">
                  <a href={productHref(factorySlug, { id: row.productId, slug: "" }, lang)} className="text-brand-700 underline hover:no-underline">
                    {row.productId}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </form>
      <Pagination current={currentPage} count={page.pageCount} hrefFor={(n) => `${base}&page=${n}`} label={t.pager} lang={lang} />
    </div>
  );
}
