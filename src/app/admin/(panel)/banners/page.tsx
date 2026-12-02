import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/features/contact/submissions";
import { listBannersAdmin } from "@/features/banners/admin-db";
import { SLOT_LABELS } from "@/features/banners/slots";
import { DeleteBannerButton } from "./delete-button";

export default async function BannersAdminPage() {
  await requireAdmin();
  const rows = await listBannersAdmin();

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-h4">Bannerlər</h1>
        <Link href="/admin/banners/new" className="flex h-10 items-center rounded-[4px] bg-brand-950 px-6 text-body-md text-white">
          Yeni banner
        </Link>
      </div>
      <table className="w-full overflow-hidden rounded-[10px] bg-white text-left text-body-md">
        <thead className="bg-gray-50 text-body-sm text-gray-500">
          <tr>
            {["Yer", "Link", "Tarix aralığı", "Sıra", "Status", "Əməliyyatlar"].map((h) => (
              <th key={h} className="px-4 py-3 font-normal">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-6 text-gray-500">Hələ banner yoxdur.</td>
            </tr>
          )}
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-gray-100">
              <td className="px-4 py-3">
                <Link href={`/admin/banners/${r.id}`} className="underline">{SLOT_LABELS[r.slot]}</Link>
              </td>
              <td className="max-w-50 truncate px-4 py-3 text-body-sm">{r.url || "—"}</td>
              <td className="px-4 py-3 text-body-sm">
                {r.activeFrom ? formatDateTime(r.activeFrom).split(",")[0] : "—"} – {r.activeTo ? formatDateTime(r.activeTo).split(",")[0] : "—"}
              </td>
              <td className="px-4 py-3">{r.sort}</td>
              <td className="px-4 py-3">{r.active ? "Aktiv" : "Qeyri-aktiv"}</td>
              <td className="px-4 py-3">
                <DeleteBannerButton id={r.id} label={SLOT_LABELS[r.slot]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
