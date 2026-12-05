import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href, cabinetPath } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";
import { profileToRaw } from "@/features/cabinet/profile-schema";
import { getNotificationPrefs } from "@/features/cabinet/notifications";
import { dictOptions } from "@/features/factories/admin-db";
import { listFactoryGallery } from "@/features/factory/admin-content-db";
import { CabinetShell } from "@/components/cabinet/shell";
import { ProfileForm } from "@/components/cabinet/profile-form";
import { SettingsPasswordTab } from "@/components/cabinet/settings-password-tab";
import { SettingsNewsletterTab } from "@/components/cabinet/settings-newsletter-tab";

const TABS = ["profile", "password", "newsletter"] as const;
type Tab = (typeof TABS)[number];

/**
 * Tənzimləmələr (Figma 540:15052 / 1149:52457 / 561:15955): 3 tabs via `?tab=`, plain links (work
 * without JavaScript) — "Şəxsi kabineti tənzimlə" reuses the anket's own `ProfileForm` with the
 * fərdi URL field added (R5); "Şifrəni dəyiş" and "Xəbər bülleteni" are their own small forms.
 */
export default async function CabinetSettingsPage({ params, searchParams }: PageProps<"/[lang]/cabinet/settings">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const tabParam = (await searchParams).tab;
  const tab: Tab = (TABS as readonly string[]).includes(String(tabParam)) ? (tabParam as Tab) : "profile";

  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found) redirect(href("login", lang));

  const settingsHref = (t2: Tab) => (t2 === "profile" ? cabinetPath("settings", lang) : `${cabinetPath("settings", lang)}?tab=${t2}`);
  const tabClass = (active: boolean) => `px-4 py-2.5 text-subtitle-2s ${active ? "border-b-2 border-brand-950 text-brand-950" : "text-gray-500 hover:text-brand-950"}`;

  return (
    <CabinetShell lang={lang} t={t} current="settings" crumb={t.cabinet.nav.settings} name={found.factory.name} username={user.username} typeLabel={t.factoryType[found.factory.type]}>
      <h1 className="text-h4 text-brand-950">{t.cabinet.nav.settings}</h1>
      <nav aria-label={t.cabinet.nav.settings} className="flex gap-2 border-b border-gray-200">
        <a href={settingsHref("profile")} aria-current={tab === "profile" ? "page" : undefined} className={tabClass(tab === "profile")}>
          {t.cabinet.settings.tabs.profile}
        </a>
        <a href={settingsHref("password")} aria-current={tab === "password" ? "page" : undefined} className={tabClass(tab === "password")}>
          {t.cabinet.settings.tabs.password}
        </a>
        <a href={settingsHref("newsletter")} aria-current={tab === "newsletter" ? "page" : undefined} className={tabClass(tab === "newsletter")}>
          {t.cabinet.settings.tabs.newsletter}
        </a>
      </nav>

      {tab === "profile" && <ProfileTab lang={lang} t={t} factory={found} />}
      {tab === "password" && <SettingsPasswordTab lang={lang} t={t.cabinet.settings.password} />}
      {tab === "newsletter" && <NewsletterTab lang={lang} t={t.cabinet} userId={user.id} />}
    </CabinetShell>
  );
}

async function ProfileTab({ lang, t, factory }: { lang: Locale; t: ReturnType<typeof dict>; factory: NonNullable<Awaited<ReturnType<typeof getMyFactory>>> }) {
  const [options, images] = await Promise.all([dictOptions(), listFactoryGallery(factory.factory.id)]);
  return (
    <ProfileForm
      lang={lang}
      t={t.cabinet.profile}
      dict={t}
      initial={profileToRaw(factory.factory)}
      options={options}
      images={images}
      redirectOnSuccess={false}
      customSlug={factory.factory.customSlug ?? ""}
    />
  );
}

async function NewsletterTab({ lang, t, userId }: { lang: Locale; t: ReturnType<typeof dict>["cabinet"]; userId: string }) {
  const initial = await getNotificationPrefs(userId);
  return <SettingsNewsletterTab lang={lang} t={t} initial={initial} />;
}
