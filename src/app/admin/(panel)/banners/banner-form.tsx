"use client";

import { useActionState } from "react";
import type { Locale } from "@/i18n/config";
import { mediaSrc } from "@/features/media/url";
import type { BannerRaw } from "@/features/banners/admin";
import type { ImageRef } from "@/features/banners/admin-db";
import { BANNER_SLOTS, SLOT_LABELS } from "@/features/banners/slots";
import { UploadField } from "../../_components/upload-field";
import { saveBanner, type BannerState } from "./actions";

const input = "h-10 w-full rounded-[4px] border border-gray-200 bg-white px-3 text-body-md focus:border-brand-700 focus:outline-none";
const LANG_LABEL: Record<Locale, string> = { az: "AZ", en: "EN", ru: "RU" };
const LANGS: Locale[] = ["az", "en", "ru"];

export function BannerForm({ id, initial, images, saved }: { id: string | null; initial: BannerRaw; images: Partial<Record<Locale, ImageRef>>; saved: boolean }) {
  const [state, action, pending] = useActionState(async (prev: BannerState, form: FormData): Promise<BannerState> => {
    const result = await saveBanner(prev, form);
    return { ...result, seq: (prev?.seq ?? 0) + 1 };
  }, undefined);
  const seq = state?.seq ?? 0;
  const v = state?.values ?? initial;
  const currentImages = state?.images !== undefined ? state.images : images;
  const ok = state ? state.ok : saved;
  const errors = state?.errors ?? {};

  return (
    <form action={action} className="flex max-w-3xl flex-col gap-6 rounded-[10px] bg-white p-6">
      {id && <input type="hidden" name="id" value={id} />}
      {ok && <p role="status" className="text-body-sm text-green-600">Yadda saxlanıldı</p>}
      {state?.error && <p role="alert" className="text-body-sm text-red-700">{state.error}</p>}

      <label className="flex flex-col gap-1.5 text-body-sm">
        Yer (slot)
        <select key={seq} name="slot" defaultValue={v.slot} className={input}>
          {BANNER_SLOTS.map((s) => (
            <option key={s} value={s}>{SLOT_LABELS[s]}</option>
          ))}
        </select>
        {errors.slot && <span role="alert" className="text-caption text-red-700">{errors.slot}</span>}
      </label>

      <label className="flex flex-col gap-1.5 text-body-sm">
        Link (könüllü) — banner kliklə hara aparsın
        <input key={seq} name="url" defaultValue={v.url} maxLength={500} placeholder="https://" className={input} />
        {errors.url && <span role="alert" className="text-caption text-red-700">{errors.url}</span>}
      </label>

      <div className="grid grid-cols-3 gap-4">
        <label className="flex flex-col gap-1.5 text-body-sm">
          Başlanğıc (könüllü) — boş = indidən aktiv
          <input key={seq} type="date" name="activeFrom" defaultValue={v.activeFrom} className={input} />
          {errors.activeFrom && <span role="alert" className="text-caption text-red-700">{errors.activeFrom}</span>}
        </label>
        <label className="flex flex-col gap-1.5 text-body-sm">
          Bitmə (könüllü) — boş = heç vaxt bitmir
          <input key={seq} type="date" name="activeTo" defaultValue={v.activeTo} className={input} />
          {errors.activeTo && <span role="alert" className="text-caption text-red-700">{errors.activeTo}</span>}
        </label>
        <label className="flex flex-col gap-1.5 text-body-sm">
          Sıra — eyni yerdə bir neçə aktiv banner olsa, ən kiçiyi göstərilir
          <input key={seq} type="number" name="sort" defaultValue={v.sort} className={input} />
          {errors.sort && <span role="alert" className="text-caption text-red-700">{errors.sort}</span>}
        </label>
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-h5">Şəkillər (AZ vacib, EN/RU boş qalsa AZ şəkli göstərilir)</h2>
        <div className="grid grid-cols-3 gap-4">
          {LANGS.map((l) => (
            <div key={`${l}-${seq}`} className="flex flex-col gap-2 text-body-sm">
              <UploadField label={`Şəkil (${LANG_LABEL[l]})`} kind="image" name={`imageUploadId.${l}`} error={errors[`image.${l}`]} />
              {currentImages[l] && (
                <div className="flex flex-col gap-1">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an already resized variant */}
                  <img src={mediaSrc(currentImages[l]!, 320)} alt={`Mövcud şəkil (${LANG_LABEL[l]})`} width={160} className="rounded-[4px]" />
                  <span className="text-caption text-gray-500">Mövcud şəkil (yeni seçsəniz əvəzlənəcək)</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <button type="submit" disabled={pending} className="h-10 rounded-[4px] bg-brand-950 px-6 text-body-md text-white disabled:opacity-60">
          Yadda saxla
        </button>
      </div>
    </form>
  );
}
