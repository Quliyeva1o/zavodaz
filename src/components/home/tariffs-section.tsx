import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { getTariffs } from "@/features/tariffs/queries";
import { TariffCard } from "@/components/tariffs/tariff-card";

/**
 * Figma 38:1216 (desktop: title H2 centred, 50 below it three 427 cards in a row, gap 20) and 680:19955 (mobile: title 24/29.76,
 * 16 below it the cards in a column, gap 20). The cards and their join links are the tariffs page's.
 */
export async function TariffsSection({ lang }: { lang: Locale }) {
  const plans = await getTariffs();
  return (
    <section data-figma="home-tariffs" aria-labelledby="home-tariffs-title">
      <h2 id="home-tariffs-title" className="text-mob-h2 text-brand-950 lg:text-center lg:text-h2">
        {dict(lang).home.tariffs}
      </h2>
      <div data-figma="home-tariffs-cards" className="mt-4 flex flex-col gap-5 lg:mt-[50px] lg:flex-row">
        {plans.map((p) => (
          <TariffCard key={p.code} plan={p} lang={lang} joinHref={`/api/join?plan=${p.code}&lang=${lang}`} />
        ))}
      </div>
    </section>
  );
}
