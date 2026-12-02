# Addım 4 — Ana səhifə və axtarış: icra planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking. **Yüngül proses** (istifadəçi qərarı 2026-11-23): hər tapşırığa bir review; Critical/Important bir dövrədə düzəlir, controller testlərlə yoxlayır (ayrıca re-review agenti yoxdur); minor-lar addımın sonunda toplu; addım sonunda bütöv-branch final review + `visual:check`.

**Məqsəd:**
- Ana səhifə 3 dildə açılır:
  - hero: 6 tip kartı, "Azərbaycanın sənaye platforması" başlığı və axtarış (canlı təkliflərlə);
  - "Tövsiyə edilənlər" və 6 tip bölməsi (hər birində 12 kart və "Hamısına bax");
  - "Ödənişli Tariflər";
  - əlaqə forması.
- Axtarış işləyir:
  - nəticə səhifəsində 7 tab (6 tip + Xəbərlər), "Daha çox nəticəyə bax" və boş nəticə halı;
  - Azərbaycan hərflərinə və səhv yazılışa dözümlüdür;
  - zavodun adı, hüquqi adı, haqqında mətni və məhsul adları üzrə axtarır.

**Arxitektura:**
- **Axtarış bazada aparılır** (spec §9.7), Postgres full-text axtarışı ilə:
  - `simple` konfiqurasiya;
  - `az_norm()` SQL funksiyası Azərbaycan hərflərini normallaşdırır (ə→e, ı→i, ş→s, ç→c, ğ→g, ö→o, ü→u).
- **Generated sütunlar:**
  - `factories.search_vector`: ad və hüquqi ad A çəkisi ilə, haqqında mətni B çəkisi ilə;
  - `products.search_vector`: məhsulun adı.
- **Səhv yazılış:** `pg_trgm` ilə yoxlanılır (`<%`, zavod adı üzrə).
  - Hostinqdə extension yoxdursa, axtarış avtomatik prefiks `LIKE`-a keçir;
  - bunun üçün indeks var, kod iş vaxtında bir dəfə yoxlayır.
- **Cache:**
  - axtarış nəticəsi, tab sayları və təkliflər `use cache` + `cacheLife("minutes")` + `FACTORIES_TAG` ilə saxlanılır, admin dəyişikliyi dərhal görünür;
  - ana səhifənin bölmələri `use cache` + `FACTORIES_TAG` ilə saxlanılır; tarif və əlaqə məlumatı 1-ci addımın funksiyalarındandır.
- **Client JS minimumdur:**
  - hero axtarış forması JS-siz işləyir (GET `/axtaris?q=`);
  - canlı təkliflər ilk fokusda lazy yüklənir;
  - mobil karuselin nöqtələri kiçik client island-dır;
  - əlaqə forması 1-ci addımın komponentidir.

**Spec:** [02-spec.md](02-spec.md) — §3 (render), §5 (URL `/axtaris?q=…&tab=fabrikler`), §6.1–6.2, §7.1–7.3 (WebSite + SearchAction, axtarış `noindex, follow`), §9.7 · Figma inventarı: [01-figma-analiz.md](01-figma-analiz.md) §4.1–4.2 · Əvvəlki plan: [06-addim-3-zavod-plan.md](06-addim-3-zavod-plan.md)

**Branch:** `addim-4-ana-axtaris`, `main`-dən (1d905b9).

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

### Tapşırıq 0 (controller): Figma export-ları

Figma API ~104 saat 429 verir (2026-11-26). Export-lar brauzerdəki Figma UI-dan aparılır, 2-ci və 3-cü addımlardakı kimi: export ayarı əlavə olunur, export edilir, sonra **Remove** basılır. Fayl dəyişmir.

**Yükləmədən əvvəl istifadəçidən icazə alınır** və faylların sayı deyilir (memory qaydası).

- **SVG (Tapşırıq 3 üçün):**
  - 6 tip illüstrasiyası (desktop: `88:1963`, `88:1893`, `88:1779`, `88:1680`, `1054:41059`, `1053:41044`; mobil versiyası eyni SVG-nin kiçildilməsidir);
  - MagnifyingGlass 28 px (hero input);
  - boş nəticə illüstrasiyası `182:8177` (292×292).

  Nəticə `public/icons/` və `public/home/`-a yazılır.
- **Şəkillər:**
  - hero şəkli: `102:2063` IMAGE fill (desktop) və `669:18660` (mobil);
  - `/files/:key/images` endpoint-i işləyirsə imageRef ilə yüklənir, işləmirsə UI-dan.
- **Referens PNG-lər** (Tapşırıq 4-dən əvvəl, 1x): hədəf siyahısı Tapşırıq 4-dədir.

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

