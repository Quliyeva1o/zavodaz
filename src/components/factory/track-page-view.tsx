"use client";

import { useEffect } from "react";
import { sendStatsBeacon } from "@/features/stats/beacon";

/** Fires once per mount (docs/13 Tapşırıq 4) — every factory tab/product navigation is its own mount in
 * the App Router, so this double-counts nothing beyond what "a pageview per tab visited" already means;
 * the server-side daily dedup (features/stats/buffer.ts) still caps one visitor to one count per day. */
export function TrackPageView({ factoryId, skip = false }: { factoryId: string; skip?: boolean }) {
  useEffect(() => {
    if (!skip) sendStatsBeacon(factoryId, "view");
  }, [factoryId, skip]);
  return null;
}
