"use client";

import { useActionState, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { ContentState } from "@/features/cabinet/content-actions";
import type { MediaKind } from "@/features/media/url";
import { CabinetUploadField } from "./upload-field";

/**
 * Adds one new item (gallery photo, certificate, PDF catalogue): the file goes to POST /api/kabinet/media
 * first, the form then sends only the returned media id (+ an optional title). Admin's `UploadForm`,
 * self-service — forgets the upload after a successful add.
 */
export function CabinetUploadForm({
  action,
  kind = "image",
  fileLabel,
  titleLabel,
  submitLabel,
  t,
}: {
  action: (prev: ContentState, form: FormData) => Promise<ContentState>;
  kind?: MediaKind;
  fileLabel: string;
  titleLabel?: string;
  submitLabel: string;
  t: Dictionary["cabinet"];
}) {
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [state, formAction, pending] = useActionState(async (prev: ContentState, form: FormData): Promise<ContentState> => {
    const result = await action(prev, form);
    if (result?.ok) {
      setRound((n) => n + 1);
      setTitle("");
    }
    return result;
  }, undefined);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      {titleLabel && (
        <div className="flex flex-col gap-1.5 text-body-sm">
          <label htmlFor={`cab-title-${kind}`}>{titleLabel}</label>
          <input
            id={`cab-title-${kind}`}
            name="title"
            value={title}
            onChange={(ev) => setTitle(ev.target.value)}
            maxLength={120}
            aria-invalid={!!state?.errors?.title}
            className="h-10 w-full rounded-[4px] border border-gray-200 bg-white px-3 text-body-md focus:border-brand-700 focus:outline-none"
          />
          {state?.errors?.title && <span className="text-caption text-red-700">{state.errors.title}</span>}
        </div>
      )}
      <CabinetUploadField key={round} label={fileLabel} kind={kind} name="mediaId" error={state?.errors?.file ?? (titleLabel ? undefined : state?.error)} onBusyChange={setBusy} previewAlt={fileLabel} t={t.upload} />
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending || busy} className="h-10 rounded-[4px] border border-gray-200 px-6 text-body-md hover:bg-gray-100 disabled:opacity-60">
          {submitLabel}
        </button>
        {state?.ok && !pending && (
          <p role="status" className="text-body-sm text-green-600">
            {t.main.added}
          </p>
        )}
        {state?.error && !titleLabel && (
          <p role="alert" className="text-body-sm text-red-700">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
