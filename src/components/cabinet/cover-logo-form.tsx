"use client";

import { useActionState, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { saveCoverLogo, type CoverLogoState } from "@/features/cabinet/content-actions";
import { mediaSrc, type MediaRef } from "@/features/media/url";
import { CabinetUploadField } from "./upload-field";

/** Figma "Örtük şəklini seç" + the logo/avatar next to the name — both edit the same header card. */
export function CoverLogoForm({
  cover,
  logo,
  coverLabel,
  logoLabel,
  submitLabel,
  savedLabel,
  t,
}: {
  cover: MediaRef | null;
  logo: MediaRef | null;
  coverLabel: string;
  logoLabel: string;
  submitLabel: string;
  savedLabel: string;
  t: Dictionary["cabinet"]["upload"];
}) {
  const [key, setKey] = useState(0);
  const [busy1, setBusy1] = useState(false);
  const [busy2, setBusy2] = useState(false);
  const [state, action, pending] = useActionState<CoverLogoState, FormData>(async (prev, form) => {
    const result = await saveCoverLogo(prev, form);
    if (result?.ok) setKey((k) => k + 1);
    return result;
  }, undefined);

  return (
    <form action={action} className="flex flex-wrap items-start gap-6">
      <div className="flex flex-col gap-2">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element -- own /media route, already resized variant
          <img src={mediaSrc(cover, 320)} alt="" className="h-20 w-32 rounded-[6px] object-cover" />
        )}
        <CabinetUploadField key={`cover-${key}`} label={coverLabel} kind="image" name="coverUploadId" onBusyChange={setBusy1} previewAlt={coverLabel} t={t} />
      </div>
      <div className="flex flex-col gap-2">
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element -- own /media route, already resized variant
          <img src={mediaSrc(logo, 320)} alt="" className="size-20 rounded-full object-cover" />
        )}
        <CabinetUploadField key={`logo-${key}`} label={logoLabel} kind="image" name="logoUploadId" onBusyChange={setBusy2} previewAlt={logoLabel} t={t} />
      </div>
      <div className="flex items-center gap-4 self-end">
        <button type="submit" disabled={pending || busy1 || busy2} className="h-10 rounded-[4px] border border-gray-200 px-6 text-body-md hover:bg-gray-100 disabled:opacity-60">
          {submitLabel}
        </button>
        {state?.ok && !pending && (
          <p role="status" className="text-body-sm text-green-600">
            {savedLabel}
          </p>
        )}
        {state?.error && (
          <p role="alert" className="text-body-sm text-red-700">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
