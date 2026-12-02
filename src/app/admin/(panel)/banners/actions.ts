"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { banners } from "@/db/schema";
import { locales, type Localized } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { BANNERS_TAG, invalidateTags } from "@/lib/cache/tags";
import { bannerRawFromForm, imageUploadGroup, parseBanner, type BannerRaw } from "@/features/banners/admin";
import { deleteBannerRow, getBannerForEdit, imageRef, type ImageRef } from "@/features/banners/admin-db";
import { isMediaUnreferenced } from "@/features/media/sweep";
import { deleteImage } from "@/features/media/store";

export type BannerState =
  | {
      ok?: boolean;
      error?: string;
      errors?: Record<string, string>;
      values?: BannerRaw;
      images?: Partial<Record<keyof Localized, ImageRef>>;
      seq?: number;
    }
  | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const UPLOAD_GONE = "Yüklənmiş şəkil tapılmadı, şəkli yenidən seçin";

export async function saveBanner(_prev: BannerState, form: FormData): Promise<BannerState> {
  await requireAdmin();
  const values = bannerRawFromForm(form);
  const idRaw = String(form.get("id") ?? "");
  if (idRaw !== "" && !UUID.test(idRaw)) return { error: "Banner tapılmadı", values };
  const id = idRaw || null;

  const uploads = imageUploadGroup(form); // imageUploadId.az / .en / .ru
  const parsed = parseBanner(values);
  if (!parsed.ok) return { errors: parsed.errors, values };
  const data = parsed.data;

  let existing: { imageId: Localized } | null = null;
  if (id) {
    const found = await getBannerForEdit(id);
    if (!found) return { error: "Banner tapılmadı", values };
    existing = { imageId: found.row.imageId as Localized };
  } else if (!uploads.az) {
    return { errors: { "image.az": "AZ şəkli mütləqdir" }, values };
  }

  const errors: Record<string, string> = {};
  const imageId: Localized = existing ? { ...existing.imageId } : { az: "", en: "", ru: "" };
  for (const l of locales) {
    const uploadId = uploads[l];
    if (!uploadId) continue;
    if (!UUID.test(uploadId) || !(await isMediaUnreferenced(db, uploadId, "image"))) errors[`image.${l}`] = UPLOAD_GONE;
    else imageId[l] = uploadId;
  }
  if (Object.keys(errors).length > 0) return { errors, values };

  const row = { slot: data.slot, imageId, url: data.url, activeFrom: data.activeFrom, activeTo: data.activeTo, sort: data.sort };

  let savedId: string;
  try {
    if (id) {
      await db.update(banners).set(row).where(eq(banners.id, id));
      savedId = id;
    } else {
      const [{ id: newId }] = await db.insert(banners).values(row).returning({ id: banners.id });
      savedId = newId;
    }
  } catch (e) {
    for (const l of locales) {
      if (uploads[l] && uploads[l] !== existing?.imageId[l]) {
        try {
          await deleteImage(uploads[l]);
        } catch (cleanup) {
          console.error("banner save: could not delete the new image", uploads[l], cleanup);
        }
      }
    }
    throw e;
  }

  if (existing) {
    for (const l of locales) {
      if (existing.imageId[l] && existing.imageId[l] !== imageId[l]) {
        try {
          await deleteImage(existing.imageId[l]);
        } catch (cleanup) {
          console.error("banner save: could not delete the old image", existing.imageId[l], cleanup);
        }
      }
    }
  }

  await invalidateTags([BANNERS_TAG]);
  if (!id) redirect(`/admin/banners/${savedId}?saved=1`);
  const images = Object.fromEntries(
    (await Promise.all(locales.map(async (l) => [l, imageId[l] ? await imageRef(imageId[l]) : null] as const))).filter(([, ref]) => ref !== null),
  ) as Partial<Record<keyof Localized, ImageRef>>;
  return { ok: true, values: { ...values }, images };
}

export async function deleteBanner(id: string): Promise<void> {
  await requireAdmin();
  if (!UUID.test(id)) return;
  const imageId = await deleteBannerRow(id);
  if (!imageId) return;
  for (const l of locales) {
    if (!imageId[l]) continue;
    try {
      await deleteImage(imageId[l]);
    } catch (cleanup) {
      console.error("banner delete: could not delete an image", imageId[l], cleanup);
    }
  }
  await invalidateTags([BANNERS_TAG]);
}
