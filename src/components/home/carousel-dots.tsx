"use client";

import { useEffect, useState } from "react";
import { activeDot } from "@/features/home/sections";

/**
 * Figma 682:19627: 10px dots, gap 6, active brand-500, the others brand-100, centred, 32 under the carousel. Only an indicator
 * (aria-hidden: the cards are links, the carousel scrolls natively): the server renders the first dot active, this island follows
 * the horizontal scroll of the carousel `target` (an element id). Hidden from `lg` up, where the section is a grid.
 */
export function CarouselDots({ target, count }: { target: string; count: number }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el) return;
    const update = () => setActive(activeDot(el.scrollLeft, el.scrollWidth - el.clientWidth, count));
    el.addEventListener("scroll", update, { passive: true });
    return () => el.removeEventListener("scroll", update);
  }, [target, count]);
  return (
    <div aria-hidden data-dots className="mt-8 flex justify-center gap-1.5 lg:hidden">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`size-2.5 rounded-full ${i === active ? "bg-brand-500" : "bg-brand-100"}`} />
      ))}
    </div>
  );
}
