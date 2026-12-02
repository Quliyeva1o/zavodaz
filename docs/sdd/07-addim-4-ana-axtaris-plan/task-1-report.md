# Tapşırıq 1 hesabatı — axtarış mühərriki

Status: DONE_WITH_CONCERNS. Commit: `82d3f95 feat(search): axtarış mühərriki — az_norm, tsvector, trigram, keşlənmiş sorğular`.

## Nə qurulub

- `drizzle/0007_search_az_norm_trgm.sql` (custom): `az_norm()` (IMMUTABLE, 15 hərf → 15 hərf), `pg_trgm` DO-bloku (uğursuz olsa NOTICE), `pg_trgm` varsa `factories_name_trgm_idx` (gin), yoxdursa `factories_name_prefix_idx` (btree, `text_pattern_ops`); hər ikisi `WHERE status='published'`. btree variantının DDL-i və indeks istifadəsi əl ilə yoxlanıb (rollback tranzaksiyada); miqrasiyanın "pg_trgm yoxdur" yolu real quraşdırmasız sınanmayıb.
- `drizzle/0008_search_vectors.sql` (generated): `factories.search_vector` (ad A, hüquqi ad B, haqqında C), `products.search_vector` (ad A, təsvir C), `simple` konfiqurasiya, `az_norm` ilə; hər ikisinə partial GIN (published).
- `src/db/schema.ts`: `tsvector` customType, `generatedAlwaysAs`, GIN indekslər.
- `src/features/search/normalize.ts`: `azNormalize`, `searchTokens`, `toPrefixTsQuery`, `normalizeQuery`, sabitlər (`SEARCH_MIN_LEN=2`, `SEARCH_MAX_LEN=100`, `SEARCH_PAGE=12`, `SEARCH_MAX=96`, `SUGGEST_LIMIT=6`).
- `src/features/search/search-sql.ts`: `searchFactories(db, {q, type, limit, trigram?})`, `countFactoriesByType(db, q, trigram?)`, `suggestFactories(db, q, limit, {trigram?})`, `hasTrigram(db)`. `trigram?` yalnız testdə fallback yolunu söndürmək üçündür.
- `src/features/search/queries.ts`: `getSearchResults(q, type, limit)`, `getSearchCounts(q)`, `getSuggestions(q)`; `use cache` + `cacheLife("minutes")` + `cacheTag(FACTORIES_TAG)`, açar normallaşdırılmış sorğu (qısa sorğu bazaya getmir).
- `src/features/catalog/catalog-sql.ts`: kart xəritələməsi `toCardData` / `CardRow` kimi ixrac olundu (kataloq eyni funksiyanı işlədir), axtarış nəticələri `FactoryCardData` qaytarır.
- `scripts/seed/load-words.ts` + `load.mts`: real söz siyahısından adlar, hüquqi ad, haqqında, məhsul adı/təsvir; yük bazası yenidən seed olunub (20 000 zavod, 253 645 məhsul).
- `scripts/perf/search.mts`, `npm run perf:search`, `docs/perf/addim-4-axtaris.md`.

## TDD

- Unit: `tests/unit/search-normalize.test.ts` əvvəl yazıldı. RED: modul yoxdur (test faylı yüklənmədi). GREEN: 9/9.
- DB: `tests/e2e/search-query.spec.ts` (14 test) əvvəl yazıldı. RED: `search-sql` modulu yoxdur ("No tests found"). GREEN: 14/14 ilk icradan.
- Əhatə: JS/SQL normallaşdırma eyniliyi, ad/hüquqi ad/haqqında/məhsul adı və təsviri, prefiks, "Şəki" ↔ "seki", səhv yazılış (trigram), fallback (trigram söndürülmüş), hidden/draft zavod və draft məhsul, sıra (premium, yenilik), tip filtri, limit, məhsul vuruşuna qarşı ad vuruşu relevantlığı, boş/qısa/xüsusi simvollu sorğu, tip sayları, təkliflər, generated sütunun yenilənməsi.

## Nəticələr

- `npm run typecheck && npm run lint && npm run test:unit`: təmiz, 242/242 unit.
- `npm run build` + tam e2e: `246 passed` (5.4 dəq). Qeyd: əsas qovluqda `.next/standalone` istifadəçinin işləyən `node .next/standalone/server.js` prosesi (PID 29656, port 3000, mənim başlatmadığım) tərəfindən kilidlidir (`EBUSY rmdir`), onu dayandırmadım. Eyni commit-in təmiz `git worktree`-sində (node_modules kopyası ilə) build edib 3100-də tam suite-i işlətdim; worktree silindi.
- `perf:js` işlədilmədi: client komponent əlavə olunmayıb.

