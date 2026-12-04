import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { AuthPromoPanel } from "./auth-promo-panel";

/**
 * Shared frame for every auth screen (Figma "Daxil Ol/Qeydiyyatdan keç" section, 405:10983 — e.g.
 * 414:13372 "Daxil ol", 420:13592 "Qeydiyyata müraciət"): a 565px-wide column (back link, the screen's
 * own content, then a footer line) pinned to the left, and a decorative brand panel filling the rest
 * on large screens (hidden on mobile — Figma's mobile frames, e.g. 781:52634, show the form only).
 * Rendered outside the `(site)` route group, so no header/footer wraps it (Figma draws these as
 * standalone screens).
 */
type Back = { label: string } & ({ href: string; onClick?: never } | { href?: never; onClick: () => void });

export function AuthShell({ figma, back, tagline, footer, children }: { figma: string; back: Back; tagline: string; footer: ReactNode; children: ReactNode }) {
  const backLink = (
    <>
      <Icon name="arrow-left" size={20} />
      {back.label}
    </>
  );
  return (
    <main data-figma={figma} className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col gap-10 px-4 py-6 lg:flex-row lg:items-stretch lg:gap-[60px] lg:px-0 lg:py-0 lg:pl-[30px]">
      <div className="flex w-full flex-col gap-10 lg:w-[565px] lg:shrink-0 lg:justify-between lg:py-[30px]">
        {back.onClick ? (
          <button type="button" onClick={back.onClick} className="inline-flex w-fit items-center gap-1.5 text-body-md text-brand-950">
            {backLink}
          </button>
        ) : (
          <a href={back.href} className="inline-flex w-fit items-center gap-1.5 text-body-md text-brand-950">
            {backLink}
          </a>
        )}
        <div className="flex flex-1 flex-col justify-center gap-8 lg:flex-none">{children}</div>
        {footer}
      </div>
      <div className="hidden shrink-0 items-center justify-center p-[30px] lg:flex lg:flex-1">
        <AuthPromoPanel tagline={tagline} />
      </div>
    </main>
  );
}
