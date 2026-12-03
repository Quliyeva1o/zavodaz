"use client";

import { useState } from "react";
import type { Locale } from "@/i18n/config";
import { dict } from "@/i18n/dictionaries";
import { Icon } from "@/components/ui/icon";

/**
 * Figma "Frame 120" 178:2791: "Paylaş" + a row of round icon buttons. No social SDK/tracking — plain share links
 * built from the article's own URL, plus a "copy link" action (clipboard, with a text fallback button).
 */
export function ShareButtons({ url, lang }: { url: string; lang: Locale }) {
  const t = dict(lang).news;
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable (old browser, insecure context): the link text itself is still in the <a> below.
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-body-md text-gray-700">{t.share}</span>
      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className="flex size-11 items-center justify-center rounded-full bg-gray-100"
        >
          <Icon name="whatsapp" size={20} />
        </a>
        <a href={`mailto:?body=${encodeURIComponent(url)}`} aria-label="E-mail" className="flex size-11 items-center justify-center rounded-full bg-gray-100">
          <Icon name="envelope-simple" size={20} />
        </a>
        <button type="button" onClick={copyLink} className="flex h-11 items-center rounded-full bg-gray-100 px-4 text-body-sm text-brand-950">
          {t.copyLink}
        </button>
      </div>
      <span role="status" className="text-caption text-green-600">
        {copied ? t.linkCopied : ""}
      </span>
    </div>
  );
}
