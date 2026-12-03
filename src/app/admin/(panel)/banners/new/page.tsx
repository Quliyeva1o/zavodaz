import { requireAdmin } from "@/lib/auth";
import { BANNER_SLOTS } from "@/features/banners/slots";
import { BannerForm } from "../banner-form";

const BLANK = { slot: BANNER_SLOTS[0], url: "", activeFrom: "", activeTo: "", sort: "0" };

export default async function NewBannerPage() {
  await requireAdmin();
  return (
    <>
      <h1 className="mb-6 text-h4">Yeni banner</h1>
      <BannerForm id={null} initial={BLANK} images={{}} saved={false} />
    </>
  );
}
