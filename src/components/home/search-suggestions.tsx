"use client";

import { useEffect, useId, useState, type RefObject } from "react";
import type { Locale } from "@/i18n/config";

type Item = { name: string; typeLabel: string; href: string };

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;
const MAX_ITEMS = 6;

/**
 * Live suggestions of the hero search (spec 9.7): from 2 characters, 250 ms after the last key, at most 6 (name + type), a
 * selected one opens the factory page. Loaded by the first focus of the field (HeroSearch), so everything that runs here
 * attaches to the already existing `<input>`: the input and its form keep working as a plain GET form.
 * ARIA combobox: the input gets role / aria-expanded / aria-controls / aria-activedescendant, focus never leaves it (the options
 * are links with tabindex -1). Arrow keys select, Enter opens the selected one (otherwise the form submits), Esc closes.
 * A new query aborts the previous request, so an old answer never overwrites a newer one.
 */
export function SearchSuggestions({ input, lang, label }: { input: RefObject<HTMLInputElement | null>; lang: Locale; label: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const listId = useId();

  // Typing: debounce, abort, fetch.
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    let timer: number | undefined;
    let controller: AbortController | undefined;
    const close = () => {
      setItems([]);
      setActive(-1);
      setOpen(false);
    };
    const run = () => {
      window.clearTimeout(timer);
      controller?.abort();
      const q = el.value.trim();
      if (q.length < MIN_CHARS) return close();
      timer = window.setTimeout(async () => {
        const mine = new AbortController();
        controller = mine;
        try {
          const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}&lang=${lang}`, { signal: mine.signal });
          if (!res.ok) throw new Error(String(res.status));
          const data = (await res.json()) as { items: Item[] };
          if (mine.signal.aborted) return;
          const next = data.items.slice(0, MAX_ITEMS);
          setItems(next);
          setActive(-1);
          setOpen(next.length > 0);
        } catch {
          if (!mine.signal.aborted) close();
        }
      }, DEBOUNCE_MS);
    };
    const outside = (e: PointerEvent) => {
      if (!el.form?.contains(e.target as Node)) setOpen(false);
    };
    el.addEventListener("input", run);
    document.addEventListener("pointerdown", outside);
    if (el.value.trim().length >= MIN_CHARS) run(); // typed before this chunk arrived
    return () => {
      window.clearTimeout(timer);
      controller?.abort();
      el.removeEventListener("input", run);
      document.removeEventListener("pointerdown", outside);
    };
  }, [input, lang]);

  // Keyboard (re-bound when the list or the selection changes) and focus (a focus back into the field shows the last list again).
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (items.length === 0) return;
        e.preventDefault();
        setOpen(true);
        const step = e.key === "ArrowDown" ? 1 : -1;
        setActive((a) => (a < 0 ? (step === 1 ? 0 : items.length - 1) : (a + step + items.length) % items.length));
      } else if (e.key === "Enter" && open && active >= 0) {
        e.preventDefault();
        window.location.assign(items[active].href);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
        setActive(-1);
      }
    };
    const onFocus = () => setOpen(items.length > 0);
    el.addEventListener("keydown", onKey);
    el.addEventListener("focus", onFocus);
    return () => {
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("focus", onFocus);
    };
  }, [input, items, active, open]);

  // The input belongs to HeroSearch (server HTML, no ARIA before this chunk): the combobox attributes are set here.
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.setAttribute("role", "combobox");
    el.setAttribute("aria-autocomplete", "list");
    el.setAttribute("aria-controls", listId);
    el.setAttribute("aria-expanded", String(open));
    if (open && active >= 0) el.setAttribute("aria-activedescendant", `${listId}-${active}`);
    else el.removeAttribute("aria-activedescendant");
  }, [input, listId, open, active]);

  return (
    <ul
      id={listId}
      role="listbox"
      aria-label={label}
      hidden={!open}
      onMouseDown={(e) => e.preventDefault()} // a click on an option must not blur the field
      className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-[10px] bg-white shadow-card"
    >
      {items.map((item, i) => (
        <li key={item.href} role="presentation">
          <a
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            href={item.href}
            tabIndex={-1}
            className={`flex flex-col gap-1 px-4 py-3 ${i === active ? "bg-brand-50" : "hover:bg-brand-50"}`}
          >
            <span className="truncate text-body-md text-brand-950">{item.name}</span>
            <span className="text-overline uppercase text-gray-500">{item.typeLabel}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
