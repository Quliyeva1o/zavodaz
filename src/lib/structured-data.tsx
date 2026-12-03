import type { Locale } from "@/i18n/config";
import { SITE_NAME } from "@/features/pages/seo-title";
import { SOCIALS } from "@/features/settings/links";
import type { SiteSettings } from "@/features/settings/schema";
import type { NewsArticle } from "@/features/news/queries";
import { href } from "@/i18n/routes";
import { mediaSrc } from "@/features/media/url";
import { siteUrl } from "@/lib/seo";

export { JsonLd } from "./json-ld";

export const breadcrumbJsonLd = (items: { name: string; url: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: siteUrl + it.url })),
});

export const faqJsonLd = (items: { question: string; answer: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
});

/** Home page: the site as a WebSite with a SearchAction (sitelinks search box); the target is the search page of the language. */
export const websiteJsonLd = (lang: Locale) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: siteUrl + href("home", lang),
  inLanguage: lang,
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: `${siteUrl}${href("search", lang)}?q={search_term_string}` },
    "query-input": "required name=search_term_string",
  },
});

/** Home page: Zavod.az itself as an Organization (a factory's own Organization is `organizationJsonLd` in features/factory/view.ts). */
export const siteOrganizationJsonLd = (settings: SiteSettings) => {
  const sameAs = SOCIALS.map((k) => settings.socials[k]).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: siteUrl,
    logo: `${siteUrl}/brand/logo-header@3x.webp`,
    ...(sameAs.length ? { sameAs } : {}),
  };
};

/** spec §7.2: Xəbər → NewsArticle. */
export const newsArticleJsonLd = (article: NewsArticle, opts: { url: string }) => ({
  "@context": "https://schema.org",
  "@type": "NewsArticle",
  headline: article.title,
  description: article.excerpt,
  image: [siteUrl + mediaSrc(article.cover, 960)],
  datePublished: article.publishedAt.toISOString(),
  dateModified: article.publishedAt.toISOString(),
  mainEntityOfPage: { "@type": "WebPage", "@id": opts.url },
  publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${siteUrl}/brand/logo-header@3x.webp` } },
});
