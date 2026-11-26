import { expect, test } from "@playwright/test";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { factories, products } from "../../src/db/schema";
import { azNormalize } from "../../src/features/search/normalize";
import { countFactoriesByType, hasTrigram, searchFactories, suggestFactories } from "../../src/features/search/search-sql";

// Database only (no browser): everything runs inside a transaction that is rolled back ("e2e-q-" rows).
// The words are unique ("zqx…") so the fixture factories of other specs and the dev data never match.
const client = postgres(process.env.DATABASE_URL!, { max: 1 });
const db = drizzle(client);
test.afterAll(() => client.end());

class Rollback extends Error {}
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function inRolledBackTx(fn: (tx: Tx) => Promise<void>) {
  await expect(
    db.transaction(async (tx) => {
      await fn(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

const at = (minutes: number) => new Date(Date.UTC(2026, 10, 1, 12, minutes));

async function seed(tx: Tx) {
  const [vip, seki, hidden, draft, kombinat, aqro] = await tx
    .insert(factories)
    .values([
      {
        type: "fabrik",
        slug: "e2e-q-alpha",
        name: "Zqxalpha Trade Supply",
        legalName: "Zqxlegal Holding MMC",
        about: "İstehsal zqxabout meyvə emalı",
        status: "published",
        tariffCode: "vip",
        tariffRank: 2,
      },
      { type: "zavod", slug: "e2e-q-seki", name: "Şəki Zqxipək", status: "published", createdAt: at(1) },
      { type: "sex", slug: "e2e-q-hidden", name: "Zqxhidden Co", status: "hidden" },
      { type: "sex", slug: "e2e-q-draft", name: "Zqxdraft Co", status: "draft" },
      { type: "kombinat", slug: "e2e-q-kombinat", name: "Plain Kombinat", status: "published" },
      { type: "aqropark", slug: "e2e-q-aqro", name: "Nothing Aqro", status: "published" },
    ])
    .returning();
  await tx.insert(products).values([
    { factoryId: kombinat.id, slug: "e2e-q-p1", name: "Zqxproduct Bolt", description: "Polad zqxdesc", status: "published" },
    { factoryId: aqro.id, slug: "e2e-q-p2", name: "Zqxdraftprod", status: "draft" },
    { factoryId: hidden.id, slug: "e2e-q-p3", name: "Zqxhiddenprod", status: "published" },
  ]);
  // 15 zavods "Zqxfill N": the newest has the highest N; the first one is a premium.
  await tx.insert(factories).values(
    Array.from({ length: 15 }, (_, i) => ({
      type: "zavod" as const,
      slug: `e2e-q-fill-${String(i + 1).padStart(2, "0")}`,
      name: `Zqxfill ${i + 1}`,
      status: "published" as const,
      createdAt: at(10 + i),
      ...(i === 0 ? { tariffCode: "premium", tariffRank: 1 } : {}),
    })),
  );
  return { vip, seki, hidden, draft, kombinat, aqro };
}

const slugs = (cards: { slug: string }[]) => cards.map((c) => c.slug).filter((s) => s.startsWith("e2e-q-"));
const find = async (tx: Tx, q: string, extra: { type?: null | "zavod"; limit?: number; trigram?: boolean } = {}) =>
  slugs(await searchFactories(tx, { q, type: extra.type ?? null, limit: extra.limit ?? 50, trigram: extra.trigram }));

test("az_norm in SQL and azNormalize in JS give the same string", async () => {
  const samples = ["Şəki", "ƏəIıİ", "ÖöÜüĞğŞşÇç", "AĞDAŞ ÇAY", "İSTANBUL Iğdır", "ЗАВОД Москва", "ABC-123 №5", ""];
  const rows = await client`select s, az_norm(s) as n from unnest(${samples}::text[]) as s`;
  expect(rows.map((r) => r.n)).toEqual(samples.map(azNormalize));
});

test("finds by name, legal name, about text and published product name", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    expect(await find(tx, "zqxalpha")).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "Zqxalpha trade")).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "zqxlegal")).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "ZQXABOUT")).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "zqxproduct")).toEqual(["e2e-q-kombinat"]);
    expect(await find(tx, "zqxdesc")).toEqual(["e2e-q-kombinat"]);
  });
});

test("prefix: a part of the word is enough; words are ANDed", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    expect(await find(tx, "zqxalp")).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "zqxalp sup")).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "zqxalp nonexistentword")).toEqual([]);
  });
});

test("Azerbaijani letters: Şəki finds seki and seki finds Şəki", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    expect(await find(tx, "Şəki Zqxipək")).toEqual(["e2e-q-seki"]);
    expect(await find(tx, "seki zqxipek")).toEqual(["e2e-q-seki"]);
    expect(await find(tx, "ŞƏKİ zqxipək")).toEqual(["e2e-q-seki"]);
    expect(await find(tx, "zqxabout meyve")).toEqual(["e2e-q-alpha"]);
  });
});

test("misspelling: \"zqxalpha trde\" finds \"Zqxalpha Trade Supply\" (trigram)", async () => {
  test.skip(!(await hasTrigram(db)), "pg_trgm is not installed");
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    expect(await find(tx, "zqxalpha trde")).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "zqxalfa trade")).toEqual(["e2e-q-alpha"]);
  });
});

