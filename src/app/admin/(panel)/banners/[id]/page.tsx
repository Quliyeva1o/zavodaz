import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { bannerRowToRaw } from "@/features/banners/admin";
import { getBannerForEdit } from "@/features/banners/admin-db";
import { SLOT_LABELS, type BannerSlot } from "@/features/banners/slots";
import { BannerForm } from "../banner-form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default async function EditBannerPage({ params, searchParams }: PageProps<"/admin/banners/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [found, sp] = await Promise.all([getBannerForEdit(id), searchParams]);
  if (!found) notFound();
  const { row, images } = found;
  return (
    <>
      <h1 className="mb-6 text-h4">{SLOT_LABELS[row.slot as BannerSlot] ?? row.slot}</h1>
      <BannerForm id={id} initial={bannerRowToRaw(row)} images={images} saved={sp.saved === "1"} />
    </>
  );
}
