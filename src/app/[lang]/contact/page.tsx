import type { Metadata } from "next";
import { pick, type Locale } from "@/i18n/config";
import { href } from "@/i18n/routes";
import { getPage } from "@/features/pages/queries";
import { staticPageMetadata } from "@/lib/seo";
import { PageShell } from "@/components/page/page-shell";
import { ContactSection } from "@/components/contact/contact-section";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  return staticPageMetadata("contact", (await params).lang as Locale);
}

/** The page lays out its own h1 inside the ContactSection (Figma 153:4374), so PageShell prints only the breadcrumb. */
export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const lang = (await params).lang as Locale;
  const page = await getPage("contact");
  return (
    <PageShell lang={lang} title={pick(page.title, lang)} currentPath={href("contact", lang)} figma="contact" heading={false}>
      <ContactSection lang={lang} />
    </PageShell>
  );
}
