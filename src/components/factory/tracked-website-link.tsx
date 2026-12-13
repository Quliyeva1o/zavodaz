"use client";

import type { ReactNode } from "react";
import { sendStatsBeacon } from "@/features/stats/beacon";

/** The contact card's "Vebsayt" link — a click counts as "Vebsayta keçid" (docs/13, kabinet Statistika). */
export function TrackedWebsiteLink({ factoryId, href, children }: { factoryId: string; href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="nofollow noopener" onClick={() => sendStatsBeacon(factoryId, "click")}>
      {children}
    </a>
  );
}
