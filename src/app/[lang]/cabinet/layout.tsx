import { redirect } from "next/navigation";
import { Suspense } from "react";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { registerProfileHref } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";

/**
 * Cabinet guard: any signed-in factory account with no pending forced password change may pass
 * (`requireFactory` sends anyone else to `/daxil-ol` or `/sifre-berpa`); one that has never saved the
 * post-registration anket (step 7) is sent to `/qeydiyyat/profil` instead — it lives outside `/kabinet`,
 * so this never loops. `requireFactory` reads the session cookie at request time (Cache Components:
 * needs a Suspense boundary, same as the admin panel layout). Cache Components re-renders this layout
 * only once per navigation into the segment, not on every sub-page switch, so pages that need the
 * factory row re-fetch it themselves too (`getMyFactory` is request-memoised, so that costs no extra
 * query within the same request).
 */
export default function CabinetLayout({ children, params }: LayoutProps<"/[lang]/cabinet">) {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center" />}>
      <Gate params={params}>{children}</Gate>
    </Suspense>
  );
}

async function Gate({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: langRaw } = await params;
  const lang = langRaw as Locale;
  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found || !found.factory.profileSetupDone) redirect(registerProfileHref(lang));
  return children;
}
