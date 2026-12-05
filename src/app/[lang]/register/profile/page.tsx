import { redirect } from "next/navigation";
import { Suspense } from "react";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";
import { profileToRaw } from "@/features/cabinet/profile-schema";
import { dictOptions } from "@/features/factories/admin-db";
import { listFactoryGallery } from "@/features/factory/admin-content-db";
import { Breadcrumb } from "@/components/page/breadcrumb";
import { ProfileForm } from "@/components/cabinet/profile-form";

/**
 * No `generateMetadata`: this page requires a session (like `/kabinet`), and `robots.ts` already closes
 * the whole `register` prefix to crawlers (spec §7.3) — a canonical pointing at `/qeydiyyat` would be wrong.
 *
 * Post-registration anket (Figma "Qeydiyyatdan sonra profilin qurulması", 447:12524 breadcrumb
 * "Ana səhifə / Qeydiyyat / Şəxsi kabinetin qurulması") — outside `/kabinet` (R7). Shown once, right
 * after the forced first-login password change; `/kabinet/layout.tsx` redirects here until it is saved.
 * Already-set-up factories land back on `/kabinet` instead of seeing the form again. `requireFactory`
 * reads the session cookie at request time (Cache Components: needs a Suspense boundary, same as
 * `/sifre-berpa` and the cabinet layout).
 */
export default function RegisterProfilePage({ params }: PageProps<"/[lang]/register/profile">) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Gate params={params} />
    </Suspense>
  );
}

async function Gate({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found) redirect(href("login", lang));
  if (found.factory.profileSetupDone) redirect(href("cabinet", lang));

  const [options, images] = await Promise.all([dictOptions(), listFactoryGallery(found.factory.id)]);

  return (
    <main className="mx-auto flex w-full max-w-[800px] flex-col gap-8 px-4 py-6 lg:py-10">
      <Breadcrumb
        label={t.breadcrumb}
        items={[{ label: t.nav.home, href: href("home", lang) }, { label: t.cabinet.profile.crumb, href: href("register", lang) }, { label: t.cabinet.profile.title }]}
      />
      <div className="flex flex-col gap-2">
        <h1 className="text-h3 text-brand-950">{t.cabinet.profile.title}</h1>
        <p className="text-body-md text-gray-700">{t.cabinet.profile.intro}</p>
      </div>
      <ProfileForm lang={lang} t={t.cabinet.profile} dict={t} initial={profileToRaw(found.factory)} options={options} images={images} redirectOnSuccess />
    </main>
  );
}
