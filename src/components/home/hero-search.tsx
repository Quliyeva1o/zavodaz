"use client";

import { useRef } from "react";
import type { Locale } from "@/i18n/config";
import { Icon } from "@/components/ui/icon";
import { useLazy } from "@/components/ui/use-lazy";

type Props = { lang: Locale; action: string; t: { label: string; placeholder: string; button: string; suggestions: string } };

/**
 * Figma 102:2067 (desktop: field 555×60, white at 8% with a backdrop blur, r5.5, padding 13.9/16.6, MagnifyingGlass 28, text
 * 22.18; "Axtar" 124×60 white r4, gap 16) and 669:18687 (mobile: both 288×40, stacked, gap 16, icon 24, text 16).
 * A plain GET form to the search page: it works without JavaScript. The live suggestions (spec 9.7) are a separate chunk
 * requested by the first focus (`SearchSuggestions` attaches itself to this input), so they cost the page nothing before that.
 */
export function HeroSearch({ lang, action, t }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [Suggestions, load] = useLazy(() => import("./search-suggestions").then((m) => m.SearchSuggestions));
  return (
    <form role="search" method="get" action={action} className="relative flex flex-col gap-4 lg:flex-row">
      <div className="relative min-w-0 flex-1">
        <div className="flex h-10 items-center gap-2 rounded-[5.5px] bg-white/8 px-2.5 backdrop-blur-[75px] focus-within:ring-2 focus-within:ring-white/60 lg:h-[60px] lg:px-[16.6px]">
          <Icon name="magnifying-glass" size={28} className="size-6 shrink-0 invert lg:size-7" />
          <label htmlFor="hero-search" className="sr-only">
            {t.label}
          </label>
          <input
            ref={input}
            id="hero-search"
            name="q"
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={100}
            placeholder={t.placeholder}
            onFocus={() => {
              if (!Suggestions) load().catch(() => {}); // a failed chunk only means no suggestions: the form still works
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-body-md text-white outline-none placeholder:text-gray-400 lg:text-hero-search"
          />
        </div>
        {Suggestions && <Suggestions input={input} lang={lang} label={t.suggestions} />}
      </div>
      <button
        type="submit"
        className="h-10 w-full rounded-[4px] bg-white text-subtitle-3-medium text-brand-950 hover:bg-brand-50 lg:h-[60px] lg:w-[124px] lg:shrink-0"
      >
        {t.button}
      </button>
    </form>
  );
}
