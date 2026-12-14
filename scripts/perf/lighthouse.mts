// Lighthouse run against spec §6.1's mobile 4G budgets (LCP < 2.0 s, CLS < 0.05, TBT < 200 ms as INP's lab
// proxy — Lighthouse cannot measure real INP without a user interaction — TTFB < 200 ms). Mobile form factor
// and Lighthouse's own simulated "Slow 4G" throttling (its default), matching the spec's own wording.
// Run against a production server: `SITE_NOINDEX=1 npm run build && npx next start -p 3100`, then `npm run lighthouse`.
import { writeFile } from "node:fs/promises";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

const BASE = process.env.PERF_BASE_URL ?? "http://localhost:3100";
// PERF_FACTORY: a published factory with real content (see scripts/perf/js-size.mjs for the same convention).
const FACTORY = process.env.PERF_FACTORY ?? "figma-001";
const PAGES: Record<string, string> = {
  "ana səhifə": "/",
  kataloq: "/kataloq",
  zavod: `/fabrik/${FACTORY}`,
  axtarış: "/axtaris?q=e2e",
};

const BUDGETS = { lcp: 2_000, cls: 0.05, tbt: 200, ttfb: 200 };

const chrome = await launch({ chromeFlags: ["--headless=new"] });
try {
  const rows: { page: string; lcp: number; cls: number; tbt: number; ttfb: number; ok: boolean }[] = [];
  for (const [name, path] of Object.entries(PAGES)) {
    const result = await lighthouse(BASE + path, { port: chrome.port, formFactor: "mobile", screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 2.625, disabled: false } }, undefined);
    if (!result) throw new Error(`${path}: Lighthouse produced no report`);
    const { audits } = result.lhr;
    const lcp = audits["largest-contentful-paint"].numericValue ?? NaN;
    const cls = audits["cumulative-layout-shift"].numericValue ?? NaN;
    const tbt = audits["total-blocking-time"].numericValue ?? NaN;
    const ttfb = audits["server-response-time"].numericValue ?? NaN;
    const ok = lcp < BUDGETS.lcp && cls < BUDGETS.cls && tbt < BUDGETS.tbt;
    rows.push({ page: name, lcp, cls, tbt, ttfb, ok });
    await writeFile(new URL(`../../lighthouse-${name.replace(/\s+/g, "-")}.report.json`, import.meta.url), JSON.stringify(result.lhr, null, 2));
  }

  console.log(`Lighthouse (mobile, simulated Slow 4G) — büdcə: LCP<${BUDGETS.lcp}ms, CLS<${BUDGETS.cls}, TBT<${BUDGETS.tbt}ms (INP-nin lab proksisi); TTFB<${BUDGETS.ttfb}ms yalnız cache-dən isti serverdə ölçülür`);
  console.log("səhifə            LCP (ms)  CLS    TBT (ms)  TTFB (ms)");
  for (const r of rows) {
    console.log(
      `${r.page.padEnd(16)} ${r.lcp.toFixed(0).padStart(8)}  ${r.cls.toFixed(3)}  ${r.tbt.toFixed(0).padStart(8)}  ${r.ttfb.toFixed(0).padStart(9)}  ${r.ok ? "ok" : "OVER"}`,
    );
  }
  process.exit(rows.every((r) => r.ok) ? 0 : 1);
} finally {
  await chrome.kill();
}
