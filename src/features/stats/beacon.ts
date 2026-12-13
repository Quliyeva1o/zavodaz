// Client-safe (no "server-only"): imported from client components only. Spec §6.4 — never blocks render,
// never retries; a dropped beacon just slightly undercounts, which is the accepted trade for performance.
export type StatsHitKind = "view" | "click";

export function sendStatsBeacon(factoryId: string, kind: StatsHitKind): void {
  if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") return;
  const blob = new Blob([JSON.stringify({ factoryId, kind })], { type: "application/json" });
  navigator.sendBeacon("/api/stats", blob);
}
