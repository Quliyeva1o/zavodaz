import { redirect } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { href } from "@/i18n/routes";
import { requireFactory } from "@/lib/auth";
import { getMyFactory } from "@/features/cabinet/queries";
import { getFactoryStatsSummary } from "@/features/stats/queries";
import { CabinetShell } from "@/components/cabinet/shell";
import { Icon, type IconName } from "@/components/ui/icon";

/** Kabinet "Statistika" (docs/13 Tapşırıq 4; Figma 459:16027): 4 all-time totals, no period filter yet (R5). */
export default async function CabinetStatsPage({ params }: PageProps<"/[lang]/cabinet/stats">) {
  const lang = (await params).lang as Locale;
  const t = dict(lang);
  const user = await requireFactory(lang);
  const found = await getMyFactory(user.id);
  if (!found) redirect(href("login", lang));

  const summary = await getFactoryStatsSummary(found.factory.id);
  const st = t.cabinet.stats;
  const cards: { icon: IconName; label: string; value: string }[] = [
    { icon: "eye", label: st.views, value: String(summary.views) },
    { icon: "globe-simple", label: st.websiteClicks, value: String(summary.websiteClicks) },
    { icon: "note", label: st.applications, value: String(summary.applications) },
    { icon: "star", label: st.rating, value: summary.rating.toFixed(1) },
  ];

  return (
    <CabinetShell lang={lang} t={t} current="stats" crumb={t.cabinet.nav.stats} name={found.factory.name} username={user.username} typeLabel={t.factoryType[found.factory.type]}>
      <section className="flex flex-col gap-4">
        <h1 className="text-h4 text-brand-950">{st.title}</h1>
      </section>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {cards.map((c) => (
          <div key={c.label} className="flex flex-col gap-8 rounded-[10px] border border-gray-200 bg-white p-4">
            <div className="flex flex-col gap-3">
              <Icon name={c.icon} size={24} />
              <p className="text-subtitle-1-medium text-gray-700">{c.label}</p>
            </div>
            <p className="text-h2 text-brand-950">{c.value}</p>
          </div>
        ))}
      </div>
    </CabinetShell>
  );
}
