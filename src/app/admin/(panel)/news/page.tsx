import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/features/contact/submissions";
import { ADMIN_PAGE_SIZE, listNewsAdmin, type NewsStatus } from "@/features/news/admin-db";
import { DeleteNewsButton } from "./delete-button";

const STATUS_LABELS: Record<NewsStatus, string> = { draft: "Qaralama", scheduled: "Planlaşdırılıb", live: "Dərc olunub" };

export default async function NewsAdminPage({ searchParams }: PageProps<"/admin/news">) {
  await requireAdmin();
  const sp = await searchParams;
  const pageRaw = typeof sp.page === "string" ? sp.page : "";
  const page = /^[1-9]\d{0,5}$/.test(pageRaw) ? Number(pageRaw) : 1;
  const { rows, total } = await listNewsAdmin(page);
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-h4">Xəbərlər</h1>
        <Link href="/admin/news/new" className="flex h-10 items-center rounded-[4px] bg-brand-950 px-6 text-body-md text-white">
          Yeni xəbər
        </Link>
      </div>
      <p className="mb-2 text-body-sm text-gray-500">Cəmi: {total}</p>
      <table className="w-full overflow-hidden rounded-[10px] bg-white text-left text-body-md">
        <thead className="bg-gray-50 text-body-sm text-gray-500">
          <tr>
            {["Başlıq (AZ)", "Status", "Dərc tarixi", "Yenilənib", "Əməliyyatlar"].map((h) => (
              <th key={h} className="px-4 py-3 font-normal">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-gray-500">Hələ xəbər yoxdur.</td>
            </tr>
          )}
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-gray-100">
              <td className="px-4 py-3">
                <Link href={`/admin/news/${r.id}`} className="underline">{r.title || "(başlıqsız)"}</Link>
              </td>
              <td className="px-4 py-3">{STATUS_LABELS[r.status]}</td>
              <td className="px-4 py-3 text-body-sm">{r.publishedAt ? formatDateTime(r.publishedAt) : "—"}</td>
              <td className="px-4 py-3 text-body-sm">{formatDateTime(r.updatedAt)}</td>
              <td className="px-4 py-3">
                <DeleteNewsButton id={r.id} title={r.title} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {pageCount > 1 && (
        <nav aria-label="Səhifələmə" className="mt-4 flex items-center gap-4 text-body-md">
          {page > 1 && <Link href={`/admin/news?page=${page - 1}`} className="underline">Əvvəlki 50</Link>}
          <span className="text-gray-500">{page} / {pageCount}</span>
          {page < pageCount && <Link href={`/admin/news?page=${page + 1}`} className="underline">Növbəti 50</Link>}
        </nav>
      )}
    </>
  );
}
