import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";
import { RegistrationWizard } from "@/components/auth/registration-wizard";

export async function generateMetadata({ params }: PageProps<"/[lang]/register">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  return pageMetadata({ route: "register", lang, title: dict(lang).auth.register.step1.title });
}

export default async function RegisterPage({ params }: PageProps<"/[lang]/register">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  return <RegistrationWizard lang={lang} t={t.auth} typeLabels={t.factoryType} />;
}
