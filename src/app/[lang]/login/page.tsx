import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";
import { LoginForm } from "@/components/auth/login-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  return pageMetadata({ route: "login", lang, title: dict(lang).auth.login.title });
}

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const lang = (await params).lang as Locale;
  return <LoginForm lang={lang} t={dict(lang).auth} />;
}
