# Brief — Tapşırıq 1 (plan: docs/07-addim-4-ana-axtaris-plan.md, spec: docs/02-spec.md)

## Ümumi qaydalar

- **UI (istifadəçi qərarı 2026-11-23):** Figma-ya yaxın olmalıdır.
  - Ölçülər `npm run figma:inspect`-dən götürülür. API 429 verəndə skript lokal nüsxəyə (`design/.cache/file.json`) özü keçir. Ana səhifənin üst strukturu 2026-11-26-da canlı API ilə müqayisə olunub və eynidir.
  - Figma ilə yoxlama addımın sonunda bir dəfə aparılır (Tapşırıq 4).
  - Figma-nın öz uyğunsuzluqlarında ən sadə ağlabatan həll seçilir və hesabatda qeyd olunur.
- **Prioritet funksionallıq və sürətdir.**
  - JS büdcəsi ≤ 150 000 B-dır, hazırda maksimum 141 387 B-dır.
  - Hər yeni client komponenti `npm run perf:js` ilə ölçülür.
  - Ana səhifə ən ağır səhifə olacaq: header, əlaqə forması, hero axtarışı, karusel.
- **Token qaydası:** rəng və text style yalnız `tokens.css`-dəndir; yeni üslublar generator vasitəsilə əlavə olunur.
- **Dil:** istifadəçi mətnləri lüğətlərdədir (AZ/EN/RU). Zavod məzmunu tək dildədir, axtarış hər dildə eyni məlumatı tapır.
- **Linklər:** `next/link` yox, adi `<a>` (3-cü addımdakı R14).
- **Testlər:**
  - TDD: unit və e2e testi əvvəl yazılır;
  - `npm run typecheck && npm run lint && npm run test:unit`;
  - e2e üçün `npm run build`, 3100-də server (öz başlatdığını dayandır), `npx playwright test`;
  - e2e öz məlumatını izolə edir (`e2e-` prefiksi);
  - axtarış e2e-ləri öz unikal sözlərindən istifadə edir, ki fixture zavodları nəticəyə qarışmasın.
- **Commit:** Azərbaycanca, sonda `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Mühit:** Docker DB `localhost:5442`. Kompüter yenidən başlayanda Docker Desktop-u istifadəçi açır, DB yoxdursa BLOCKED bildir.

## Controller qərarları (plan anında)

- **Xəbərlər və bannerlər 5-ci addımdadır** (spec §12):
  - ana səhifədə "Xəbərlər" bölməsi və 240 px-lik banner yerləri bu addımda qurulmur;
  - axtarışda "Xəbərlər" tabı görünür, amma 5-ci addıma qədər boş nəticə halını göstərir;
  - sayt sonda deploy olunur (istifadəçi qərarı), ona görə aralıq hal real istifadəçiyə çatmır.
- **Bölmələrin sırası (Figma 38:1045):** hero → Tövsiyə edilənlər → Zavodlar → Fabriklər → Sexlər → Emalatxanalar → Kombinatlar → Aqroparklar → Ödənişli Tariflər → Əlaqə.
  - Boş bölmə (həmin tipdə dərc olunmuş zavod yoxdursa) göstərilmir.
- **Kartlar:**
  - **Desktop:** 12 kart (4 sütun × 3 sətir), kataloqun `FactoryCard`-ı.
  - **Mobil:** üfüqi scroll-snap karusel, kompakt kart variantı (Figma "Mob" 175×267: şəkil 151×125, ad 16 px bir sətir, təsvir 2 sətir, ulduzlar 20 px, "Ətraflı" yoxdur).
    - Karuseldə ilk 10 kart olur; nöqtə sayı `ceil(say/2)`-dir, Figma-da 10 kart üçün 5 nöqtə.
    - Nöqtələr yalnız göstəricidir (`aria-hidden`), aktiv nöqtəni kiçik bir island scroll-a görə yeniləyir.
  - Sıra 2-ci addımdakı kimidir:
    - Tövsiyə edilənlər = paket alanlar (`tariff_rank > 0`), standart sıra ilə;
    - tip bölməsi = həmin tipin standart sırası.
  - "Hamısına bax" uyğun olaraq `recommendedHref` / `typeHref`-ə aparır.
- **Hero:**
  - Tip kartları `typeHref`-ə aparan linklərdir.
  - Başlıq `h1`-dir, bölmə başlıqları `h2`.
  - Hero şəkli statik faylda saxlanılır (`public/home/`), WebP variantları skriptlə əvvəlcədən hazırlanır.
    - Şəkil `<img srcset>` ilə verilir, `fetchpriority="high"`; gradient CSS ilə çəkilir (Figma GRADIENT_LINEAR).
    - Admin dəyişə bilməz: bannerlər 5-ci addımın işidir.
  - 6 tip illüstrasiyası və MagnifyingGlass ikonları Figma-dan export olunur (Tapşırıq 0).
- **Canlı təkliflər (spec §9.7):**
  - minimum 2 simvol, debounce 250 ms, maksimum 6 nəticə: zavod adı və tipi;
  - seçiləndə zavod səhifəsinə aparır;
  - Enter (aktiv element yoxdursa) formanı göndərir;
  - Figma-da təklif siyahısının dizaynı yoxdur. Token-lərdən sadə panel qurulur: ağ fon, r10, `shadow-card`, sətir 12/16 padding, ad + tip (overline).
- **Nəticə səhifəsi:**
  - **Tablar:**
    - Figma sırası: Zavodlar, Fabriklər, Sexlər, Emalatxanalar, Kombinatlar, Aqroparklar, Xəbərlər;
    - URL parametri tipin lokal seqmentidir: `?q=agro&tab=fabrikler`, `/en/search?q=agro&tab=factories`; Xəbərlər tabı `tab=xeberler` / `news` / `novosti`;
    - yanlış tab dəyəri default taba düşür.
  - **Default tab:** nəticəsi olan ilk tab; hamısı boşdursa Zavodlar (boş nəticə halı ilə).
  - **Tab sayı göstərilmir.**
    - Figma-da say yoxdur, spec §9.7 "hər tabda say" deyir: Figma seçilir.
    - Saylar bir `GROUP BY type` sorğusu ilə hesablanır və yalnız default tab ilə "Daha çox" düyməsi üçün istifadə olunur.
  - **"Daha çox nəticəyə bax":**
    - `?n=24` linkidir, nəticələr 12-12 artır, ən çox 96, JS-siz işləyir;
    - link `#n-13` kimi anker daşıyır, səhifə yeni kartlardan açılır;
    - sorğu relevantlığa görə `LIMIT n` edir, OFFSET yoxdur. Relevantlıq sırasında keyset cursor mənasızdır; spec §6.2-dəki keyset qaydasının istisnası kimi spec-ə qeyd yazılır.
  - **Boş və ya qısa sorğu** (< 2 simvol): bazaya getmədən boş nəticə halı göstərilir.
  - **Figma-da nəticə səhifəsində axtarış input-u yoxdur.** Yeni axtarış ana səhifədən edilir; header dəyişmir.
