"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { COOPERATION, FACTORY_TYPES } from "@/features/catalog/types";
import type { DictOptions } from "@/features/factories/admin-db";
import type { ProfileRaw } from "@/features/cabinet/profile-schema";
import { saveProfile, type ProfileState } from "@/features/cabinet/actions";
import { SOCIALS, SOCIAL_LABELS } from "@/features/settings/links";
import { MAX_FACTORY_IMAGES } from "@/features/factory/content-admin";
import { addImage, deleteImageAction, moveImageAction } from "@/features/cabinet/content-actions";
import type { MediaRef } from "@/features/media/url";
import { Field } from "@/components/ui/field";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import { TextareaField } from "@/components/ui/textarea-field";
import { ChoiceBox } from "@/components/catalog/type-checkboxes";
import { Button } from "@/components/ui/button";
import { ImageGrid } from "./image-grid";
import { CabinetUploadForm } from "./upload-form";

const toOptions = (list: { id: number; label: string }[]): SelectOption[] => list.map((o) => ({ value: String(o.id), label: o.label }));
const sectionTitle = "text-h5 text-brand-950";
const legend = "min-h-[21px] text-subtitle-2s text-brand-950";

/**
 * Shared by the post-registration anket (`/qeydiyyat/profil`) and the Tənzimləmələr "Şəxsi kabineti
 * tənzimlə" tab (Figma 447:12524 / 540:15052 — same fields, same "*" pattern). `redirectOnSuccess`
 * is true only for the anket (first save sends the factory to `/kabinet`). Field labels that already
 * exist elsewhere in the dictionary (catalog filters, factory page, factory type names) are reused as-is
 * — Figma uses the exact same wording for the same concept in all of these places.
 *
 * "Şəkillər" (the gallery) is rendered OUTSIDE the main `<form>`: it already saves through its own
 * add/move/delete server actions (immediately, one photo at a time), so it was never part of the big
 * form's own submission — and a `<form>` cannot contain a nested `<form>` (invalid HTML, breaks
 * hydration). Figma shows it between "Ümumi məlumatlar" and "Sosial media"; it is placed last here
 * instead (a small, deliberate order change, not a bug — see docs/11-addim-7-kabinet-plan.md, Tapşırıq 5).
 */
