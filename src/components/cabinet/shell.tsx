import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { Breadcrumb } from "@/components/page/breadcrumb";
import { CabinetSidebar } from "./sidebar";

/** Figma "Şəxsi kabinet" / "Tənzimləmələr" frame (447:11378): breadcrumb full width, then sidebar + content. */
export function CabinetShell({
  lang,
  t,
  current,
  crumb,
  name,
  username,
  typeLabel,
  children,
}: {
  lang: Locale;
  t: Dictionary;
  current: "main" | "products" | "vacancies" | "tariffs" | "stats" | "settings";
  crumb: string;
  name: string;
  username: string | null;
  typeLabel: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 py-6 lg:px-[60px] lg:py-8">
      <Breadcrumb label={t.breadcrumb} items={[{ label: t.nav.home, href: href("home", lang) }, { label: crumb }]} />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <CabinetSidebar lang={lang} t={t.cabinet} current={current} name={name} username={username} typeLabel={typeLabel} />
        <div className="flex min-w-0 flex-1 flex-col gap-8">{children}</div>
      </div>
    </main>
  );
}
