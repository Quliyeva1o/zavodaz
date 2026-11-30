# Brief — Tapşırıq 3 (plan: docs/07-addim-4-ana-axtaris-plan.md, spec: docs/02-spec.md)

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