- **Relevantlıq və sıra:**
  - `ts_rank_cd(search_vector, tsquery)` + trigram `word_similarity` (varsa) + məhsul uyğunluğu bonusu (0.1);
  - bərabər olanda kataloqun standart sırası: `tariff_rank DESC, verified DESC, created_at DESC, id DESC`.
- **Sorğu sözləri:**
  - `q` trim olunur, ən çox 100 simvol;
  - sözlər `\p{L}\p{N}` ilə ayrılır, ən çox 6 söz;
  - hər söz normallaşdırılır və `söz:*` prefiks kimi `&` ilə birləşir. Beləcə istifadəçi mətni heç vaxt tsquery sintaksisinə düşmür.
- **SEO:**
  - **Axtarış səhifəsi:**
    - `noindex, follow`, canonical yoxdur;
    - title `“{q}” — axtarış | Zavod.az` (3 dildə);
    - robots.txt-də `/axtaris` bağlanmır, Google `noindex`-i görməlidir.
  - **Ana səhifə:**
    - `WebSite` + `SearchAction` (`{siteUrl}/axtaris?q={search_term_string}`, dilə görə);
    - `Organization` (ad, url, loqo, `sameAs` sayt ayarlarındakı sosial linklərdən);
    - title mövcuddur, description lüğətdən gəlir.
- **Rate limit:** `/api/search/suggest` üçün yoxdur. Cavab qısa cache-lidir, sorğu ≤ 100 simvoldur, SQL indeksdən gedir (≤ 20 ms).

---


## Controller rulings that bind this task (override plan text where they differ)
- Ruling: R1 Task 0 exports (SVGs + hero photos) are done by the controller while Task 1 runs and must be committed before Task 2 is dispatched; reference PNGs before Task 4 — cost if wrong: Task 2/3 wait on the user's download approval.

### Tapşırıq 1: Axtarış mühərriki — miqrasiya, SQL, sürət

**Fayllar:**
- `drizzle/0007_*.sql` (custom: `az_norm`, `pg_trgm` DO-bloku, trigram / prefiks indeksi);
- `drizzle/0008_*.sql` (generated sütunlar + GIN indekslər);
- `src/db/schema.ts` (`tsvector` customType, `generatedAlwaysAs`);
- `src/features/search/normalize.ts`, `src/features/search/search-sql.ts`, `src/features/search/queries.ts`;
- `scripts/seed/load.mts` (axtarıla bilən sözlər);
- `scripts/perf/search.mts` (`npm run perf:search`), `docs/perf/addim-4-axtaris.md`;
- testlər: `tests/unit/search-normalize.test.ts`, `tests/e2e/search-query.spec.ts` (DB inteqrasiyası, `factory-query.spec.ts` naxışı ilə).

