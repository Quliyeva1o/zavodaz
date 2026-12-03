"use client";

import { useActionState, useState } from "react";
import type { Locale } from "@/i18n/config";
import { mediaSrc } from "@/features/media/url";
import type { NewsRaw } from "@/features/news/admin";
import { UploadField } from "../../_components/upload-field";
import { LangTabs } from "../../_components/lang-tabs";
import { saveNews, type NewsState } from "./actions";

const input = "h-10 w-full rounded-[4px] border border-gray-200 bg-white px-3 text-body-md focus:border-brand-700 focus:outline-none";
const textarea = "w-full rounded-[4px] border border-gray-200 bg-white px-3 py-2 text-body-md focus:border-brand-700 focus:outline-none";
const LANG_LABEL: Record<Locale, string> = { az: "AZ", en: "EN", ru: "RU" };

type CoverRef = { id: string; variants: number[] };
type FactoryOption = { id: string; name: string };

/** One gallery slot: an existing image (with a "sil" checkbox) or an upload field to add one. */
function GallerySlot({ index, existing, error }: { index: number; existing: CoverRef | null; error?: string }) {
  const [remove, setRemove] = useState(false);
  return (
    <div className="flex flex-col gap-2 text-body-sm">
      {existing && !remove ? (
        <div className="flex items-end gap-4">
          <input type="hidden" name={`galleryExisting.${index}`} value={existing.id} />
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an already resized variant */}
          <img src={mediaSrc(existing, 320)} alt={`Şəkil ${index + 1}`} width={120} className="rounded-[4px]" />
          <label className="flex items-center gap-2">
            <input type="checkbox" name={`galleryRemove.${index}`} checked={remove} onChange={(e) => setRemove(e.target.checked)} className="size-4" />
            Sil
          </label>
        </div>
      ) : (
        <UploadField label={`Şəkil ${index + 1}`} kind="image" name={`galleryUploadId.${index}`} error={error} />
      )}
    </div>
  );
}

export function NewsForm({
  id,
  initial,
  cover,
  gallery,
  factories,
  saved,
}: {
  id: string | null;
  initial: NewsRaw;
  cover: CoverRef | null;
  gallery: CoverRef[];
  factories: FactoryOption[];
  saved: boolean;
}) {
  // Cover/gallery uploads must survive a failed save (the admin should not have to re-pick a file just because the
  // title was empty) — they are only forgotten (remounted) when the server says the upload itself was dropped.
  const [coverSeq, setCoverSeq] = useState(0);
  const [gallerySeq, setGallerySeq] = useState<[number, number, number]>([0, 0, 0]);
  const [state, action, pending] = useActionState(async (prev: NewsState, form: FormData): Promise<NewsState> => {
    const result = await saveNews(prev, form);
    if (result?.ok || result?.uploadDropped) setCoverSeq((s) => s + 1);
    setGallerySeq((prev) => prev.map((s, i) => (result?.ok || result?.errors?.[`gallery.${i}`] ? s + 1 : s)) as [number, number, number]);
    return result;
  }, undefined);
  const v = state?.values ?? initial;
  const currentCover = state?.cover !== undefined ? state.cover : cover;
  const currentGallery = state?.gallery !== undefined ? state.gallery : gallery;
  const ok = state ? state.ok : saved;
  const errors = state?.errors ?? {};
  const emptyLang: Record<"en" | "ru", boolean> = {
    en: !v.title.en.trim() && !v.excerpt.en.trim() && !v.body.en.trim(),
    ru: !v.title.ru.trim() && !v.excerpt.ru.trim() && !v.body.ru.trim(),
  };

  return (
    <form action={action} className="flex max-w-4xl flex-col gap-6 rounded-[10px] bg-white p-6">
      {id && <input type="hidden" name="id" value={id} />}
      {ok && <p role="status" className="text-body-sm text-green-600">Yadda saxlanıldı</p>}
      {state?.error && <p role="alert" className="text-body-sm text-red-700">{state.error}</p>}

      <LangTabs empty={emptyLang}>
        {(l) => (
          <>
            <label className="flex flex-col gap-1.5 text-body-sm">
              Slug ({LANG_LABEL[l]}) — boş saxlasanız başlıqdan özü qurulur
              <input name={`slug.${l}`} defaultValue={v.slug[l]} maxLength={200} placeholder="avtomatik" className={input} />
              {errors[`slug.${l}`] && <span role="alert" className="text-caption text-red-700">{errors[`slug.${l}`]}</span>}
            </label>
            <label className="flex flex-col gap-1.5 text-body-sm">
              Başlıq ({LANG_LABEL[l]})
              <input name={`title.${l}`} defaultValue={v.title[l]} maxLength={300} className={input} />
              {errors[`title.${l}`] && <span role="alert" className="text-caption text-red-700">{errors[`title.${l}`]}</span>}
            </label>
            <label className="flex flex-col gap-1.5 text-body-sm">
              Qısa təsvir ({LANG_LABEL[l]})
              <input name={`excerpt.${l}`} defaultValue={v.excerpt[l]} maxLength={500} className={input} />
              {errors[`excerpt.${l}`] && <span role="alert" className="text-caption text-red-700">{errors[`excerpt.${l}`]}</span>}
            </label>
            <label className="flex flex-col gap-1.5 text-body-sm">
              Mətn ({LANG_LABEL[l]})
              <textarea name={`body.${l}`} defaultValue={v.body[l]} rows={10} maxLength={20000} className={textarea} />
              {errors[`body.${l}`] && <span role="alert" className="text-caption text-red-700">{errors[`body.${l}`]}</span>}
            </label>
          </>
        )}
      </LangTabs>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5 text-body-sm">
          Dərc tarixi — boş = qaralama, gələcək tarix = planlaşdırılıb
          <input type="datetime-local" name="publishedAt" defaultValue={v.publishedAt} className={input} />
        </label>
        <label className="flex flex-col gap-1.5 text-body-sm">
          Əlaqəli zavod (könüllü)
          <select name="factoryId" defaultValue={v.factoryId} className={input}>
            <option value="">— yoxdur —</option>
            {factories.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
          {errors.factoryId && <span role="alert" className="text-caption text-red-700">{errors.factoryId}</span>}
        </label>
      </div>

      <label className="flex flex-col gap-1.5 text-body-sm">
        Video linki (YouTube, könüllü)
        <input name="videoUrl" defaultValue={v.videoUrl} maxLength={500} placeholder="https://www.youtube.com/watch?v=" className={input} />
        {errors.videoUrl && <span role="alert" className="text-caption text-red-700">{errors.videoUrl}</span>}
      </label>

      <div className="flex flex-col gap-2">
        <UploadField key={`cover-${coverSeq}`} label="Örtük şəkli (vacib)" kind="image" name="coverUploadId" error={errors.cover} previewAlt="Yeni örtük şəkli" />
        {currentCover && (
          <div className="flex items-end gap-4 text-body-sm">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an already resized variant */}
            <img src={mediaSrc(currentCover, 320)} alt="Mövcud örtük şəkli" width={160} className="rounded-[4px]" />
            <span className="text-gray-500">Mövcud örtük şəkli (yeni seçsəniz əvəzlənəcək)</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-h5">Əlavə şəkillər (0–3, könüllü)</h2>
        <div className="grid grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <GallerySlot key={`gallery-${i}-${gallerySeq[i]}`} index={i} existing={currentGallery[i] ?? null} error={errors[`gallery.${i}`]} />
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
