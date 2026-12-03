"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { news } from "@/db/schema";
import { locales, type Localized } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth";
import { invalidateTags, NEWS_TAG, newsTag, REDIRECTS_TAG } from "@/lib/cache/tags";
import { slugify, uniqueSlug } from "@/features/catalog/slug";
import { formatPublishedAt, newsRawFromForm, parseNews, type NewsRaw } from "@/features/news/admin";
import { coverRef, deleteNewsRow, factoryExists, getNewsForEdit, newsSlugTaken, replaceGallery } from "@/features/news/admin-db";
import { recordNewsSlugChange, releaseNewsSlug } from "@/features/news/slug-redirect";
import { isMediaUnreferenced } from "@/features/media/sweep";
import { deleteImage } from "@/features/media/store";

const GALLERY_SLOTS = 3;

export type NewsState =
  | {
      ok?: boolean;
      error?: string;
      errors?: Record<string, string>;
      values?: NewsRaw;
      cover?: { id: string; variants: number[] } | null;
      gallery?: { id: string; variants: number[] }[];
      uploadDropped?: boolean;
    }
  | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const UPLOAD_GONE = "Yüklənmiş şəkil tapılmadı, şəkli yenidən seçin";
const SLUG_FIELD = "slug"; // error key prefix, one per language (slug.az, slug.en, slug.ru)
const isUniqueViolation = (e: unknown) => typeof e === "object" && e !== null && (e as { code?: string }).code === "23505";

/** `slug[lang]`, or (blank) a slug made from the language's own title, falling back to AZ's. */
async function resolvedSlug(validatedSlug: Localized, title: Localized, id: string | null): Promise<{ slug: Localized; errors: Record<string, string> }> {
  const slug: Localized = { az: "", en: "", ru: "" };
  const errors: Record<string, string> = {};
  for (const l of locales) {
    const typed = validatedSlug[l]; // already trimmed + lowercased by slugField (zod)
    if (typed) {
      if (await newsSlugTaken(typed, l, id)) errors[`${SLUG_FIELD}.${l}`] = "Bu slug artıq başqa xəbərdədir";
      slug[l] = typed;
    } else {
      const base = slugify(title[l] || title.az) || "xeber";
      slug[l] = await uniqueSlug(base, (s) => newsSlugTaken(s, l, id));
    }
  }
  return { slug, errors };
}

