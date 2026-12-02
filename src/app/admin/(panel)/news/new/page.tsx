import { requireAdmin } from "@/lib/auth";
import { factoryOptions } from "@/features/news/admin-db";
import { NewsForm } from "../news-form";

const BLANK = { slug: { az: "", en: "", ru: "" }, title: { az: "", en: "", ru: "" }, excerpt: { az: "", en: "", ru: "" }, body: { az: "", en: "", ru: "" }, videoUrl: "", factoryId: "", publishedAt: "" };

export default async function NewNewsPage() {
  await requireAdmin();
  const factories = await factoryOptions();
  return (
    <>
      <h1 className="mb-6 text-h4">Yeni xəbər</h1>
      <NewsForm id={null} initial={BLANK} cover={null} gallery={[]} factories={factories} saved={false} />
    </>
  );
}
