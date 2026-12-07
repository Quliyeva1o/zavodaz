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

/** schema.org JobPosting employmentType enum — the controller's own AZ option list (content-admin.ts) mapped onto it. */
const JOB_EMPLOYMENT_TYPE: Record<string, string> = { "Tam ştat": "FULL_TIME", "Yarım ştat": "PART_TIME", Məsafədən: "OTHER", Təcrübə: "INTERN" };

/** spec §7.2: Vakansiya → JobPosting (Google Jobs). */
export const jobPostingJsonLd = (
  v: { title: string; description: string; employmentType: string; publishedAt: Date | null; expiresAt: Date | null; salary: number | null; currency: string },
  opts: { url: string; factoryName: string; cityName: string | null },
) => ({
  "@context": "https://schema.org",
  "@type": "JobPosting",
  title: v.title,
  description: v.description,
  ...(v.publishedAt ? { datePosted: v.publishedAt.toISOString() } : {}),
  ...(v.expiresAt ? { validThrough: v.expiresAt.toISOString() } : {}),
  employmentType: JOB_EMPLOYMENT_TYPE[v.employmentType] ?? "OTHER",
  hiringOrganization: { "@type": "Organization", name: opts.factoryName },
  ...(opts.cityName ? { jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: opts.cityName, addressCountry: "AZ" } } } : {}),
  ...(v.salary
    ? { baseSalary: { "@type": "MonetaryAmount", currency: v.currency, value: { "@type": "QuantitativeValue", value: v.salary, unitText: "MONTH" } } }
    : {}),
  directApply: true,
  url: opts.url,
});

/** spec §7.2: Xəbər → NewsArticle. */
export const newsArticleJsonLd = (article: NewsArticle, opts: { url: string }) => ({
  "@context": "https://schema.org",
  "@type": "NewsArticle",
  headline: article.title,
  description: article.excerpt,
  image: [siteUrl + mediaSrc(article.cover, 960)],
  datePublished: article.publishedAt.toISOString(),
  dateModified: article.updatedAt.toISOString(),
  mainEntityOfPage: { "@type": "WebPage", "@id": opts.url },
  publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${siteUrl}/brand/logo-header@3x.webp` } },
});