**Interfeyslər (sonrakı tapşırıqlar bunlardan istifadə edir):**
- `azNormalize(s: string): string`. SQL `az_norm` ilə eyni nəticə verir: `İ/I/ı→i`, `Ə/ə→e` və s., sonra `toLowerCase`.
- `searchTokens(q: string): string[]` (≤ 6 söz) və `toPrefixTsQuery(q: string): string | null` (söz yoxdursa `null`).
- `SEARCH_MIN_LEN = 2`, `SEARCH_MAX_LEN = 100`, `SEARCH_PAGE = 12`, `SEARCH_MAX = 96`, `SUGGEST_LIMIT = 6`.
- `searchFactories(db, { q, type, limit }): Promise<FactoryCardData[]>`.
- `countFactoriesByType(db, q): Promise<Record<FactoryType, number>>`.
- `suggestFactories(db, q, limit): Promise<{ name: string; slug: string; type: FactoryType }[]>`.
- `hasTrigram(db): Promise<boolean>`: prosesdə bir dəfə `pg_extension` yoxlanılır.
- `queries.ts`: `getSearchResults(q, type, limit)`, `getSearchCounts(q)`, `getSuggestions(q)`. Hamısı `use cache` + `cacheLife("minutes")` + `cacheTag(FACTORIES_TAG)` ilə; açar normallaşdırılmış `q`-dur.

**Davranış:**
- **`az_norm(text)`:** `IMMUTABLE`, `lower(translate($1, 'ƏəIıİÖöÜüĞğŞşÇç', 'eeiiioouuggsscc'))` (15 hərf → 15 hərf). Generated sütunlarda istifadə olunur.
- **`pg_trgm`:**
  - `DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS pg_trgm; EXCEPTION WHEN OTHERS THEN RAISE NOTICE …; END $$`;
  - extension varsa `gin (az_norm(name) gin_trgm_ops) WHERE status='published'`;
  - yoxdursa `btree (az_norm(name) text_pattern_ops) WHERE status='published'`;
  - miqrasiya hər iki halda uğurla bitir.
- **Uyğunluq** (yalnız `status='published'` zavodlar):
  - `search_vector @@ tsq`, **və ya**
  - trigram: `azNormalize(q) <% az_norm(name)` (fallback: `az_norm(name) LIKE azNormalize(q) || '%'`), **və ya**
  - `id IN (dərc olunmuş məhsulu tsq-ya uyğun gələn zavodlar)`.
- **GIN indeksləri:**
  - `factories.search_vector` (partial, published);
  - `products.search_vector` (partial, published).
- **`suggestFactories`:** eyni uyğunluq, ancaq məhsulsuz, sadə sıra ilə (rank, sonra standart sıra).

**Testlər:**
- **unit:**
  - normallaşdırma (bütün 15 hərf, Kiril, rəqəm);
  - söz bölgüsü və 6 söz limiti;
  - tsquery-də xüsusi simvollar (`&|!():*'\\`) yoxdur;
  - boş sorğu → `null`.
- **DB testi:**
  - JS və SQL normallaşdırması eynidir (nümunə sətirlər SQL funksiyasından keçir);
  - ad, hüquqi ad, haqqında mətni və məhsul adı ilə tapır;
  - "Şəki" sorğusu "seki" ilə, "seki" sorğusu "Şəki" ilə tapılır;
  - səhv yazılış: "agro trde" "Agro Trade Supply"-ni tapır (trigram varsa);
  - `hidden`/`draft` zavod tapılmır, `draft` məhsul zavodu tapdırmır;
  - tip sayları düzgündür;
  - `limit` işləyir;
  - fallback yolu (trigram söndürülmüş flag ilə) prefiks üzrə tapır.
- **Sürət:**
  - `perf:search` yük bazasında (`zavod_load`, 20 000 zavod, ~254 000 məhsul);
  - yük seed-ində adlar, haqqında mətni və məhsul adları real söz siyahısından gəlir (Azərbaycan hərfləri daxil), yenidən seed edilir;
  - ölçülən hallar: geniş söz (çox nəticə), nadir söz, səhv yazılış, təkliflər;
  - qapı: SQL medianı ≤ 50 ms, təkliflər ≤ 20 ms, `products` üzərində seq scan yoxdur;
  - nəticələr `docs/perf/addim-4-axtaris.md`-yə yazılır.

