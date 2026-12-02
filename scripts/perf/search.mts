// `npm run perf:search` — 4-cü addım (axtarış) sorğularının real SQL-i zavod_load bazasında EXPLAIN (ANALYZE, BUFFERS) ilə.
// Hər sorğu 5 dəfə; birinci və median çap olunur. Qapılar: SQL medianı ≤ 50 ms, təkliflər ≤ 20 ms, `products` üzərində seq scan yoxdur.
// Sorğu sözləri yük bazasından seçilir (scripts/seed/load-words.ts): geniş söz, nadir söz, səhv yazılış, təkliflər.
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { countFactoriesByType, hasTrigram, searchFactories, suggestFactories } from "../../src/features/search/search-sql";
import type { AnyPgDb } from "../../src/lib/cache/tag-store";
import { assertLoadDb, withDatabase } from "../seed/load-lib";
import { BRANDS, PLACES } from "../seed/load-words";

const RUNS = 5;
const TARGET_MS = 50;
const SUGGEST_MS = 20;

const url = process.env.LOAD_DATABASE_URL ?? (process.env.DATABASE_URL ? withDatabase(process.env.DATABASE_URL, "zavod_load") : "");
assertLoadDb(url);

type Captured = { query: string; params: unknown[] };
let captured: Captured[] = [];
const client = postgres(url, { max: 1, prepare: true });
const db = drizzle(client, { logger: { logQuery: (query, params) => void captured.push({ query, params }) } });
const adb = db as unknown as AnyPgDb;

const [{ n: factoryCount }] = await client`select count(*)::int n from factories where status = 'published'`;
if (!factoryCount) throw new Error("yük bazası boşdur: əvvəl `npm run db:seed-load` işlədin");
const trigram = await hasTrigram(adb);
const [{ n: productCount }] = await client`select count(*)::int n from products where status = 'published'`;

// Nadir söz: uydurma ad (adın ilk sözü), bir neçə zavodda; səhv yazılış: onun adının ilk iki sözü, ikincidən bir hərf düşmüş.
const rareRows = await client`select split_part(name, ' ', 1) as w, split_part(name, ' ', 2) as w2 from factories where status = 'published' and name ~ '^[A-ZƏÖÜĞŞÇİ][a-zəöüğşçı]{5,7} [a-zəöüğşçı]{5,} ' order by slug offset 777 limit 50`;
const known = new Set([...PLACES, ...BRANDS].map((w) => w.toLocaleLowerCase("az")));
const rareRow = rareRows.find((r) => !known.has((r.w as string).toLocaleLowerCase("az")));
if (!rareRow) throw new Error("nadir söz tapılmadı");
const rare = (rareRow.w as string).toLocaleLowerCase("az");
const second = (rareRow.w2 as string).toLocaleLowerCase("az");
const typo = `${rare} ${second.slice(0, 2)}${second.slice(3)}`;
const prefix2 = "ba";

type Case = { name: string; q: string; run: () => Promise<unknown>; limit: number; sizeOf: (r: unknown) => number };
const search = (name: string, q: string, type: "zavod" | null = null, limit = 12): Case => ({
  name,
  q,
  limit: TARGET_MS,
  run: () => searchFactories(adb, { q, type, limit }),
  sizeOf: (r) => (r as unknown[]).length,
});
const cases: Case[] = [
  search("geniş söz: “çay” (12 nəticə)", "çay"),
  search("geniş söz, 96 nəticə", "çay", null, 96),
  search("geniş söz, 4+ hərf (trigram budağı da işləyir): “meyvə”", "meyvə"),
  search("geniş söz + tip filtri", "çay", "zavod"),
  search("iki geniş söz: “bakı çay”", "bakı çay"),
  search("qısa prefiks: “ba”", prefix2),
  search(`nadir söz: “${rare}”`, rare),
  search(`səhv yazılış: “${typo}” (${rare} ${second})`, typo),
  search("tapılmayan söz", "xyzqwv"),
  {
    name: "tip sayları: “çay”",
    q: "çay",
    limit: TARGET_MS,
    run: () => countFactoriesByType(adb, "çay"),
    sizeOf: (r) => Object.values(r as Record<string, number>).reduce((a, b) => a + b, 0),
  },
  {
    name: "tip sayları: nadir söz",
    q: rare,
    limit: TARGET_MS,
    run: () => countFactoriesByType(adb, rare),
    sizeOf: (r) => Object.values(r as Record<string, number>).reduce((a, b) => a + b, 0),
  },
  ...[
    ["təkliflər: “ba”", "ba"],
    ["təkliflər: “çay”", "çay"],
    ["təkliflər: “meyvə”", "meyvə"],
    ["təkliflər: “şək”", "şək"],
    [`təkliflər: nadir söz (${rare.slice(0, 3)})`, rare.slice(0, 3)],
    [`təkliflər: səhv yazılış (${typo})`, typo],
    ["təkliflər: “agro tra”", "agro tra"],
  ].map(([name, q]) => ({
    name,
    q,
    limit: SUGGEST_MS,
    run: () => suggestFactories(adb, q, 6),
    sizeOf: (r: unknown) => (r as unknown[]).length,
  })),
];

