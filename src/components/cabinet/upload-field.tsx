"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { ALLOWED_TYPES, MAX_PDF_BYTES, MAX_UPLOAD_BYTES, mediaSrc, type MediaKind } from "@/features/media/url";

export type Uploaded = { id: string; variants?: number[]; size?: number };
type State = { status: "idle" } | { status: "uploading" } | { status: "done"; file: Uploaded } | { status: "error"; message: string };
type UploadDict = Dictionary["cabinet"]["upload"];

const rulesFor = (kind: MediaKind, t: UploadDict) =>
  kind === "image"
    ? { accept: "image/jpeg,image/png,image/webp", max: MAX_UPLOAD_BYTES, types: ALLOWED_TYPES as readonly string[], typeMessage: t.image.typeError, sizeMessage: t.image.sizeError, decodeMessage: t.image.decodeError, hint: t.image.hint }
    : { accept: "application/pdf", max: MAX_PDF_BYTES, types: ["application/pdf"], typeMessage: t.pdf.typeError, sizeMessage: t.pdf.sizeError, decodeMessage: t.pdf.decodeError, hint: t.pdf.hint };

/**
 * Cabinet sibling of `app/admin/_components/upload-field.tsx`: identical behaviour, posts to
 * `/api/kabinet/media` instead of `/api/admin/media` (ownership comes from the session there, not a
 * path parameter) — kept separate so the admin route/component are never touched by this step.
 */
export function CabinetUploadField({
  label,
  kind,
  name,
  error,
  onBusyChange,
  previewAlt = "",
  t,
}: {
  label: string;
  kind: MediaKind;
  name: string;
  error?: string;
  onBusyChange?: (busy: boolean) => void;
  previewAlt?: string;
  t: UploadDict;
}) {
  const id = useId();
  const rules = rulesFor(kind, t);
  const [state, setState] = useState<State>({ status: "idle" });
  const seq = useRef(0);
  const busy = state.status === "uploading";
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  async function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const mine = ++seq.current;
    if (!rules.types.includes(file.type)) return setState({ status: "error", message: rules.typeMessage });
    if (file.size > rules.max) return setState({ status: "error", message: rules.sizeMessage });
    setState({ status: "uploading" });
    let next: State;
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/kabinet/media?kind=${kind}`, { method: "POST", body });
      const data = (await res.json().catch(() => null)) as (Uploaded & { error?: string }) | null;
      const byCode: Record<string, string> = { type: rules.typeMessage, size: rules.sizeMessage, decode: rules.decodeMessage, auth: t.authError };
      next = res.ok && data?.id ? { status: "done", file: data } : { status: "error", message: byCode[data?.error ?? ""] ?? t.genericError };
    } catch {
      next = { status: "error", message: t.networkError };
    }
    if (mine === seq.current) setState(next); // a newer pick wins
  }

  const message = state.status === "error" ? state.message : error;
  return (
    <div className="flex flex-col gap-2 text-body-sm">
      <label htmlFor={id}>{`${label} (${rules.hint})`}</label>
      <input id={id} type="file" accept={rules.accept} disabled={busy} aria-invalid={!!message} onChange={(ev) => pick(ev.currentTarget)} className="text-body-sm" />
      {message && (
        <span role="alert" className="text-caption text-red-700">
          {message}
        </span>
      )}
      <p aria-live="polite" className="text-caption text-gray-500">
        {busy ? t.uploading : state.status === "done" ? t.uploaded : ""}
      </p>
      {state.status === "done" && (
        <>
          <input type="hidden" name={name} value={state.file.id} />
          {kind === "image" && state.file.variants && (
            // eslint-disable-next-line @next/next/no-img-element -- preview of an already resized variant
            <img src={mediaSrc({ id: state.file.id, variants: state.file.variants }, 320)} alt={previewAlt} width={160} className="rounded-[4px]" />
          )}
        </>
      )}
    </div>
  );
}