export function ProfileForm({
  lang,
  t,
  dict,
  initial,
  options,
  images,
  redirectOnSuccess,
  customSlug,
}: {
  lang: Locale;
  t: Dictionary["cabinet"]["profile"];
  dict: Dictionary;
  initial: ProfileRaw;
  options: DictOptions;
  images: MediaRef[];
  redirectOnSuccess: boolean;
  /** Only the Tənzimləmələr tab passes this (R5) — the anket has no fərdi URL field. */
  customSlug?: string;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfile, undefined);
  const v = state?.values ?? initial;
  const e = state?.errors ?? {};
  const customSlugValue = state?.customSlug ?? customSlug ?? "";
  const filters = dict.catalog.filters;
  const contact = dict.factory.contact;
  const features = dict.factory.features;

  return (
    <div className="flex flex-col gap-8">
      <form action={action} noValidate className="flex flex-col gap-8" key={state?.values ? "s" : "i"}>
        <input type="hidden" name="lang" value={lang} />
        {redirectOnSuccess && <input type="hidden" name="onSuccess" value="cabinet" />}

        <section className="flex flex-col gap-5">
          <h2 className={sectionTitle}>{t.sectionAbout}</h2>
          <Field name="name" label={t.name} requiredMark required defaultValue={v.name} maxLength={120} error={e.name} />
          <TextareaField name="about" label={t.about} maxLength={400} defaultValue={v.about} requiredMark required error={e.about} />
          <TextareaField name="equipmentText" label={t.equipment} maxLength={400} defaultValue={v.equipmentText} requiredMark required error={e.equipmentText} />

          <fieldset className="flex flex-col gap-4">
            <legend className={legend}>{t.type}</legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {FACTORY_TYPES.map((ft) => (
                <ChoiceBox key={ft} id={`type-${ft}`} type="radio" name="type" value={ft} label={dict.factoryType[ft]} checked={v.type === ft} />
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className={legend}>{filters.coop}</legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <ChoiceBox id="coop-all" type="checkbox" value="" label={dict.catalog.all} checked={v.cooperation.length === 0} allOf="cooperation" />
              {COOPERATION.map((c) => (
                <ChoiceBox key={c} id={`coop-${c}`} type="checkbox" name="cooperation" value={c} label={dict.catalog.coop[c]} checked={v.cooperation.includes(c)} />
              ))}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-3">
            <SelectField name="industryId" label={filters.industry} options={toOptions(options.industries)} placeholder={t.choose} defaultValue={v.industryId} requiredMark required error={e.industryId} />
            <SelectField name="productTypeId" label={filters.product} options={toOptions(options.productTypes)} placeholder={t.choose} defaultValue={v.productTypeId} requiredMark required error={e.productTypeId} />
            <SelectField
              name="productionModelIds"
              label={filters.model}
              options={toOptions(options.productionModels)}
              placeholder={t.choose}
              defaultValue={v.productionModelIds[0] ?? ""}
              requiredMark
              required
              error={e.productionModelIds}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="employeeCount" label={features.employees} type="text" inputMode="numeric" requiredMark required defaultValue={v.employeeCount} error={e.employeeCount} />
            <Field name="capacityText" label={features.capacity} requiredMark required defaultValue={v.capacityText} maxLength={200} error={e.capacityText} />
          </div>
        </section>

        <section className="flex flex-col gap-5">
          <h2 className={sectionTitle}>{t.sectionGeneral}</h2>
          <SelectField name="cityId" label={filters.city} options={toOptions(options.cities)} placeholder={t.choose} defaultValue={v.cityId} requiredMark required error={e.cityId} />
          <Field name="address" label={contact.address} requiredMark required defaultValue={v.address} maxLength={200} error={e.address} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="email" label={contact.email} type="email" requiredMark required defaultValue={v.email} maxLength={120} error={e.email} />
            <Field name="phone" label={contact.phone} type="tel" requiredMark required defaultValue={v.phone} maxLength={40} error={e.phone} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="website" label={t.website} requiredMark required defaultValue={v.website} maxLength={200} placeholder="https://" error={e.website} />
            <Field name="youtubeUrl" label={t.youtube} requiredMark required defaultValue={v.youtubeUrl} maxLength={200} placeholder="https://www.youtube.com/watch?v=" error={e.youtubeUrl} />
          </div>
        </section>

        <section className="flex flex-col gap-5">
          <h2 className={sectionTitle}>{t.sectionSocials}</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {SOCIALS.map((k) => (
              <Field key={k} name={`socials.${k}`} label={SOCIAL_LABELS[k]} defaultValue={v.socials[k]} maxLength={200} placeholder="https://" error={e[`social_${k}`]} />
            ))}
          </div>
        </section>

        {customSlug !== undefined && (
          <section className="flex flex-col gap-3">
            <h2 className={sectionTitle}>{dict.cabinet.settings.customUrlTitle}</h2>
            <div className="flex items-end gap-2">
              <span className="pb-2.5 text-body-md text-gray-500">{dict.cabinet.settings.customUrlPrefix}</span>
              <div className="flex-1">
                <Field name="customSlug" label={dict.cabinet.settings.customUrlTitle} defaultValue={customSlugValue} maxLength={60} error={e.customSlug} />
              </div>
            </div>
          </section>
        )}

        <div className="flex items-center gap-4">
          <Button type="submit" size="lg" disabled={pending}>
            {t.save}
          </Button>
          {state?.ok && !pending && (
            <p role="status" className="text-body-sm text-green-600">
              {t.saved}
            </p>
          )}
          {state?.error && (
            <p role="alert" className="text-body-sm text-red-700">
              {state.error}
            </p>
          )}
        </div>
      </form>

      <section className="flex flex-col gap-4">
        <h2 className={sectionTitle}>{t.sectionImages}</h2>
        <ImageGrid items={images} max={MAX_FACTORY_IMAGES} onMove={moveImageAction} onDelete={deleteImageAction} hint={t.imagesHint} t={dict.cabinet.gallery} />
        {images.length < MAX_FACTORY_IMAGES && <CabinetUploadForm action={addImage} fileLabel={t.sectionImages} submitLabel={images.length > 0 ? dict.cabinet.main.addAnother : dict.cabinet.main.add} t={dict.cabinet} />}
      </section>
    </div>
  );
}