### Tapşırıq 2: Axtarış səhifəsi və təklif API-si

**Figma:**
- desktop: `178:2584` (nəticə, Zavodlar tabı), `182:3162` … `1056:46529` (digər tablar), `182:5513` (Xəbərlər), `182:7985` (tapılmadı);
- mobil: `714:21240`, `715:21635`, `715:22112`.

**Fayllar:**
- `src/app/[lang]/search/page.tsx`;
- `src/app/api/search/suggest/route.ts`;
- `src/components/search/*` (`SearchTabs`, `SearchResults`, `SearchEmpty`);
- `src/i18n/routes.ts` (`searchHref`, tab seqmentləri);
- lüğətlər;
- `docs/02-spec.md` §6.2 / §9.7-yə qısa qeyd (Controller qərarları: say göstərilmir, `?n` istisnası);
- testlər: `tests/unit/search-params.test.ts`, `tests/e2e/search-page.spec.ts`.

**Interfeyslər:**
- `SEARCH_TABS = ["zavod", "fabrik", "sex", "emalatxana", "kombinat", "aqropark", "news"] as const`, `type SearchTab`.
- `searchHref(lang, q, tab?, n?): string`.
- `parseSearchParams(sp, lang): { q: string; tab: SearchTab | null; n: number }`:
  - `n` 12-yə yuvarlaqlaşdırılır;
  - aralıq 12–96;
  - yanlış dəyər → 12.
- `GET /api/search/suggest?q=…&lang=az` → `{ items: { name: string; typeLabel: string; href: string }[] }`:
  - `Cache-Control: public, max-age=60`;
  - `q` < 2 simvol olanda `{ items: [] }`;
  - yanlış `lang` olanda `az`.

**Davranış:**
- Breadcrumb: "Ana səhifə › Axtarış nəticəsi".
- `h1`: `“{q}” sözü üzrə axtarış nəticəsi` (desktop 28/34.72, mobil 24/29.76).
- **Tablar:**
  - hər tab link-dir (`aria-current="page"`);
  - desktop: seqmentli pill (konteyner `#F7F7F8`, r500, pad 4; aktiv ağ fon);
  - mobil: sarılan pill-lər (aktiv `#D2D5E5`, passiv `#F7F7F8` + stroke `#D8D9DF`).
- **Nəticələr:**
  - `FactoryCard` qridi: desktop 4 sütun, gap 20; mobil 1 sütun, gap 16;
  - ilk 4 kartın şəkli `eager` yüklənir;
  - hər kartın `id="n-{i}"` anker-i var.
- **"Daha çox nəticəyə bax":**
  - 244×40, stroke `#D8D9DF`, r4, mərkəzdə, yuxarıdan 48 boşluq;
  - say > n və n < 96 olanda görünür.
- **Boş nəticə:** MagnifyingGlass illüstrasiyası + "Axtarış nəticəsi tapılmadı" (22/28.16, `gray-500`).
- **Render:** səhifə `searchParams` oxuyur, dinamikdir. Kataloq səhifəsinin naxışı ilə qurulur (R12: bloklayan render); nəticələr cache-dən gəlir.
- **Metadata:** Controller qərarlarındakı kimi.

**E2e:**
- fixture zavodu ad, haqqında mətni və məhsul adı ilə tapılır, 3 dildə;
- default tab nəticəsi olan ilk tipdir, tab linkləri işləyir;
- "Daha çox" 12 → 24 göstərir, JS-siz də işləyir;
- boş və qısa sorğuda boş nəticə halı görünür;
- `noindex` meta-sı var;
- suggest API ≤ 6 element qaytarır və link düzgündür, `q` < 2 olanda boş qaytarır;
- gizli zavod nəticədə yoxdur.

### Tapşırıq 3: Ana səhifə

**Figma:**
- desktop `38:1045`:
  - hero `38:1043`;
  - Tövsiyə edilənlər `449:13537`;
  - tip bölmələri `29:720`, `29:724`, `29:1492`, `29:1507`, `1054:41070`, `1054:41090`;
  - tariflər `38:1216`;
  - əlaqə `560:15614`;
  - bölmələr arası boşluq 120.
- mobil `669:18832`:
  - hero `669:18835`;
  - bölmələr `682:19619`, `682:19721` …;
  - tariflər `680:19955`;
  - əlaqə `682:18924`;
  - boşluq 60.