test("fallback without trigram: prefix works, a misspelling does not", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    expect(await find(tx, "zqxalpha tra", { trigram: false })).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "zqxalp", { trigram: false })).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "zqxalpha trde", { trigram: false })).toEqual([]);
    expect(slugs(await suggestFactories(tx, "zqxalp", 6, { trigram: false }))).toEqual(["e2e-q-alpha"]);
  });
});

test("hidden and draft factories are not found; a draft product does not surface its factory", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    expect(await find(tx, "zqxhidden")).toEqual([]); // hidden factory, and its published product
    expect(await find(tx, "zqxdraft")).toEqual([]); // draft factory; also the draft product "Zqxdraftprod"
    expect(await find(tx, "zqxdraftprod")).toEqual([]);
    expect(slugs(await suggestFactories(tx, "zqxhidden", 6))).toEqual([]);
  });
});

test("order: ties by tariff, verified, newest; type filter; limit", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    // Equal relevance ("Zqxfill N"): premium first, then newest first.
    const fill = await find(tx, "zqxfill", { limit: 20 });
    expect(fill).toHaveLength(15);
    expect(fill.slice(0, 3)).toEqual(["e2e-q-fill-01", "e2e-q-fill-15", "e2e-q-fill-14"]);
    expect(fill.at(-1)).toBe("e2e-q-fill-02");
    expect(await find(tx, "zqxfill", { limit: 5 })).toHaveLength(5);
    expect(await find(tx, "zqxfill", { limit: 12 })).toHaveLength(12);
    // Type filter.
    expect(await find(tx, "zqx", { type: "zavod", limit: 100 })).not.toContain("e2e-q-alpha");
    expect(await find(tx, "zqx", { type: "zavod", limit: 100 })).toContain("e2e-q-seki");
  });
});

test("relevance: a name hit outranks a product-only hit", async () => {
  await inRolledBackTx(async (tx) => {
    const { kombinat } = await seed(tx);
    // "Zqxdual Works" (VIP-less, oldest) is found by its name; "Plain Kombinat" only by a product named the same word.
    await tx.insert(factories).values({ type: "zavod", slug: "e2e-q-dual", name: "Zqxdual Works", status: "published", createdAt: at(0) });
    await tx.insert(products).values({ factoryId: kombinat.id, slug: "e2e-q-p4", name: "Zqxdual Part", status: "published" });
    // Make the product-only factory win every tie-break, so only relevance can put the name hit first.
    await tx.update(factories).set({ tariffRank: 2, verified: true }).where(sql`${factories.id} = ${kombinat.id}`);
    expect(await find(tx, "zqxdual")).toEqual(["e2e-q-dual", "e2e-q-kombinat"]);
  });
});

test("short or empty queries and queries without words give nothing", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    for (const q of ["", " ", "z", "&|!", "'\\"]) {
      expect(await searchFactories(tx, { q, type: null, limit: 12 })).toEqual([]);
      expect(await suggestFactories(tx, q, 6)).toEqual([]);
    }
    const none = await countFactoriesByType(tx, "z");
    expect(Object.values(none).every((n) => n === 0)).toBe(true);
  });
});

test("tsquery syntax in the query is harmless", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    expect(await find(tx, "zqxalpha & | ! ( ) :* ' \\ <->")).toEqual(["e2e-q-alpha"]);
  });
});

test("countFactoriesByType: per-type counts of published matches (product matches included)", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    expect(await countFactoriesByType(tx, "zqx")).toEqual({
      zavod: 16, // 15 "Zqxfill" + "Şəki Zqxipək"
      fabrik: 1,
      sex: 0, // hidden and draft
      emalatxana: 0,
      kombinat: 1, // by its product
      aqropark: 0, // only a draft product
    });
    expect(await countFactoriesByType(tx, "zqxalpha")).toMatchObject({ fabrik: 1, zavod: 0 });
  });
});

test("suggestFactories: names and types, relevance then default order, at most the limit", async () => {
  await inRolledBackTx(async (tx) => {
    await seed(tx);
    const s = await suggestFactories(tx, "zqxfill", 6);
    expect(s).toHaveLength(6);
    expect(s[0]).toEqual({ name: "Zqxfill 1", slug: "e2e-q-fill-01", type: "zavod" });
    expect(s[1].slug).toBe("e2e-q-fill-15");
    expect(await suggestFactories(tx, "zqxalpha", 6)).toEqual([{ name: "Zqxalpha Trade Supply", slug: "e2e-q-alpha", type: "fabrik" }]);
    // Products do not take part in suggestions.
    expect(await suggestFactories(tx, "zqxproduct", 6)).toEqual([]);
  });
});

test("generated search_vector follows updates", async () => {
  await inRolledBackTx(async (tx) => {
    const { vip } = await seed(tx);
    await tx.update(factories).set({ name: "Zqxrenamed Co" }).where(sql`${factories.id} = ${vip.id}`);
    expect(await find(tx, "zqxrenamed")).toEqual(["e2e-q-alpha"]);
    expect(await find(tx, "zqxalpha")).toEqual([]);
  });
});
