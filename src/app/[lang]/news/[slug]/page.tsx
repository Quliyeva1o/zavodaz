import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { defaultLocale, locales } from "@/i18n/config";
import { href, newsHref } from "@/i18n/routes";
import { getNewsBySlug, getRelatedNews } from "@/features/news/queries";
import { youtubeVideoId } from "@/features/factory/content-admin";
import { formatDay } from "@/features/factory/view";
import { mediaSrc, mediaSrcSet } from "@/features/media/url";
import { siteName, siteUrl } from "@/lib/seo";
import { breadcrumbJsonLd, JsonLd, newsArticleJsonLd } from "@/lib/structured-data";
import { BannerSlot } from "@/components/layout/banner-slot";
import { Breadcrumb } from "@/components/page/breadcrumb";
import { Prose } from "@/components/ui/prose";
import { NewsGallery } from "@/components/news/news-gallery";
import { RelatedNews } from "@/components/news/related-news";
import { ShareButtons } from "@/components/news/share-buttons";
import { VideoFacade } from "@/components/factory/video-facade";

// On-demand ISR, not built at build time (spec §3, same as the factory page): blocking render for an unknown slug.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/news/[slug]">): Promise<Metadata> {
  const { lang: l, slug } = await params;
  const lang = l as Locale;
  const article = await getNewsBySlug(slug, lang);
  if (!article) return {};
  const urls = Object.fromEntries(locales.map((loc) => [loc, newsHref(article.slugs[loc], loc)])) as Record<Locale, string>;
  return {
    title: article.title,
    description: article.excerpt || undefined,
    alternates: { canonical: urls[lang], languages: { ...urls, "x-default": urls[defaultLocale] } },
    openGraph: {
      type: "article",
      siteName,
      title: article.title,
      description: article.excerpt || undefined,
      url: urls[lang],
      images: [mediaSrc(article.cover, 960)],
    },
  };
}

/**
 * Figma "Xəbərlər daxili" 174:2283 (desktop) / 704:20240 (mobile): breadcrumb, two columns 840 + 60 + 420 — cover,
 * date+title, body, gallery (if any), video (if any), Paylaş on the left; "Oxşar xəbərlər" (3) + the `news-sidebar`
 * banner (desktop only) on the right. Mobile stacks the columns, the sidebar banner does not appear at all.
 */
export default async function NewsDetailPage({ params }: PageProps<"/[lang]/news/[slug]">) {
  const { lang: l, slug } = await params;
  const lang = l as Locale;
  const t = dict(lang);
  const article = await getNewsBySlug(slug, lang);
  if (!article) notFound();
  const related = await getRelatedNews(article.id, lang);
  const url = siteUrl + newsHref(article.slug, lang);
  const videoId = article.videoUrl ? youtubeVideoId(article.videoUrl) : null;

  return (
    <main data-figma="news-detail" className="container-site mt-5 mb-[60px] flex flex-col gap-8 lg:mt-[30px] lg:mb-[120px]">
      <JsonLd data={newsArticleJsonLd(article, { url })} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.nav.home, url: href("home", lang) },
          { name: t.news.crumb, url: href("news", lang) },
          { name: article.title, url },
        ])}
      />
      <Breadcrumb
        items={[
          { label: t.nav.home, href: href("home", lang) },
          { label: t.news.crumb, href: href("news", lang) },
          { label: article.title },
        ]}
        label={t.breadcrumb}
      />
      <div className="flex flex-col gap-[60px] lg:grid lg:grid-cols-[minmax(0,840fr)_minmax(0,420fr)] lg:items-start lg:gap-x-[60px] lg:gap-y-0">
        <article className="flex min-w-0 flex-col gap-[30px]">
          <div
            className="relative aspect-[840/505] w-full overflow-hidden rounded-2xl bg-photo-placeholder bg-cover"
            style={{ backgroundImage: `url("${article.cover.blur}")` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- own /media route with WebP variants and blur placeholder */}
            <img
              src={mediaSrc(article.cover, 960)}
              srcSet={mediaSrcSet(article.cover)}
              sizes="(min-width:1024px) 840px, 100vw"
              alt=""
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-body-sm text-gray-500">{formatDay(article.publishedAt)}</span>
            <h1 className="text-mob-subtitle text-brand-950 lg:text-h3">{article.title}</h1>
          </div>
          <Prose text={article.body} />
          <NewsGallery images={article.gallery} />
          {videoId && (
            <VideoFacade id={videoId} label={t.factory.play.replace("{name}", article.title)} className="aspect-[840/505] w-full" playClass="size-[60px] lg:size-[90px]" />
          )}
          <ShareButtons url={url} title={article.title} lang={lang} />
        </article>
        <div className="flex flex-col gap-[30px] lg:col-start-2 lg:row-start-1">
          <RelatedNews lang={lang} items={related} />
          <BannerSlot slot="news-sidebar" lang={lang} variant="vertical" aspect="420/574" />
        </div>
      </div>
    </main>
  );
}
