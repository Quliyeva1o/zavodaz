import { Suspense } from "react";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { requireFactory } from "@/lib/auth";

/**
 * Minimal cabinet guard (step 6): any signed-in factory account with no pending forced password
 * change may pass (`requireFactory` sends anyone else to `/daxil-ol` or `/sifre-berpa`). The real
 * sidebar + sub-pages (Figma "İstifadəçi profili / Dashboard", 405:12083) are step 7+.
 * `requireFactory` reads the session cookie at request time (Cache Components: needs a Suspense
 * boundary, same as the admin panel layout).
 */
export default function CabinetLayout({ children, params }: LayoutProps<"/[lang]/cabinet">) {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center" />}>
      <Gate params={params}>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  await requireFactory(lang as Locale);
  return children;
}
