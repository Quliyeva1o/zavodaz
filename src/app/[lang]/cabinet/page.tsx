import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href, cabinetPath } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";
import { addCertificate, addFile, addImage, deleteCertificate, deleteFile, deleteImageAction, moveImageAction } from "@/features/cabinet/content-actions";
import { listCertificatesAdmin, listFactoryGallery, listFilesAdmin } from "@/features/factory/admin-content-db";
import { MAX_FACTORY_IMAGES } from "@/features/factory/content-admin";
import { CabinetShell } from "@/components/cabinet/shell";
import { CoverLogoForm } from "@/components/cabinet/cover-logo-form";
import { ImageGrid } from "@/components/cabinet/image-grid";
import { CertificateList } from "@/components/cabinet/certificate-list";
import { FileList } from "@/components/cabinet/file-list";
import { VideoField } from "@/components/cabinet/video-field";
import { CabinetUploadForm } from "@/components/cabinet/upload-form";
import { ButtonLink } from "@/components/ui/button";

/**
 * "Şəxsi kabinet" main page (Figma 447:11375 empty / 497:16849 filled): cover + logo, then 4 equal cards
 * (Şəkillər / Sertifikatlar / Reklam videosu / Fayllar, 436×275 each on desktop, Figma "Frame 11"/"Frame
 * 13") and the "Premium Tarifə qoşul" promo. `requireFactory` itself calls `getSessionUser` (cookies), so
 * no extra Suspense is needed beyond the layout's own.
 */
export default async function CabinetPage({ params }: PageProps<"/[lang]/cabinet">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found) redirect(href("login", lang));

  const [images, certificates, files] = await Promise.all([
    listFactoryGallery(found.factory.id),
    listCertificatesAdmin(found.factory.id),
    listFilesAdmin(found.factory.id),
  ]);

  const m = t.cabinet.main;
  const card = "flex flex-col gap-4 rounded-[6px] border border-gray-200 bg-white p-5";

  return (
    <CabinetShell lang={lang} t={t} current="main" crumb={t.cabinet.nav.main} name={found.factory.name} username={user.username} typeLabel={t.factoryType[found.factory.type]}>
      <section className="flex flex-col gap-4">
        <h1 className="text-h4 text-brand-950">{t.cabinet.nav.main}</h1>
        <CoverLogoForm cover={found.cover} logo={found.logo} coverLabel={m.coverPick} logoLabel={m.logo} submitLabel={t.cabinet.profile.save} savedLabel={t.cabinet.profile.saved} t={t.cabinet.upload} />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-subtitle-1-medium text-brand-950">{m.images}</h2>
          <p className="text-body-sm text-gray-500">{m.imagesText}</p>
          <ImageGrid items={images} max={MAX_FACTORY_IMAGES} onMove={moveImageAction} onDelete={deleteImageAction} hint={t.cabinet.profile.imagesHint} t={t.cabinet.gallery} />
          {images.length < MAX_FACTORY_IMAGES && <CabinetUploadForm action={addImage} fileLabel={m.images} submitLabel={images.length > 0 ? m.addAnother : m.add} t={t.cabinet} />}
        </section>

        <section className={card}>
          <h2 className="text-subtitle-1-medium text-brand-950">{m.certificates}</h2>
          <p className="text-body-sm text-gray-500">{m.certificatesText}</p>
          <CertificateList items={certificates} onDelete={deleteCertificate} deleteLabel={t.cabinet.gallery.delete} />
          <CabinetUploadForm action={addCertificate} kind="image" fileLabel={m.certificates} titleLabel={m.certificateTitle} submitLabel={certificates.length > 0 ? m.addAnother : m.add} t={t.cabinet} />
        </section>

        <section className={card}>
          <h2 className="text-subtitle-1-medium text-brand-950">{m.video}</h2>
          <p className="text-body-sm text-gray-500">{m.videoText}</p>
          <VideoField initial={found.factory.youtubeUrl} label={t.cabinet.profile.youtube} submitLabel={m.add} savedLabel={t.cabinet.profile.saved} />
        </section>

        <section className={card}>
          <h2 className="text-subtitle-1-medium text-brand-950">{m.files}</h2>
          <p className="text-body-sm text-gray-500">{m.filesText}</p>
          <FileList items={files} onDelete={deleteFile} deleteLabel={t.cabinet.gallery.delete} />
          <CabinetUploadForm action={addFile} kind="pdf" fileLabel={m.files} titleLabel={m.catalogueTitle} submitLabel={files.length > 0 ? m.addAnother : m.add} t={t.cabinet} />
        </section>
      </div>

      <section className="flex flex-col items-start gap-4 rounded-[10px] bg-gray-50 p-9 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="text-subtitle-1-medium text-brand-950">{m.premiumTitle}</h2>
          <p className="max-w-xl text-body-sm text-gray-700">{m.premiumText}</p>
        </div>
        <ButtonLink href={cabinetPath("tariffs", lang)} size="lg">
          {m.premiumCta}
        </ButtonLink>
      </section>
    </CabinetShell>
  );
}