**Fayllar:**
- `src/app/[lang]/page.tsx`;
- `src/features/home/queries.ts`;
- `src/components/home/*` (`Hero`, `TypeCards`, `HeroSearch`, `SearchSuggestions`, `FactorySection`, `CarouselDots`, `TariffsSection`);
- `src/components/contact/contact-section.tsx` (əlaqə səhifəsindən çıxarılır, hər iki səhifə istifadə edir; başlıq səviyyəsi prop-dur: səhifədə `h1`, ana səhifədə `h2`);
- `src/components/catalog/factory-card.tsx` (`variant="carousel"`: yalnız mobil üslublar dəyişir, desktop eynidir);
- `scripts/figma/hero-image.mts` (WebP 640/960/1520 variantları);
- lüğətlər, `src/lib/structured-data.ts` (`websiteJsonLd`, `siteOrganizationJsonLd`; zavodun `organizationJsonLd`-i `features/factory/view.ts`-dədir, ad toqquşmasın);
- testlər: `tests/e2e/home.spec.ts`, `tests/unit/home-sections.test.ts`.

**Interfeyslər:**
- `getHomeSections(): Promise<{ recommended: FactoryCardData[]; byType: Record<FactoryType, FactoryCardData[]> }>`:
  - hər siyahıda ≤ 12 element;
  - 7 kiçik `LIMIT 12` sorğusu mövcud partial indekslərlə (`factories_pub_default_idx`, `factories_pub_type_idx`) gedir, paralel işləyir;
  - nəticə `use cache` + `cacheTag(FACTORIES_TAG)` + `cacheLife("hours")` ilə saxlanılır.
- Tapşırıq 2-dən: `searchHref`, `GET /api/search/suggest`.

**Davranış:**
- **Hero desktop:**
  - sol blok 541 px: 3 sütun × 2 kart, hər kart 171×153, gap 14, `#F7F7F8`, stroke `#D8D9DF`, r10, pad 16;
  - kartda başlıq (18/24.3, 500) və sağ aşağıda illüstrasiya;
  - sağ blok 759×320: şəkil + gradient, pad 32, r10; başlıq 50/57.5 ağ;
  - axtarış: input 555×60 (ağ@0.08, backdrop blur, ikon 28, placeholder "Zavodlar, fabriklər və s..." 22.18 px) + "Axtar" düyməsi 124×60.
- **Hero mobil:**
  - şəkil bütün en boyunca 320×240, pad 24/16; başlıq 28/32.2;
  - input 288×40, "Axtar" 288×40;
  - altda 2 sütunluq tip kartları 139×102, gap 10.
- **`HeroSearch`:**
  - `<form role="search" method="get" action={href("search", lang)}>`;
  - input `name="q"`, gizli label;
  - JS-siz işləyir.
- **`SearchSuggestions`:**
  - ilk fokusda `import()` ilə yüklənir (`use-lazy.ts` naxışı);
  - ARIA combobox (`aria-expanded`, `aria-activedescendant`, listbox);
  - ↑↓ seçir, Enter açır, Esc bağlayır;
  - köhnə cavab yeni sorğunun üstünə yazılmır (AbortController).
- **`FactorySection`:**
  - başlıq `h2` (desktop 40/46, mobil 24/29.76) + "Hamısına bax" düyməsi:
    - desktop: sağda 164×40;
    - mobil: başlığın altında tam en;
  - desktop: qrid (4 × 3, gap 20);
  - mobil: karusel (kart 175, gap 10, scroll-snap, scrollbar gizli) + nöqtələr (10 px, gap 6, aktiv `#5D6B9A`, passiv `#EBECF3`), karuseldən 32 aşağıda.
- **`CarouselDots`:** client island. Server ilk nöqtəni aktiv render edir, island scroll-a görə yeniləyir; `lg`-də gizlidir.
- **Tariflər:**
  - başlıq "Ödənişli Tariflər" mərkəzdə, 1-ci addımın `TariffCard`-ı;
  - `joinHref` tariflər səhifəsindəki kimidir.
- **Əlaqə:** `ContactSection` (başlıq `h2`), məlumatı `getPage("contact")` və `getContactSettings()`-dən götürür.
- **SEO:** `WebSite` + `SearchAction` və `Organization` JSON-LD; metadata (title, description, canonical, hreflang) `pageMetadata`-dan.
- **JS:**
  - `perf:js` ana səhifəni ölçür, ≤ 150 000 B olmalıdır;
  - aşılarsa əlaqə formasının hidrasiyası görünəndə başlayır (`use-lazy`); bu qərar hesabata yazılır.

**E2e:**
- 3 dildə h1, 7 bölmə başlığı və tariflər görünür;
- tip kartı → tip səhifəsi; "Hamısına bax" → uyğun səhifə;
- kart → zavod səhifəsi;
- **hero axtarışı:**
  - JS ilə: 2 simvoldan sonra təkliflər çıxır (≤ 6), klaviatura ilə seçim zavod səhifəsini açır;
  - JS-siz: forma axtarış səhifəsini açır;
