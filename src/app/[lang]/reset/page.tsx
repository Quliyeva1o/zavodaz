import type { Metadata } from "next";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";
import { getSessionUser } from "@/lib/auth";
import { ForcedNewPasswordForm } from "@/components/auth/forced-new-password-form";
import { ForgotPasswordWizard } from "@/components/auth/forgot-password-wizard";

export async function generateMetadata({ params }: PageProps<"/[lang]/reset">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  return pageMetadata({ route: "reset", lang, title: dict(lang).auth.reset.emailTitle });
}

/**
 * One URL, two screens (spec's 3-route budget — `/sifre-berpa` covers both): a signed-in account
 * with a pending forced change (temporary password from `/qeydiyyat` or `/daxil-ol`, step 6 R2/spec
 * §9.1 bənd 3) goes straight to the new-password form, no code; anyone else gets the "unutdum"
 * wizard. `getSessionUser()` reads the session cookie at request time (Cache Components: Suspense).
 */
export default function ResetPasswordPage({ params }: PageProps<"/[lang]/reset">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Gate params={params} />
    </Suspense>
  );
}

async function Gate({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Locale;
  const t = dict(lang).auth;
  const user = await getSessionUser();
  if (user?.role === "factory" && user.mustChangePassword) {
    return <ForcedNewPasswordForm lang={lang} t={t} />;
  }
  return <ForgotPasswordWizard lang={lang} t={t} />;
}
