"use server";

// Self-service gallery/certificates/PDF catalogues/video — the admin content actions
// (app/admin/(panel)/factories/[id]/actions.ts), scoped to the signed-in factory's own row instead of a
// path parameter. `factoryId` is never taken from the client: it is looked up from the session every time.
import { and, asc, count, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { factories, factoryCertificates, factoryFiles, factoryImages } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { FACTORIES_TAG, factoryTag, invalidateTags } from "@/lib/cache/tags";
import { uploadUsable } from "@/features/factory/admin-content-db";
import { MAX_FACTORY_IMAGES, moveItem, parseTitle, youtubeVideoId, youtubeWatchUrl } from "@/features/factory/content-admin";
import { deleteImage } from "@/features/media/store";
import { getMyFactoryId } from "./queries";

export type ContentState = { ok?: boolean; error?: string; errors?: Record<string, string> } | undefined;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const UPLOAD_GONE = "Yüklənmiş fayl tapılmadı, faylı yenidən seçin";

const str = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};
const uuidOf = (form: FormData, key: string) => (UUID.test(str(form, key)) ? str(form, key) : null);

async function myFactoryId(): Promise<string | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "factory") return null;
  return getMyFactoryId(user.id);
}

async function dropMedia(ids: string[]) {
  await Promise.all(
    ids.map(async (id) => {
      try {
        await deleteImage(id);
      } catch (e) {
        console.error("cabinet content: could not delete media", id, e);
      }
    }),
  );
}

// ---------- Gallery (max 6) ----------

export async function addImage(_prev: ContentState, form: FormData): Promise<ContentState> {
  const factoryId = await myFactoryId();
  if (!factoryId) return { error: "Zavod tapılmadı" };
  const mediaId = uuidOf(form, "mediaId");
  if (!mediaId) return { error: UPLOAD_GONE };
  const error = await db.transaction(async (tx) => {
    await tx.select({ id: factories.id }).from(factories).where(eq(factories.id, factoryId)).for("update");
    const [{ n, top }] = await tx.select({ n: count(), top: max(factoryImages.sort) }).from(factoryImages).where(eq(factoryImages.factoryId, factoryId));
    if (n >= MAX_FACTORY_IMAGES) return `Ən çox ${MAX_FACTORY_IMAGES} şəkil əlavə etmək olar`;
    if (!(await uploadUsable(mediaId, "image", tx))) return UPLOAD_GONE;
    await tx.insert(factoryImages).values({ factoryId, mediaId, sort: (top ?? -1) + 1 });
    return null;
  });
  if (error) {
    if (error !== UPLOAD_GONE) await dropMedia([mediaId]);
    return { error };
  }
  await invalidateTags([factoryTag(factoryId)]);
  return { ok: true };
}

export async function deleteImageAction(form: FormData): Promise<void> {
  const factoryId = await myFactoryId();
  const mediaId = uuidOf(form, "mediaId");
  if (!factoryId || !mediaId) return;
  const deleted = await db.delete(factoryImages).where(and(eq(factoryImages.factoryId, factoryId), eq(factoryImages.mediaId, mediaId))).returning({ id: factoryImages.mediaId });
  if (deleted.length === 0) return;
  await dropMedia([mediaId]);
  await invalidateTags([factoryTag(factoryId)]);
}

export async function moveImageAction(form: FormData): Promise<void> {
  const factoryId = await myFactoryId();
  const mediaId = uuidOf(form, "mediaId");
  const dir = str(form, "dir");
  if (!factoryId || !mediaId || (dir !== "up" && dir !== "down")) return;
  await db.transaction(async (tx) => {
    await tx.select({ id: factories.id }).from(factories).where(eq(factories.id, factoryId)).for("update");
    const rows = await tx.select({ mediaId: factoryImages.mediaId }).from(factoryImages).where(eq(factoryImages.factoryId, factoryId)).orderBy(asc(factoryImages.sort), asc(factoryImages.mediaId));
    const order = moveItem(
      rows.map((r) => r.mediaId),
      mediaId,
      dir,
    );
    for (const [sort, id] of order.entries()) {
      await tx.update(factoryImages).set({ sort }).where(and(eq(factoryImages.factoryId, factoryId), eq(factoryImages.mediaId, id)));
    }
  });
  await invalidateTags([factoryTag(factoryId)]);
}

// ---------- Certificates (title + image) ----------

export async function addCertificate(_prev: ContentState, form: FormData): Promise<ContentState> {
  const factoryId = await myFactoryId();
  if (!factoryId) return { error: "Zavod tapılmadı" };
  const mediaId = uuidOf(form, "mediaId");
  const title = parseTitle(str(form, "title"));
  if (!title.ok) return { errors: { title: title.error } };
  if (!mediaId) return { errors: { file: "Şəkli seçin" } };
  const error = await db.transaction(async (tx) => {
    await tx.select({ id: factories.id }).from(factories).where(eq(factories.id, factoryId)).for("update");
    if (!(await uploadUsable(mediaId, "image", tx))) return UPLOAD_GONE;
    const [{ top }] = await tx.select({ top: max(factoryCertificates.sort) }).from(factoryCertificates).where(eq(factoryCertificates.factoryId, factoryId));
    await tx.insert(factoryCertificates).values({ factoryId, mediaId, title: title.title, sort: (top ?? -1) + 1 });
    return null;
  });
  if (error) return error === UPLOAD_GONE ? { errors: { file: error } } : { error };
  await invalidateTags([factoryTag(factoryId)]);
  return { ok: true };
}

