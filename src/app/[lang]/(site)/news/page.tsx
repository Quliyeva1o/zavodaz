import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { getNewsList } from "@/features/news/queries";
import { parseNewsListParams } from "@/features/news/params";
import { pageMetadata } from "@/lib/seo";
import { PageShell } from "@/components/page/page-shell";
import { NewsListGrid } from "@/components/news/news-list-grid";

// Blocking render (same R12 ruling as the search page): the list must be in the HTML without JavaScript, and it
// reads `searchParams` (`?n=`) directly, which Cache Components otherwise requires wrapping in <Suspense> for.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/news">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const t = dict(lang).news;
  return pageMetadata({ route: "news", lang, title: t.title, description: t.description });
}

/**
 * Figma "Xəbərlər" 165:2426 (desktop) / 704:19938 (mobile): breadcrumb, title, the card grid (NewsListGrid).
 * The bottom banner is the shared `footer` slot every page already gets (src/app/[lang]/layout.tsx).
 * Empty list: a short text, no grid/button.
 */
export default async function NewsListPage({ params, searchParams }: PageProps<"/[lang]/news">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang).news;
  const { n } = parseNewsListParams(await searchParams);
  const { items, total } = await getNewsList(lang, n);
  return (
    <PageShell lang={lang} title={t.title} currentPath={href("news", lang)} figma="news-list">
      {items.length > 0 ? <NewsListGrid lang={lang} items={items} n={n} total={total} /> : <p className="text-body-md text-gray-700">{t.empty}</p>}
    </PageShell>
  );
}
