import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cabinetPath, href } from "@/i18n/routes";
import { factoryLogout } from "@/features/auth/actions";

/**
 * Figma "Dashboard" sidebar (447:11989): 400 wide, r16, gray-50 fill, padding 10/10/20/10, gap 20.
 * Top card: avatar circle (72×72) + name (20/26 medium) + username (16/24 gray-500) + type badge pill.
 * Nav cells (380×52, r6, gap 6): active = white bg + brand-950 text, inactive = gray-50 bg + gray-700.
 * Məhsullar (step 8) is a real link; Vakansiyalar (step 8, Tapşırıq 3), Tariflər/Statistika (step 9) have
 * no page yet — shown disabled ("tezliklə"), R4 of the step-7 plan. No dedicated icon has been exported
 * from Figma for these cells yet (text-only, see docs/11-addim-7-kabinet-plan.md, Tapşırıq 5).
 */
export function CabinetSidebar({
  lang,
  t,
  current,
  name,
  username,
  typeLabel,
}: {
  lang: Locale;
  t: Dictionary["cabinet"];
  current: "main" | "products" | "vacancies" | "settings";
  name: string;
  username: string | null;
  typeLabel: string;
}) {
  const cell = (active: boolean) => `flex min-h-[52px] items-center rounded-[6px] px-5 py-3.5 text-subtitle-2s ${active ? "bg-white text-brand-950" : "bg-gray-50 text-gray-700"}`;
  const disabledCell = "flex min-h-[52px] items-center justify-between gap-2 rounded-[6px] px-5 py-3.5 text-subtitle-2s text-gray-500";

  return (
    <nav aria-label={t.nav.main} className="flex w-full flex-col gap-5 rounded-[16px] bg-gray-50 p-2.5 pb-5 lg:w-[400px] lg:shrink-0">
      <div className="flex flex-col gap-4 rounded-[6px] bg-white p-5">
        <span aria-hidden className="size-[72px] rounded-full border-4 border-white bg-brand-200" />
        <div className="flex flex-col gap-1.5">
          <p className="text-subtitle-1-medium text-brand-950">{name}</p>
          {username && <p className="text-body-md text-gray-500">{username}</p>}
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-gray-50 px-2.5 py-1.5 text-label-xs text-gray-700">{typeLabel}</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <a href={href("cabinet", lang)} className={cell(current === "main")}>
          {t.nav.main}
        </a>
        <a href={cabinetPath("products", lang)} className={cell(current === "products")}>
          {t.nav.products}
        </a>
        <span aria-disabled className={disabledCell}>
          {t.nav.vacancies}
          <span className="text-label-xs text-gray-400">{t.nav.soon}</span>
        </span>
        <span aria-disabled className={disabledCell}>
          {t.nav.tariffs}
          <span className="text-label-xs text-gray-400">{t.nav.soon}</span>
        </span>
        <span aria-disabled className={disabledCell}>
          {t.nav.stats}
          <span className="text-label-xs text-gray-400">{t.nav.soon}</span>
        </span>
      </div>

      <hr className="border-gray-200" />

      <div className="flex flex-col gap-1.5">
        <a href={cabinetPath("settings", lang)} className={cell(current === "settings")}>
          {t.nav.settings}
        </a>
        <form action={factoryLogout}>
          <input type="hidden" name="lang" value={lang} />
          <button type="submit" className={`${cell(false)} w-full text-left`}>
            {t.logout}
          </button>
        </form>
      </div>
    </nav>
  );
}
