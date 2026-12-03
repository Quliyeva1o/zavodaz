import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import type { Localized } from "@/i18n/config";
import { newsRowToRaw } from "@/features/news/admin";
import { factoryOptions, getNewsForEdit } from "@/features/news/admin-db";
import { NewsForm } from "../news-form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default async function EditNewsPage({ params, searchParams }: PageProps<"/admin/news/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [found, factories, sp] = await Promise.all([getNewsForEdit(id), factoryOptions(), searchParams]);
  if (!found) notFound();
  const { row, cover, gallery } = found;
  const initial = newsRowToRaw({
    slug: row.slug as Localized,
    title: row.title as Localized,
    excerpt: row.excerpt as Localized,
    body: row.body as Localized,
    videoUrl: row.videoUrl,
    factoryId: row.factoryId,
    publishedAt: row.publishedAt,
  });
  return (
    <>
      <h1 className="mb-6 text-h4">{(row.title as Localized).az || "(başlıqsız)"}</h1>
      <NewsForm
        id={id}
        initial={initial}
        cover={cover}
        gallery={gallery.map((g) => ({ id: g.mediaId, variants: g.variants }))}
        factories={factories}
        saved={sp.saved === "1"}
      />
    </>
  );
}