## Perf (yük bazası, SQL median, qapı ≤ 50 ms / təkliflər ≤ 20 ms, `products`-da seq scan yoxdur)

| Hal | SQL median, ms |
|---|---|
| geniş söz “çay” (12 / 96 nəticə) | 33.5 / 37.3 |
| geniş söz 4+ hərf “meyvə” | 33.7 |
| geniş söz + tip filtri | 20.4 |
| “bakı çay” | 11.3 |
| qısa prefiks “ba” | 9.2 |
| nadir söz / səhv yazılış / tapılmayan | 0.8 / 0.7 / 0.3 |
| tip sayları “çay” (nəticənin 52%-i) | 47.9 |
| təkliflər (geniş, nadir, səhv yazılış) | 0.1–0.8 |

Bütün qapılar iki ardıcıl işə salmada keçdi. Tam cədvəl və planlar `docs/perf/addim-4-axtaris.md`-dədir.

## Brief-dən fərqlər (hamısı ölçü ilə əsaslandırılıb, sənədləşdirilib)

1. `ts_rank` (çəkili), `ts_rank_cd` yox: prefiks sorğusunda 10× bahadır (4 526 sətir: 87 ms vs 9 ms).
2. `word_similarity` sıralamaya əlavə olunmur: yalnız tsquery ilə tapılmayan (səhv yazılış) sətir `0.5 × word_similarity` bal alır. Məhsul bonusu 0.1.
3. Trigram toru yalnız sorğu ≥ 4 hərf olanda və dəqiq uyğunluqlar (öz mətn + məhsul) 96-dan azdırsa işləyir (say tip filtrindən asılı deyil: tablar və sayla uyğundur). Geniş sorğuda trigram indeksi ~14 ms əlavə edirdi.
4. Məhsul uyğunluğu ≥ 3 hərfli sorğuda (2 hərfli prefiks 22 500 məhsula uyğun gəlir, ~30 ms).
5. Təkliflər: əvvəl adı vuran zavodlar (standart sıra indeksindən `LIMIT 6`), çatmasa qalanı; hər qrupda standart sıra. Brief-dəki "rank, sonra standart sıra"nın sadələşdirilməsi.
6. `LIMIT n`, OFFSET yox (brief-də elan olunub); sorğu iki mərhələlidir (dar sətirlərdə sıralama, sonra qazananların kartları).

## Öz-özünə baxış

- Tsquery-yə istifadəçi mətni düşmür: sözlər yalnız `\p{L}\p{N}`, `söz:*` ilə yığılır; LIKE-da dəyər də eyni sözlərdən gəlir (xüsusi simvol yoxdur). Dəyərlər bound parametrdir.
- `search_vector` full-row `select()` edən yerlərə təsir etmir (grep: factories/products üçün yoxdur).
- `hasTrigram` uğursuz yoxlamanı yadda saxlamır.

## Narahatlıqlar

- **Trigram eşiyi 0.6 (pg_trgm default) qısa sözdə bir hərf düşməsini qaçırır** ("lənveve" → "ləveve" = 0.56). İki sözlü və uzun adlarda ("agro trde") işləyir. Eşik hostinqdə dəyişdirilə bilməz, olduğu kimi qaldı.
- "tip sayları" ən ağır sorğudur (~48 ms geniş sözdə, qapıya yaxın); `getSearchCounts` keşlənir. Daha geniş sözdə (nəticələrin >60%-i) 50 ms-i keçə bilər.
- Hostinqdə `pg_trgm` yoxdursa fallback yolu (prefiks) üçün generic prepared plan `LIKE $1` ilə btree indeksi istifadə etməyə bilər; yalnız ad budağına təsir edir.
- Windows-da `.next/standalone` kilidi (istifadəçinin 3000 portundakı server prosesi) əsas qovluqda build-ə mane olur; Tapşırıq 2/3 üçün də eyni olacaq. İstifadəçi həmin prosesi dayandırmalıdır.
- Dev bazası (`zavod`) 0007/0008 ilə miqrasiya olunub.

## Fayllar

`drizzle/0007_search_az_norm_trgm.sql`, `drizzle/0008_search_vectors.sql`, `drizzle/meta/*`, `src/db/schema.ts`, `src/features/search/{normalize,search-sql,queries}.ts`, `src/features/catalog/catalog-sql.ts`, `scripts/seed/{load.mts,load-words.ts}`, `scripts/perf/search.mts`, `package.json` (`perf:search`), `docs/perf/addim-4-axtaris.md`, `tests/unit/search-normalize.test.ts`, `tests/e2e/search-query.spec.ts`.
