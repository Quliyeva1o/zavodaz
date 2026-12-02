# Brief — Tapşırıq 2 (plan: docs/07-addim-4-ana-axtaris-plan.md, spec: docs/02-spec.md)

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
- Ruling: R2 accept Task 1's perf-driven deviations (ts_rank, conditional trigram net, product match ≥3 chars, two-phase suggest) — they keep the ≤50 ms gate; cost if wrong: slightly different ranking than ts_rank_cd/always-on trigram.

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