- mobil: karusel üfüqi scroll olur, nöqtə dəyişir;
- boş tip bölməsi gizlidir;
- əlaqə forması ana səhifədən göndərilir (Mailpit, 1-ci addımın testi naxışı ilə);
- JSON-LD `WebSite.potentialAction.target` düzgündür;
- **ara en:** 1024 / 1100 / 1280 px-də üfüqi overflow yoxdur (ana səhifə, axtarış, zavod səhifəsi; 3-cü addımdan qalan minor).

### Tapşırıq 4: Figma yoxlaması, fixture, tam yoxlama

- **Fixture (`db:seed-figma`):**
  - ana səhifənin hər bölməsinin ilk 12 kartı Figma ilə eyni olmalıdır: tip yazısı, şəkil və "Təsdiqlənib". Figma sırası lokal `file.json`-dan oxunur (imageRef və tip mətni);
  - axtarış hədəfi `?q=Lorem&tab=zavodlar` ilə çəkilir. Kartlar Zavodlar kataloqunun 1-ci səhifəsi ilə eyni sıradadır; başlıqdakı söz fərqi (`“Agro Trade”` → `“Lorem”`) alias kimi qeyd olunur, səbəbi yazılır;
  - 1–3-cü addımların hədəfləri yaşıl qalmalıdır. Toqquşma olarsa, ignore/maxDiff səbəbi ilə qeyd olunur.
- **Hədəflər (`tests/visual/targets.json`, referenslər `design/reference/<bp>/`):**
  - desktop: `home-hero` (38:1043), `home-recommended` (449:13537), `home-zavodlar` (29:720), `home-tariffs` (38:1216), `home-contact` (560:15614), `search-results` (178:2587), `search-empty` (182:7988);
  - mobil: `home-hero` (669:18835), `home-recommended` (682:19619), `home-zavodlar` (682:19721), `home-tariffs` (680:19955), `home-contact` (682:18924), `search-results` (714:21241), `search-empty` (715:22113);
  - nəticə qridi crop-la ilk sətrə qədər kəsilə bilər (səbəbi ilə);
  - karuselin görünən hissəsi Figma ilə eynidir (ilk 2 kart).
- **Sürət:** `perf:search`, `perf:catalog`, `perf:factory`, `perf:js` (ana səhifə daxil).
- **Tam yoxlama:**
  - typecheck, lint, unit;
  - tam e2e;
  - `visual:check` (1–4-cü addımların bütün hədəfləri).
- **Açıq sual (1-ci addımdan):** canlı Figma-da əlaqə kadrı +159 px aşağı düşüb. Ana səhifənin əlaqə bölməsi də eyni komponentdir, ona görə istifadəçidən yenidən soruşulur.

---

## Final dalğasına salınan minor-lar (3-cü addımdan)

- Mobil breadcrumb: `sr-only` linklər klaviatura ilə fokus alır, amma fokus görünmür.
- Məhsul təsviri hələ `pre-line`-dır, digər yerlər `proseBlocks`-dur; eyniləşdirilməlidir.
- Mobil tab pill FILL / HUG fərqi.
- `capture.mjs` `routeVideoStill`: ytimg şəkli yoxdursa asılı qalır, timeout lazımdır.
- 3-cü addımın Tapşırıq 4 minor-ları:
  - DB asılanda gözləyən yükləmələr toplanır (limit və ya ləğv);
  - məhsul səhifələməsində və kartlarda `preview` parametri itir.
- Mobil məhsul kartında ad bir neçə simvoldan sonra kəsilir. Bu, dizayn qərarıdır; final hesabatında istifadəçiyə sual kimi qeyd olunur.

---

## Addım 4 bitdi sayılır, əgər:

- [ ] Ana səhifə 3 dildə açılır: hero, Tövsiyə edilənlər, 6 tip bölməsi, tariflər, əlaqə forması. Linklər düzgün yerə aparır.
- [ ] Axtarış ad, hüquqi ad, haqqında mətni və məhsul adı üzrə tapır; Azərbaycan hərflərinə və səhv yazılışa dözümlüdür. 7 tab, "Daha çox" və boş hal işləyir, JS-siz də.
- [ ] Canlı təkliflər (≤ 6, 250 ms) klaviatura ilə idarə olunur və ilk yükləmədə JS yükləmir.
- [ ] Axtarış səhifəsi `noindex, follow`-dur; ana səhifədə `WebSite` + `SearchAction` və `Organization` var.
- [ ] `perf:search` SQL ≤ 50 ms (təkliflər ≤ 20 ms), `perf:js` ≤ 150 000 B (ana səhifə daxil).
- [ ] typecheck, lint, unit, e2e və `visual:check` (1–4-cü addımlar) yaşıldır.
