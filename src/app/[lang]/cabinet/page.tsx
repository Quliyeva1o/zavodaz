import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { requireFactory } from "@/lib/auth";
import { factoryLogout } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";

/**
 * Step 6 placeholder — the real cabinet (media, statistics, products, vacancies, …) is step 7+.
 * Calls `requireFactory` itself (not just the layout): Cache Components re-renders the layout only
 * once per navigation into the segment, not on every sub-page switch (step 7+ adds more under
 * `/kabinet`), so each page re-checks `mustChangePassword`/`status` on its own. `getSessionUser` is
 * request-memoised (`cache()`), so this costs no extra query beyond the layout's own check.
 */
export default async function CabinetPage({ params }: PageProps<"/[lang]/cabinet">) {
  const { lang } = await params;
  const t = dict(lang as Locale).cabinet;
  const user = await requireFactory(lang as Locale);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4">
      <h1 className="text-h3 text-brand-950">{t.welcome.replace("{name}", user.name)}</h1>
      <form action={factoryLogout}>
        <input type="hidden" name="lang" value={lang} />
        <Button type="submit" variant="primary" size="lg">
          {t.logout}
        </Button>
      </form>
    </main>
  );
}
