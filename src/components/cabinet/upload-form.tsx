"use client";

import { useActionState, useState } from "react";
import type { ContentState } from "@/features/cabinet/content-actions";
import { CabinetUploadField } from "./upload-field";

/** Adds one new gallery photo: the file goes to POST /api/kabinet/media first, the form sends only the media id. */
export function CabinetUploadForm({ action, label = "Yeni şəkil" }: { action: (prev: ContentState, form: FormData) => Promise<ContentState>; label?: string }) {
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: ContentState, form: FormData): Promise<ContentState> => {
    const result = await action(prev, form);
    if (result?.ok) setRound((n) => n + 1);
    return result;
  }, undefined);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <CabinetUploadField key={round} label={label} kind="image" name="mediaId" error={state?.error} onBusyChange={setBusy} previewAlt="Yeni şəkil" />
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending || busy} className="h-10 rounded-[4px] border border-gray-200 px-6 text-body-md hover:bg-gray-100 disabled:opacity-60">
          Əlavə et
        </button>
        {state?.ok && !pending && <p role="status" className="text-body-sm text-green-600">Əlavə olundu</p>}
      </div>
    </form>
  );
}
