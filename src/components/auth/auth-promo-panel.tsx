import { Logo } from "@/components/ui/logo";

/**
 * Figma repeats a full mini home-page mockup here (every auth frame, e.g. 780:43710, 725×837) purely
 * as decoration — it carries no information of its own. Rebuilding that nested page pixel for pixel
 * would duplicate the real home page for no reader benefit, so this is a simplified brand panel with
 * the same role (logo + tagline on the dark brand background) instead; it is not geometry-checked
 * against Figma (see tests/visual/targets.json — this region is excluded, reason noted there).
 */
export function AuthPromoPanel({ tagline }: { tagline: string }) {
  return (
    <div className="flex aspect-[725/837] w-full max-w-[725px] flex-col items-center justify-center gap-6 rounded-2xl bg-brand-950 p-10 text-center">
      <Logo variant="footer" />
      <p className="max-w-[360px] text-h3 text-white">{tagline}</p>
    </div>
  );
}
