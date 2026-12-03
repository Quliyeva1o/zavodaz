import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import type { Locale } from "@/i18n/config";
import type { FactoryCardData, FactoryType } from "@/features/catalog/types";
import type { NewsCardData } from "@/features/news/queries";
import { FACTORIES_TAG, NEWS_TAG } from "@/lib/cache/tags";
import { normalizeQuery, SUGGEST_LIMIT } from "./normalize";
import { countNews, searchNews } from "./news-sql";
import { countFactoriesByType, searchFactories, suggestFactories, type Suggestion } from "./search-sql";

export type { Suggestion } from "./search-sql";

const NO_COUNTS: Record<FactoryType, number> = { zavod: 0, fabrik: 0, sex: 0, emalatxana: 0, kombinat: 0, aqropark: 0 };

// The cache key is the normalised query ("Şəki" and "seki  " share one entry); a query too short to search never reaches the database.
// `minutes`: new factories and products appear after at most a few minutes; admin writes drop it at once through FACTORIES_TAG.

async function cachedResults(q: string, type: FactoryType | null, limit: number): Promise<FactoryCardData[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FACTORIES_TAG);
  return searchFactories(db, { q, type, limit });
}

async function cachedCounts(q: string): Promise<Record<FactoryType, number>> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FACTORIES_TAG);
  return countFactoriesByType(db, q);
}

async function cachedSuggestions(q: string): Promise<Suggestion[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(FACTORIES_TAG);
  return suggestFactories(db, q, SUGGEST_LIMIT);
}

export async function getSearchResults(q: string, type: FactoryType | null, limit: number): Promise<FactoryCardData[]> {
  const norm = normalizeQuery(q);
  return norm ? cachedResults(norm, type, limit) : [];
}

export async function getSearchCounts(q: string): Promise<Record<FactoryType, number>> {
  const norm = normalizeQuery(q);
  return norm ? cachedCounts(norm) : { ...NO_COUNTS };
}

export async function getSuggestions(q: string): Promise<Suggestion[]> {
  const norm = normalizeQuery(q);
  return norm ? cachedSuggestions(norm) : [];
}

async function cachedNewsResults(q: string, limit: number, lang: Locale): Promise<NewsCardData[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(NEWS_TAG);
  return searchNews(db, q, limit, lang);
}

async function cachedNewsCount(q: string): Promise<number> {
  "use cache";
  cacheLife("minutes");
  cacheTag(NEWS_TAG);
  return countNews(db, q);
}

export async function getSearchNewsResults(q: string, limit: number, lang: Locale): Promise<NewsCardData[]> {
  const norm = normalizeQuery(q);
  return norm ? cachedNewsResults(norm, limit, lang) : [];
}

export async function getNewsSearchCount(q: string): Promise<number> {
  const norm = normalizeQuery(q);
  return norm ? cachedNewsCount(norm) : 0;
}
