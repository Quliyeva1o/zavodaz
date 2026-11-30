# Tapşırıq 2 review (3a664ce..cf483af)

Verdiktlər: spec uyğunluğu ✅, keyfiyyət Approved (Minor düzəlişlərlə). Critical və Important tapıntı yoxdur.

## Spec uyğunluğu (✅)
- URL-lər: `searchHref` / `href("search")` /axtaris, /en/search, /ru/poisk. `tab` lokal seqmentdir, news `staticRoutes.news` ilə. Yanlış tab `null` olur və səhifə `FACTORY_TYPES.find(count>0) ?? SEARCH_TABS[0]` seçir (search/page.tsx:118).
- Say göstərilmir, `getSearchCounts` yalnız default tab və `hasMore` üçündür (page.tsx:117-129).
- `?n`: `parseSearchParams` 12–96 aralığına, 12-nin misli yuxarı yuvarlayır, yanlış dəyər → 12 (params.ts:300-301); `hasMore = total > n && n < 96`; ankerlər `n-{i+1}`, link `#n-{n+1}`; JS-siz.
- Boş və ya qısa sorğu: `getSearchCounts` / `getSearchResults` normallaşdırmadan sonra DB-yə getmir. Xəbərlər tabı boş hal göstərir.
- Metadata: `noindex, follow`, canonical yox, title `“{q}” — axtarış | Zavod.az` (3 dildə), robots.txt `/axtaris`-i bağlamır, breadcrumb və h1 mətni düzgündür. İstifadəçi mətni JSX ilə escape olunur.
- Suggest API: forma, `Cache-Control: public, max-age=60`, q<2 → `[]`, yanlış lang → az, ≤6 (`SUGGEST_LIMIT`), q 100 simvola kəsilir.
- `<a>` istifadə olunub, `next/link` yoxdur. Rənglər və text style-lar token-dəndir. Yeni client komponenti yoxdur. Spec §6.2/§9.7 qeydləri əlavə olunub.

## Keyfiyyət

### Critical
Yoxdur.

### Important
Yoxdur.

### Minor
1. `src/i18n/dictionaries/az.ts` (factory bloku, `sections:"Zavod bölmələri"`): əlaqəsiz diff səs-küyü, `sections: ` boşluğu silinib. Ssenari: format yoxlaması və ya növbəti merge-də lazımsız fərq yaranır. Geri qaytarmaq lazımdır.
2. `src/components/search/search-results.tsx:223`: mobil "Daha çox" düyməsi `w-full` (288) olur, Figma-da 244×40 mərkəzdədir. Hesabatda Figma seçimi kimi qeyd edilib, amma brief 244 deyir; Tapşırıq 4-də Figma ilə yoxlanmalıdır.
3. `search-results.tsx:212`: qrid `sm:2 / lg:3 / ≥1360:4` sütundur, brief isə desktop 4 sütun deyir. 1024–1359 px aralığında Figma-dan fərqlənir. Əsaslandırılıb (4 sütun çox dar olardı), amma Tapşırıq 4-də təsdiq lazımdır.
4. `tests/e2e/search-page.spec.ts:657`: `main script:not([type])` yoxlaması zəifdir. Ssenari: escape qırılsa və `<script>` mətn kimi deyil, element kimi render olsa, `type` atributu olan və ya `main`-dən kənardakı variantlar keçər. Daha dəqiq yoxlama: h1 mətni literal `<script>alert(1)</script>` olmalıdır.
5. `tests/e2e/search-page.spec.ts`: e2e qırmızı mərhələ icra edilməyib (hesabat da qeyd edir). Process pozuntusu kiçikdir, nəticəyə təsiri yoxdur. İki paralel `playwright` işə salınması səbəbindən tam e2e-nin təmiz bir keçidi yoxdur, controller bunu yenidən işlədəcək.
6. `search-page.spec.ts:559`: kart linkinin `/fabrik/e2e-sp-zavod` olması yoxlanır, yəni zavod tipli kartın faktiki URL-i `/fabrik/...`-dir. Bu kataloqun mövcud davranışıdır, test bunu sabitləyir. Problem deyil, qeyd üçündür.
7. Hesabata görə kart və "Daha çox" həndəsəsi canlı ölçülməyib (dev DB-də nəticə yox idi). Tapşırıq 4-də `visual:geometry` ilə qapanmalıdır.
