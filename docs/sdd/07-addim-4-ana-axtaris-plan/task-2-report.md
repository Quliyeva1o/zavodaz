# Tapşırıq 2 hesabatı — axtarış nəticə səhifəsi və təkliflər API-si

Status: DONE_WITH_CONCERNS.

## Nə qurulub
- `src/app/[lang]/search/page.tsx`: blokləyən render (`instant = false`), `PageShell` (heading=false) + öz h1, `SearchTabs`, nəticələr və ya `SearchEmpty`. Metadata: `“{q}” — axtarış | Zavod.az`, `noindex, follow`, canonical yoxdur. Default tab = nəticəsi olan ilk tip (say `getSearchCounts`-dan), hamısı boşdursa Zavodlar. Xəbərlər tabı həmişə boş hal.
- `src/components/search/`: `search-tabs.tsx` (link, `aria-current`), `search-results.tsx` (FactoryCard qridi, `id="n-{i}"` ankerləri, ilk 4 kart eager, "Daha çox" `?n=+12#n-{n+1}`), `search-empty.tsx` (`/home/search-empty.svg`, 292 / mobil 166).
- `src/app/api/search/suggest/route.ts`: `{items:[{name,typeLabel,href}]}`, `Cache-Control: public, max-age=60`, q ≤ 100, yanlış lang → az.
- `src/i18n/routes.ts`: `SEARCH_TABS`, `SearchTab`, `searchTabSegment`, `searchHref(lang,q,tab?,n?)`. `src/features/search/params.ts`: `parseSearchParams` (n 12-yə qədər yuxarı yuvarlaq, 12–96, səhv → 12; tab yalnız dilin seqmenti).
- Lüğətlər (az/en/ru `search` bloku), `docs/02-spec.md` §6.2 (`?n` keyset istisnası) və §9.7 (say göstərilmir, noindex, `?n`).
- Testlər: `tests/unit/search-params.test.ts`, `tests/e2e/search-page.spec.ts` (12 test), `tests/e2e/db.ts` (`seedSearchFixture`, `e2e-sp-` prefiksi, "zqxpage"/"zqxonlyprod" sözləri).

## TDD
- Unit RED: `params.ts` yox idi (modul tapılmadı), GREEN 5/5 sonra. E2e spec implementasiyadan əvvəl yazıldı, amma qırmızı icra edilmədi (səhifə/route yox idi); ilk yaşıl icra: 11/12, 1 test öz fərziyyəm səhv olduğu üçün düzəldildi (təkliflər "zqxpage zavod" sorğusunda dəqiq uyğunluqdan sonra trigram şəbəkəsindən əlavə elementlər də qaytarır: Tapşırıq 1 davranışı; test `items[0]`-ı yoxlayır).

## Nəticələr
- typecheck, lint təmiz; unit 247/247.
- `npm run build` uğurlu (əsas qovluqda, 3100-də öz serverim).
- Yeni spec 12/12. Tam e2e: 257 passed + 1 failed (`factory-rating` limit testi). Səbəb: təsadüfən iki `playwright test` paralel işə düşdü (ikincisini dayandırdım), paylaşılan DB/limit cədvəli pozuldu. `factory-rating.spec.ts` tək işlədildi: 10/10 keçdi. Yəni tam suite-in təmiz bir keçidi göstərilmədi, 258-in hamısı fərqli işə salmalarda keçdi.
- `perf:js`: maksimum 141 387 B (`/kataloq` 320), büdcə 150 000. Yeni client komponenti yoxdur (hamısı server), `/axtaris` perf:js siyahısında deyil.
- Həndəsə (1440): breadcrumb y=159, h1 y=212 hündürlük 34.7, tablar y=271 hündürlük 52 (eni 802.9 vs Figma 806, şrift yuvarlaması), mobil (320): h1 y=135, tablar y=219 hündürlük 128, pill hündürlüyü 36 — Figma ilə uyğun. Kart/düymə ölçüləri yoxlanmayıb (Tapşırıq 4).

## Figma seçimləri
- Tab sayı göstərilmir (Figma). Desktop pill-lər `h-11`, mobil `h-9` (Figma sabit hündürlük); passiv mobil stroke `ring-inset` (eni dəyişmir).
- Qrid: 1 → sm 2 → lg 3 → ≥1360px 4 sütun (1440-da Figma-dakı 4×315; dar ekranda 4 sütun çox dar olardı).
- Boş hal desktopda tablardan 32 (Figma), mobil 24.
- Mobil "Daha çox" tam en (288), desktop 244.

## Narahatlıqlar
- Yuxarıdakı tam e2e keçidi təmiz deyil (yuxarı bax).
- Səhvən boş `noop` tapşırıqlı bir Agent çağırışı etdim (qayda: alt agent yox); heç nə icra etmədi, heç bir fayla toxunmadı.
- Kart quraşdırma həndəsəsi (4 sütun, 429 hündürlük) və "Daha çox" 244×40 canlı ölçülməyib; dev DB-də "çay" nəticə qaytarmadı, fixture isə testdən sonra silinir.
- `FactoryCard` `id` anker üçün `div` sarğısı ilə əhatə olunub.
