import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { Icon, type IconName } from "@/components/ui/icon";

/**
 * Figma "Frame 120" 178:2791: "Paylaş" + 4 round icon buttons. Confirmed via the Figma UI (178:2794, 255:9990,
 * 255:9992, 178:2796 — the vectors don't resolve in the local JSON cache): Facebook, LinkedIn, X, Telegram, in
 * that order. No social SDK/tracking — each is a plain share-intent link built from the article's own URL.
 */
export function ShareButtons({ url, title, lang }: { url: string; title: string; lang: Locale }) {
  const t = dict(lang).news;
  const u = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const platforms: { name: IconName; label: string; href: string }[] = [
    { name: "share-facebook", label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "share-linkedin", label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: "share-x", label: "X", href: `https://twitter.com/intent/tweet?url=${u}&text=${text}` },
    { name: "share-telegram", label: "Telegram", href: `https://t.me/share/url?url=${u}&text=${text}` },
  ];

  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-body-md text-gray-700">{t.share}</span>
      <div className="flex items-center gap-2.5">
        {platforms.map((p) => (
          <a key={p.name} href={p.href} target="_blank" rel="noopener noreferrer" aria-label={p.label}>
            <Icon name={p.name} size={44} />
          </a>
        ))}
      </div>
    </div>
  );
}
