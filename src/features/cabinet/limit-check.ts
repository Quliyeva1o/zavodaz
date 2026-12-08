// Pure (no server/DB imports, unit-tested): the actual tariff-code/row-count lookup lives in limits.ts.
export type LimitCheck = { ok: true } | { ok: false; limit: number };

/** `limit: null` means unlimited (`tariff_plans.limits` value); otherwise a new row needs a free slot. */
export function withinLimit(limit: number | null, currentCount: number): LimitCheck {
  if (limit === null) return { ok: true };
  return currentCount < limit ? { ok: true } : { ok: false, limit };
}