const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const fmt = (n: number) => n.toFixed(2);

type Node = { "Node Type": string; "Relation Name"?: string; "Index Name"?: string; Plans?: Node[] };
function walk(n: Node, out: { indexes: Set<string>; seq: Set<string> }) {
  if (n["Index Name"]) out.indexes.add(n["Index Name"]);
  if (n["Node Type"] === "Seq Scan" && n["Relation Name"]) out.seq.add(n["Relation Name"]);
  n.Plans?.forEach((p) => walk(p, out));
}

const rows: string[] = [];
let failed = 0;
for (const c of cases) {
  const wall: number[] = [];
  let stmts: Captured[] = [];
  let size = 0;
  for (let i = 0; i < RUNS; i++) {
    captured = [];
    const t0 = performance.now();
    const res = await c.run();
    wall.push(performance.now() - t0);
    if (i === 0) {
      stmts = captured.slice();
      size = c.sizeOf(res);
    }
  }
  const parts: string[] = [];
  let worst = 0;
  let seqBad = false;
  for (const s of stmts.filter((x) => /^\s*(select|with)/i.test(x.query))) {
    const exec: number[] = [];
    const info = { indexes: new Set<string>(), seq: new Set<string>() };
    for (let i = 0; i < RUNS; i++) {
      const res = await client.unsafe(`explain (analyze, buffers, format json) ${s.query}`, s.params as never[]);
      const plan = (res[0] as unknown as { "QUERY PLAN": { Plan: Node; "Execution Time": number }[] })["QUERY PLAN"][0];
      exec.push(plan["Execution Time"]);
      if (i === 0) walk(plan.Plan, info);
    }
    worst = Math.max(worst, median(exec));
    if (info.seq.has("products")) seqBad = true;
    parts.push(`ilk ${fmt(exec[0])} / median ${fmt(median(exec))} ms; indeks: ${[...info.indexes].join(", ") || "-"}${info.seq.size ? `; seq scan: ${[...info.seq].join(", ")}` : ""}`);
  }
  const ok = worst <= c.limit && !seqBad;
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${c.name} → ${size} nəticə\n     tətbiq (divar): ilk ${fmt(wall[0])} / median ${fmt(median(wall))} ms\n${parts.map((p) => `     SQL ${p}`).join("\n")}`);
  rows.push(`${c.name} | ${size} | ${fmt(worst)} | ${fmt(wall[0])} / ${fmt(median(wall))} | ${parts.join("<br>")}`);
}
console.log(`\n--- markdown ---\n${rows.map((r) => `| ${r} |`).join("\n")}`);
console.log(`\nbaza: ${factoryCount} dərc olunmuş zavod, ${productCount} dərc olunmuş məhsul, pg_trgm: ${trigram ? "var" : "yoxdur"}`);
console.log(failed ? `\n${failed} sorğu hədəfi keçmədi` : "\nBütün sorğular hədəf daxilindədir");
await client.end();
process.exitCode = failed ? 1 : 0;
