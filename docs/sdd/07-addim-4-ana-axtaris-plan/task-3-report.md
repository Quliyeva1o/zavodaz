# Tapşırıq 3 hesabatı — Ana səhifə

Status: DONE_WITH_CONCERNS.

(Kod iş kompüterində yazılıb, yoxlanmadan WIP commit edilib (79fa378); bu hesabat ev kompüterində edilən tam yoxlamanın nəticəsidir.)

## Nə qurulub
- `src/app/[lang]/page.tsx`, `src/features/home/*` (`getHomeSections`), `src/components/home/*`: hero + axtarış (canlı təklif), 6 tip kartı, "Tövsiyə edilənlər" / "Zavodlar" karusel (desktop qrid, mobil üfüqi scroll + nöqtələr), Tariflər bölməsi, Əlaqə bölməsi (`ContactSection`, əlaqə səhifəsi `h1`, ana səhifə `h2`).
- `FactoryCard variant="carousel"`, `Button` variant `soft`, `magnifying-glass` ikonu, yeni text token-lər `hero-search`, `mob-type-card`.
- `websiteJsonLd`, `siteOrganizationJsonLd`.
- `scripts/figma/hero-image.mts` → `public/home/hero-{640,960,1520}.webp`.
- `catalog-sql.ts`: `cardColumns`, `DEFAULT_ORDER`, `PUBLISHED` export edir (paylaşılan).
- Testlər: `tests/e2e/home.spec.ts` (18 test), `tests/unit/home-sections.test.ts`.

## Ev kompüterində tapılan və düzəldilən
- `package-lock.json` `@floating-ui/dom`-la sinxron deyildi → `npm install`.
- `.env.local`-da `IP_HASH_SALT`, `UPLOAD_DIR`, `SMTP_HOST`/`SMTP_PORT` yox idi (prod build və admin-contact e2e-si üçün lazımdır) → əlavə edildi.
- `ADMIN_PASSWORD` 12 simvoldan qısa idi (seed rədd edirdi) → 14 simvollu təsadüfi parolla əvəz edildi (yalnız lokal admin, `.env.local`-da).
- `zavod-az-ev-ucun.zip` iş kompüterinin resetlənməsi ilə itdi: `design/.cache`, `design/manual-export` yox idi. Yenidən Figma API-dən çəkildi (`npm run figma:assets -- --photos` + `AGRO_IMAGES` siyahısı üçün müvəqqəti skript + video-still üçün 1 əlavə şəkil). `public/home/*` və Tapşırıq 0-ın SVG/hero asset-ləri git-də committed olduğu üçün təsirlənməyib.
- 1440-da desktop qrid 4 sütun əvəzinə 3 göstərirdi (`lg:grid-cols-3` 4-sütunluq sinfi üstələyirdi) — iş kompüterində düzəldilib (`min-[85rem]:grid-cols-4`), ev kompüterində təsdiqləndi (brauzerdə yoxlanıldı: ana səhifə və axtarış, hər ikisi 4 sütun).

## Nəticələr
- typecheck, lint təmiz; unit 251/251.
- `npm run build` uğurlu.
- Tam e2e: **276/276** (18 yeni ev kompüterində), 2 ilkin uğursuzluq (`admin-contact` mail, `admin-factory-content` cleanup) mühit səbəbindən idi (SMTP ayarı yox idi / paralel işə düşmə sırası) — düzəldikdən sonra tam keçid.
- `perf:js`: ana səhifə 141 986 B (limit 150 000), ən ağır səhifədir.
- `visual:geometry` (canlı Figma, yeni hesabdan təzə token): 64 hədəfdən 60 OK. 4 uğursuzluq, **heç biri bu tapşırığın koduna aid deyil**:
  - `desktop/footer`: 1px ölçü fərqi (371→372) — Footer-ə bu tapşırıq toxunmayıb, yeni kompüterin render fərqi görünür.
  - `desktop/contact`: bütün məzmun 159.8px aşağı — sənədin Açıq sual #1-i (dizayner Figma-da yuxarıya yeni element əlavə edib, sayt köhnə təsdiqlənmiş versiyaya uyğundur); qərar gözləyir.
  - `desktop/product`, `mobile/product`: "Müraciət et" və s. saytda yoxdur — 8-ci bölmədəki dizayner əlavələri (Tapşırıq 8), hələ qurulmayıb, gözləniləndir.
- `visual:compare` (piksel): 64 hədəfdən 62 OK. 2 uğursuzluq: `desktop/footer` (SIZE), `mobile/footer` (2.67% > 2.5%) — yuxarıdakı eyni, koda aid deyil.
- Tapşırıq 4-ün öz hədəfləri (ana səhifənin 14 Figma hədəfi, `tests/visual/targets.json`-a hələ əlavə olunmayıb) bu tapşırığın əhatəsində deyil.

## Narahatlıqlar
- `desktop/footer` / `mobile/footer` görüntü fərqi: bu tapşırığın commit-lərində Footer-ə toxunan dəyişiklik yoxdur (yoxlandı: yalnız yeni, istifadə olunmayan token/button/icon əlavələri). Yeni kompüterin Chrome/şrift render fərqi ehtimalı yüksəkdir; kök səbəb tapılmayıb.
- `desktop/contact` 159px sürüşməsi — Açıq sual #1, qərar tələb edir (saytı köhnə saxlamaq davam, yoxsa Figma-nın yeni tərtibatına uyğunlaşdırmaq).
- Hero axtarış və karusel canlı DOM-da yoxlanıldı (`home.spec.ts` + brauzerdə əl ilə), amma Figma piksel hədəfləri (Tapşırıq 4-ün öz işi) hələ yazılmayıb.
