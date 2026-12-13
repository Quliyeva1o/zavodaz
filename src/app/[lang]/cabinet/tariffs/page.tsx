import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";
import { getBillingSettings, getFactoryTariffState } from "@/features/billing/queries";
import { getTariffs } from "@/features/tariffs/queries";
import { formatDateOnly } from "@/lib/date-only";
import { CabinetShell } from "@/components/cabinet/shell";
import { CabinetTariffCard } from "@/components/cabinet/tariff-card";

/**
 * Kabinet "Tariflər" (docs/13 Tapşırıq 2; Figma 473:16210 pulsuz / 493:13527 aktiv): always shows the two
 * paid plans (Premium/VİP — the free plan has no card here, same as the public Tariflər page), the
 * factory's own plan as "Aktiv Tarif" instead of a join button. `?plan=` (set by `features/tariffs/join.ts`,
 * already live on the public Tariflər/home "İndi qoşul" links for a signed-in factory) auto-opens that
 * plan's join modal, so "İndi qoşul" out there does not silently land on a page with nothing happening.
 */
export default async function CabinetTariffsPage({ params, searchParams }: PageProps<"/[lang]/cabinet/tariffs">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found) redirect(href("login", lang));
  const autoOpenPlan = String((await searchParams).plan ?? "");

  const [tariffState, plans, billing] = await Promise.all([getFactoryTariffState(found.factory.id), getTariffs(), getBillingSettings()]);

  const paidPlans = plans.filter((p) => p.priceMonthQ > 0);
  const currentCode = tariffState?.tariffCode ?? "standart";
  const currentPlan = plans.find((p) => p.code === currentCode);
  const tt = t.cabinet.tariffs;

  const intro = currentCode === "standart" ? tt.introFree : tt.introActive.replace("{plan}", currentPlan?.name[lang] || currentPlan?.name.az || currentCode);

  return (
    <CabinetShell lang={lang} t={t} current="tariffs" crumb={t.cabinet.nav.tariffs} name={found.factory.name} username={user.username} typeLabel={t.factoryType[found.factory.type]}>
      <section className="flex flex-col gap-4">
        <h1 className="text-h4 text-brand-950">{tt.title}</h1>
        <p className="max-w-2xl text-body-md text-gray-700">{intro}</p>
      </section>
      <div className="flex flex-col gap-6 lg:flex-row">
        {paidPlans.map((plan) => {
          const isActive = plan.code === currentCode;
          const untilLabel = isActive ? (tariffState?.tariffUntil ? tt.activeUntil.replace("{date}", formatDateOnly(tariffState.tariffUntil)) : tt.activeBadge) : null;
          return (
            <CabinetTariffCard
              key={plan.code}
              lang={lang}
              plan={plan}
              isActive={isActive}
              activeUntilLabel={untilLabel}
              billing={billing}
              t={tt}
              autoOpen={!isActive && plan.code === autoOpenPlan}
            />
          );
        })}
      </div>
    </CabinetShell>
  );
}