export async function saveNews(_prev: NewsState, form: FormData): Promise<NewsState> {
  await requireAdmin();
  const values = newsRawFromForm(form);
  const idRaw = String(form.get("id") ?? "");
  if (idRaw !== "" && !UUID.test(idRaw)) return { error: "Xəbər tapılmadı", values };
  const id = idRaw || null;

  const coverUploadId = String(form.get("coverUploadId") ?? "");
  const galleryUploadIds = Array.from({ length: GALLERY_SLOTS }, (_, i) => String(form.get(`galleryUploadId.${i}`) ?? ""));
  const galleryRemove = Array.from({ length: GALLERY_SLOTS }, (_, i) => form.get(`galleryRemove.${i}`) === "on");
  const galleryExisting = Array.from({ length: GALLERY_SLOTS }, (_, i) => String(form.get(`galleryExisting.${i}`) ?? ""));

  const parsed = parseNews(values);
  if (!parsed.ok) return { errors: parsed.errors, values };
  const data = parsed.data;

  let existing: { coverId: string; galleryIds: string[]; slug: Localized } | null = null;
  if (id) {
    const found = await getNewsForEdit(id);
    if (!found) return { error: "Xəbər tapılmadı", values };
    existing = { coverId: found.row.coverId, galleryIds: found.gallery.map((g) => g.mediaId), slug: found.row.slug as Localized };
  } else if (!coverUploadId) {
    return { errors: { cover: "Örtük şəkli mütləqdir" }, values };
  }

  const { slug, errors: slugErrors } = await resolvedSlug(data.slug, data.title, id);
  const errors: Record<string, string> = { ...slugErrors };

  if (data.factoryId && !(await factoryExists(data.factoryId))) errors.factoryId = "Seçilmiş zavod tapılmadı";
  if (coverUploadId) {
    if (!UUID.test(coverUploadId) || !(await isMediaUnreferenced(db, coverUploadId, "image"))) errors.cover = UPLOAD_GONE;
  }
  const galleryIds: (string | null)[] = [];
  for (let i = 0; i < GALLERY_SLOTS; i++) {
    if (galleryUploadIds[i]) {
      if (!UUID.test(galleryUploadIds[i]) || !(await isMediaUnreferenced(db, galleryUploadIds[i], "image"))) {
        errors[`gallery.${i}`] = UPLOAD_GONE;
        galleryIds.push(null);
      } else galleryIds.push(galleryUploadIds[i]);
    } else if (!galleryRemove[i] && galleryExisting[i] && existing?.galleryIds.includes(galleryExisting[i])) {
      galleryIds.push(galleryExisting[i]);
    } else {
      galleryIds.push(null);
    }
  }
  if (Object.keys(errors).length > 0) return { errors, values };

  const coverId = coverUploadId || existing!.coverId;
  const finalGallery = galleryIds.filter((g): g is string => g !== null);

  const row = {
    slug,
    title: data.title,
    excerpt: data.excerpt,
    body: data.body,
    coverId,
    videoUrl: data.videoUrl,
    factoryId: data.factoryId,
    publishedAt: data.publishedAt,
  };

  let savedId: string;
  let slugChanged = false;
  let redirectsReleased = false;
  try {
    if (id) {
      await db.transaction(async (tx) => {
        // The slug update, its redirect rows and the gallery replace are one transaction (R4, factories pattern);
        // the old slug is read under a row lock so a concurrent edit of the same row cannot be lost.
        const [old] = await tx.select({ slug: news.slug }).from(news).where(eq(news.id, id)).for("update");
        await tx.update(news).set(row).where(eq(news.id, id));
        await replaceGallery(tx, id, finalGallery);
        const oldSlug = old?.slug as Localized | undefined;
        slugChanged = !!oldSlug && locales.some((l) => oldSlug[l] !== slug[l]);
        if (slugChanged && oldSlug) await recordNewsSlugChange(tx, oldSlug, slug);
      });
      savedId = id;
    } else {
      savedId = await db.transaction(async (tx) => {
        // The new slug may be one an old article was renamed away from: free its redirect rows first, or the
        // proxy would 301 every visitor past this new article (factories/dictionaries do the same on create).
        redirectsReleased = await releaseNewsSlug(tx, slug);
        const [{ id: newId }] = await tx.insert(news).values(row).returning({ id: news.id });
        await replaceGallery(tx, newId, finalGallery);
        return newId;
      });
    }
  } catch (e) {
    if (coverUploadId) {
      try {
        await deleteImage(coverUploadId);
      } catch (cleanup) {
        console.error("news save: could not delete the new cover", coverUploadId, cleanup);
      }
    }
    if (isUniqueViolation(e)) return { errors: { slug: "Slug artıq istifadə olunur, yenidən cəhd edin" }, values, uploadDropped: true };
    throw e;
  }

  if (existing && existing.coverId !== coverId) {
    try {
      await deleteImage(existing.coverId);
    } catch (cleanup) {
      console.error("news save: could not delete the old cover", existing.coverId, cleanup);
    }
  }
  const droppedGallery = existing ? existing.galleryIds.filter((g) => !finalGallery.includes(g)) : [];
  for (const g of droppedGallery) {
    try {
      await deleteImage(g);
    } catch (cleanup) {
      console.error("news save: could not delete a dropped gallery image", g, cleanup);
    }
  }

  await invalidateTags([NEWS_TAG, newsTag(savedId), ...(slugChanged || redirectsReleased ? [REDIRECTS_TAG] : [])]);

  if (!id) redirect(`/admin/news/${savedId}?saved=1`);
  return {
    ok: true,
    values: { ...values, slug, publishedAt: formatPublishedAt(data.publishedAt) },
    cover: await coverRef(coverId),
    gallery: (await Promise.all(finalGallery.map((g) => coverRef(g)))).filter((g): g is { id: string; variants: number[] } => !!g),
  };
}

export async function deleteNews(id: string): Promise<void> {
  await requireAdmin();
  if (!UUID.test(id)) return;
  const deleted = await deleteNewsRow(id);
  if (!deleted) return;
  try {
    await deleteImage(deleted.coverId);
  } catch (cleanup) {
    console.error("news delete: could not delete the cover", deleted.coverId, cleanup);
  }
  for (const g of deleted.galleryIds) {
    try {
      await deleteImage(g);
    } catch (cleanup) {
      console.error("news delete: could not delete a gallery image", g, cleanup);
    }
  }
  await invalidateTags([NEWS_TAG, newsTag(id)]);
}
