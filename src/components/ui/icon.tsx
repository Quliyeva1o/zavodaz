// Figma icons as static files: no JS, cached forever, colours exactly as drawn.
export type IconName =
  | "phone"
  | "user-white"
  | "caret-down"
  | "caret-right"
  | "whatsapp"
  | "list"
  | "close"
  | "check-circle"
  | "caret-up"
  | "caret-down-brand"
  | "asterisk"
  | "diamonds-four"
  | "crown-simple"
  | "phone-24"
  | "envelope-simple"
  | "warning-circle"
  | "notches"
  | "x-brand"
  | "check-brand"
  | "seal-check"
  | "star"
  | "star-half"
  | "funnel"
  | "caret-left"
  // Factory page (step 3), exported as SVG from the Figma UI on 2026-11-25/26 (the API was rate-limited):
  // GlobeSimple 331:10244, MapPin 331:10247, FilePdf 381:10826, DownloadSimple 381:10830, Play 368:12057
  // (backdrop blur dropped from the file, done in CSS). star-outline = Star component 368:11019 with the
  // "Qiymətləndir" button instance's size and colour (I368:11008;12:481: 20px, #494C5B).
  | "globe-simple"
  | "map-pin"
  | "star-outline"
  | "play"
  | "file-pdf"
  | "download-simple"
  // Kabinet Statistika (step 9, Tapşırıq 4), Figma "Şəxsi kabinet/Statistika" 459:16027.
  | "eye"
  | "note"
  // Home hero search field (step 4): MagnifyingGlass 24×24 component, exported from the Figma UI; drawn white with CSS `invert`.
  | "magnifying-glass"
  // News share row (step 5), Figma "Frame 120" 178:2791 (Facebook/LinkedIn/X/Telegram, 178:2794, 255:9990, 255:9992,
  // 178:2796 — the vector nodes don't resolve in the local JSON cache): official brand glyph on a `gray-100`
  // circle, same composition as `social-light-*`. Corrected 2026-12-24: an exported PNG of 178:2791 (not just the
  // inspect-script structural dump, which cannot see vector fills) showed `gray-500`, not the real brand colour —
  // the glyph is monochrome `gray-500` here, unlike `social-*`/`social-light-*` which do use brand colours.
  | "share-facebook"
  | "share-linkedin"
  | "share-x"
  | "share-telegram"
  // Auth screens (step 6) "Geriyə qayıt": Phosphor ArrowLeft (regular weight) — not in the local Figma
  // cache as a resolvable vector, drawn from the same icon family as the rest of the design system.
  | "arrow-left"
  // Step 8 deaktiv "Müraciət et" düyməsi (Figma 1247:52564, pulsuz tarif): Phosphor Lock — vector node
  // local keşdə həll olunmur (Figma API limitdə), eyni ikon ailəsindən çəkilib, rəng #B5B7C4 (gray-300).
  | "lock"
  // Vakansiya/məhsul müraciəti "CV Yükləyin" dropzone (Figma "Pop up" 235:8729/1247:52842): Phosphor
  // CloudArrowUp, vector node 235:8658 birbaşa Figma API-dən PNG/SVG export edilib (#5D6B9A).
  | "cloud-arrow-up";
export type SocialName = "facebook" | "instagram" | "linkedin" | "x" | "youtube" | "tiktok";

export function Icon({ name, size, className }: { name: IconName; size: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static SVG from Figma, already optimal
    <img src={`/icons/${name}.svg`} width={size} height={size} alt="" aria-hidden className={className} />
  );
}

export function SocialIcon({ name, variant = "dark", size, className }: { name: SocialName; variant?: "dark" | "light"; size?: number; className?: string }) {
  const file = variant === "light" ? `social-light-${name}` : `social-${name}`;
  const px = size ?? (variant === "light" ? 44 : 40);
  // eslint-disable-next-line @next/next/no-img-element -- static SVG from Figma
  return <img src={`/icons/${file}.svg`} width={px} height={px} alt="" aria-hidden className={className} />;
}
