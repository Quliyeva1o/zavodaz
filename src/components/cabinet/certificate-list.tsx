"use client";

import { mediaSrc } from "@/features/media/url";

const small = "h-8 rounded-[4px] border border-gray-200 px-3 text-body-sm hover:bg-gray-100";

/** Certificates (title + image), Figma "Sertifikatlar" block — admin's certificate list, self-service. */
export function CertificateList({
  items,
  onDelete,
}: {
  items: { id: string; title: string; mediaId: string; variants: number[] }[];
  onDelete: (form: FormData) => Promise<void>;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((c) => (
        <li key={c.id} className="flex flex-col gap-2 rounded-[10px] bg-gray-50 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- own /media route, already resized variant */}
          <img src={mediaSrc({ id: c.mediaId, variants: c.variants }, 320)} alt={c.title} className="aspect-[3/4] w-full rounded-[4px] object-cover" />
          <p className="truncate text-body-sm text-brand-950">{c.title}</p>
          <form action={onDelete}>
            <input type="hidden" name="id" value={c.id} />
            <button type="submit" aria-label={`Sil: ${c.title}`} className={`${small} text-red-700`}>
              Sil
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
