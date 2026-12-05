"use client";

import { pdfSrc } from "@/features/media/url";

const small = "h-8 rounded-[4px] border border-gray-200 px-3 text-body-sm hover:bg-gray-100 disabled:opacity-40";
const formatBytes = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** PDF catalogues (title + file), Figma "Fayllar" block — admin's file list, self-service. */
export function FileList({
  items,
  onDelete,
  deleteLabel,
}: {
  items: { id: string; title: string; mediaId: string; size: number }[];
  onDelete: (form: FormData) => Promise<void>;
  deleteLabel: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((f) => (
        <li key={f.id} className="flex items-center justify-between gap-3 rounded-[10px] bg-gray-50 p-3">
          <a href={pdfSrc(f.mediaId)} target="_blank" rel="noopener" className="min-w-0 truncate text-body-sm text-brand-700 underline">
            {f.title}
          </a>
          <span className="shrink-0 text-caption text-gray-500">{formatBytes(f.size)}</span>
          <form action={onDelete}>
            <input type="hidden" name="id" value={f.id} />
            <button type="submit" aria-label={`${deleteLabel}: ${f.title}`} className={`${small} shrink-0 text-red-700`}>
              {deleteLabel}
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
