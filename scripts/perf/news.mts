// `npm run perf:news` — 5-ci addım (Xəbərlər) sorğularının real SQL-i zavod_load bazasında EXPLAIN (ANALYZE, BUFFERS) ilə.
// Hər sorğu 5 dəfə; birinci və median çap olunur. Qapı: hər ifadə median ≤ 50 ms, `news` üzərində seq scan yoxdur.
// Siyahı sorğusu `features/news/queries.ts`-ın `getNewsList`-i ilə eynidir (həmin fayl "use cache"/"server-only"
// daşıyır, Next bağlamasından kənarda çağırıla bilməz — buradakı kopyası search.mts-in search-sql.ts yanaşmasının
// siyahı tərəfi üçün ekvivalentidir). Axtarış hissəsi real `searchNews`/`countNews` (uncached, news-sql.ts).
import { desc, eq, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { media, news } from "../../src/db/schema";
import { countNews, searchNews } from "../../src/features/search/news-sql";
import type { AnyPgDb } from "../../src/lib/cache/tag-store";
import { assertLoadDb, withDatabase } from "../seed/load-lib";

const RUNS = 5;
const TARGET_MS = 50;

const url = process.env.LOAD_DATABASE_URL ?? (process.env.DATABASE_URL ? withDatabase(process.env.DATABASE_URL, "zavod_load") : "");
assertLoadDb(url);

type Captured = { query: string; params: unknown[] };
let captured: Captured[] = [];
const client = postgres(url, { max: 1, prepare: true });
const db = drizzle(client, { logger: { logQuery: (query, params) => void captured.push({ query, params }) } });
const adb = db as unknown as AnyPgDb;

const [{ n: newsCount }] = await client`select count(*)::int n from news where published_at <= now()`;
if (!newsCount) throw new Error("yük bazası boşdur: əvvəl `npm run db:seed-load` işlədin (indi 5000 xəbər də daxildir)");

const published = () => lte(news.publishedAt, new Date());
const cardColumns = { id: news.id, slug: news.slug, title: news.title, excerpt: news.excerpt, publishedAt: news.publishedAt, coverId: news.coverId, coverVariants: media.variants, coverBlur: media.blur };
const listNews = (n: number) => db.select(cardColumns).from(news).innerJoin(media, eq(media.id, news.coverId)).where(published()).orderBy(desc(news.publishedAt), desc(news.id)).limit(n);
const countTotal = () => db.select({ count: sql<number>`count(*)::int` }).from(news).where(published());

type Case = { name: string; run: () => Promise<unknown>; sizeOf: (r: unknown) => number };
const cases: Case[] = [
  { name: "siyahı: birinci səhifə (n=12)", run: () => listNews(12), sizeOf: (r) => (r as unknown[]).length },
  { name: "siyahı: maksimum (n=96)", run: () => listNews(96), sizeOf: (r) => (r as unknown[]).length },
  { name: "siyahı: cəmi say", run: () => countTotal(), sizeOf: () => 1 },
  { name: 'axtarış: geniş söz ("çay")', run: () => searchNews(adb, "çay", 12, "az"), sizeOf: (r) => (r as unknown[]).length },
  { name: 'axtarış: yer adı ("Bakı")', run: () => searchNews(adb, "Bakı", 12, "az"), sizeOf: (r) => (r as unknown[]).length },
  { name: "axtarış: tapılmayan söz", run: () => searchNews(adb, "xyzqwv", 12, "az"), sizeOf: (r) => (r as unknown[]).length },
  { name: 'axtarış sayı (tab default üçün, "çay")', run: () => countNews(adb, "çay"), sizeOf: () => 1 },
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
    if (info.seq.has("news")) seqBad = true;
    parts.push(`ilk ${fmt(exec[0])} / median ${fmt(median(exec))} ms; indeks: ${[...info.indexes].join(", ") || "-"}${info.seq.size ? `; seq scan: ${[...info.seq].join(", ")}` : ""}`);
  }
  const ok = worst <= TARGET_MS && !seqBad;
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${c.name} → ${size} nəticə\n     tətbiq (divar): ilk ${fmt(wall[0])} / median ${fmt(median(wall))} ms\n${parts.map((p) => `     SQL ${p}`).join("\n")}`);
  rows.push(`${c.name} | ${size} | ${fmt(worst)} | ${fmt(wall[0])} / ${fmt(median(wall))} | ${parts.join("<br>")}`);
}
console.log(`\n--- markdown ---\n${rows.map((r) => `| ${r} |`).join("\n")}`);
console.log(`\nbaza: ${newsCount} dərc olunmuş xəbər`);
console.log(failed ? `\n${failed} sorğu hədəfi keçmədi` : "\nBütün sorğular hədəf daxilindədir");
await client.end();
process.exitCode = failed ? 1 : 0;