export async function deleteCertificate(form: FormData): Promise<void> {
  const factoryId = await myFactoryId();
  const id = uuidOf(form, "id");
  if (!factoryId || !id) return;
  const [row] = await db.delete(factoryCertificates).where(and(eq(factoryCertificates.id, id), eq(factoryCertificates.factoryId, factoryId))).returning({ mediaId: factoryCertificates.mediaId });
  if (!row) return;
  await dropMedia([row.mediaId]);
  await invalidateTags([factoryTag(factoryId)]);
}

// ---------- PDF catalogues (title + PDF) ----------

export async function addFile(_prev: ContentState, form: FormData): Promise<ContentState> {
  const factoryId = await myFactoryId();
  if (!factoryId) return { error: "Zavod tapılmadı" };
  const mediaId = uuidOf(form, "mediaId");
  const title = parseTitle(str(form, "title"));
  if (!title.ok) return { errors: { title: title.error } };
  if (!mediaId) return { errors: { file: "PDF faylını seçin" } };
  const error = await db.transaction(async (tx) => {
    await tx.select({ id: factories.id }).from(factories).where(eq(factories.id, factoryId)).for("update");
    if (!(await uploadUsable(mediaId, "pdf", tx))) return UPLOAD_GONE;
    const [{ top }] = await tx.select({ top: max(factoryFiles.sort) }).from(factoryFiles).where(eq(factoryFiles.factoryId, factoryId));
    await tx.insert(factoryFiles).values({ factoryId, mediaId, title: title.title, sort: (top ?? -1) + 1 });
    return null;
  });
  if (error) return error === UPLOAD_GONE ? { errors: { file: error } } : { error };
  await invalidateTags([factoryTag(factoryId)]);
  return { ok: true };
}

export async function deleteFile(form: FormData): Promise<void> {
  const factoryId = await myFactoryId();
  const id = uuidOf(form, "id");
  if (!factoryId || !id) return;
  const [row] = await db.delete(factoryFiles).where(and(eq(factoryFiles.id, id), eq(factoryFiles.factoryId, factoryId))).returning({ mediaId: factoryFiles.mediaId });
  if (!row) return;
  await dropMedia([row.mediaId]);
  await invalidateTags([factoryTag(factoryId)]);
}

// ---------- Promo video (factories.youtubeUrl — same column the profile form edits) ----------

export type VideoState = { ok?: boolean; error?: string } | undefined;

export async function saveVideo(_prev: VideoState, form: FormData): Promise<VideoState> {
  const factoryId = await myFactoryId();
  if (!factoryId) return { error: "Zavod tapılmadı" };
  const raw = str(form, "youtubeUrl").trim();
  const id = raw === "" ? null : youtubeVideoId(raw);
  if (raw !== "" && !id) return { error: "Yalnız youtube.com və ya youtu.be linki" };
  await db.update(factories).set({ youtubeUrl: id ? youtubeWatchUrl(id) : "" }).where(eq(factories.id, factoryId));
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);
  return { ok: true };
}

// ---------- Cover + logo (Figma "Örtük şəklini seç") ----------

export type CoverLogoState = { ok?: boolean; error?: string } | undefined;

export async function saveCoverLogo(_prev: CoverLogoState, form: FormData): Promise<CoverLogoState> {
  const factoryId = await myFactoryId();
  if (!factoryId) return { error: "Zavod tapılmadı" };
  const newCoverId = uuidOf(form, "coverUploadId");
  const newLogoId = uuidOf(form, "logoUploadId");
  if (!newCoverId && !newLogoId) return { ok: true };

  const error = await db.transaction(async (tx) => {
    const [{ coverId: oldCoverId, logoId: oldLogoId }] = await tx.select({ coverId: factories.coverId, logoId: factories.logoId }).from(factories).where(eq(factories.id, factoryId)).for("update");
    const [coverOk, logoOk] = await Promise.all([newCoverId ? uploadUsable(newCoverId, "image", tx) : true, newLogoId ? uploadUsable(newLogoId, "image", tx) : true]);
    if (!coverOk || !logoOk) return UPLOAD_GONE;
    await tx
      .update(factories)
      .set({ ...(newCoverId ? { coverId: newCoverId } : {}), ...(newLogoId ? { logoId: newLogoId } : {}) })
      .where(eq(factories.id, factoryId));
    return { oldCoverId, oldLogoId };
  });
  if (typeof error === "string") return { error };

  const toDrop = [newCoverId && error.oldCoverId, newLogoId && error.oldLogoId].filter((v): v is string => !!v);
  if (toDrop.length > 0) await dropMedia(toDrop);
  await invalidateTags([factoryTag(factoryId), FACTORIES_TAG]);
  return { ok: true };
}
