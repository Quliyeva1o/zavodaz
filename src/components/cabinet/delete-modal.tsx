"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";

/**
 * Siyahı sətrindəki "Sil" düyməsi → təsdiq modalı (Figma "Məhsulu silmək" 563:19031 / "Vakansiyanı sil"
 * 588:17557, hər ikisi 448×288 "Pop up" naxışı). `action` server action-dır (silmə özü, redirect edir).
 */
export function DeleteModal({
  label,
  title,
  confirmText,
  cancelLabel,
  deleteLabel,
  closeLabel,
  action,
  hidden,
}: {
  label: string;
  title: string;
  confirmText: string;
  cancelLabel: string;
  deleteLabel: string;
  closeLabel: string;
  action: (form: FormData) => Promise<void>;
  hidden: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-body-sm text-red-700 underline hover:no-underline">
        {label}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        closeLabel={closeLabel}
        actions={
          <form action={action} className="flex w-full gap-3">
            {Object.entries(hidden).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <button type="button" onClick={() => setOpen(false)} className="h-12 flex-1 rounded-[4px] border border-gray-200 px-2.5 text-body-md hover:bg-gray-100">
              {cancelLabel}
            </button>
            <button type="submit" className="h-12 flex-1 rounded-[4px] bg-red-700 px-2.5 text-body-md text-white hover:bg-red-800">
              {deleteLabel}
            </button>
          </form>
        }
      >
        <p className="text-body-sm text-gray-700">{confirmText}</p>
      </Modal>
    </>
  );
}
