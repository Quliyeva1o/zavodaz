# Addım 5 — Xəbərlər və bannerlər: icra planı

> **Yüngül proses** (istifadəçi qərarı, 3-cü addımdan bəri): hər tapşırığa bir review (sonnet); Critical/Important bir dövrədə düzəlir, controller testlə yoxlayır; minor-lar addımın sonunda toplu; addım sonunda bütöv-branch final review (opus) + bir düzəliş dalğası + `visual:check`.
>
> **Qeyd:** bu kompüterdə `superpowers:subagent-driven-development` skill-i qoşulu deyil (əvvəlki addımların `brief.sh`/ledger skripti bu sessiyada yoxdur). Eyni prosesi əl ilə təkrarlayıram: hər tapşırıq üçün `docs/sdd/09-addim-5-xeberler-plan/task-N-brief.md` yazılır, iş görülür, review nəticəsi `task-N-review.md`-yə, hesabat `task-N-report.md`-yə yazılır, `progress.md` yenilənir — fayl adları və qovluq əvvəlki addımlarla eynidir.

**Məqsəd:**
- **Xəbərlər:** admin-dən yaradılıb idarə olunan məqalələr (başlıq, tarix, örtük şəkli, mətn, **əlavə şəkillər (qalereya) və video linki**, könüllü əlaqəli zavod); ictimai siyahı (`/xeberler`, "Daha çox göstər") və daxili səhifə (`/xeberler/{slug}`, oxşar xəbərlər, paylaş düymələri); ana səhifənin "Xəbərlər" bölməsi; axtarışın "Xəbərlər" tabının doldurulması.
- **Bannerlər:** admin-dən idarə olunan reklam banner-ləri (şəkil hər dildə, link, tarix aralığı, sıra); demək olar **bütün səhifələrin footer-dən əvvəlki ortaq yeri** + ana səhifənin 3 əlavə yeri + zavod səhifəsinin və xəbər daxili səhifəsinin şaquli sidebar yeri.

**Spec:** [02-spec.md](02-spec.md) §4 (data modeli), §6.2 (keyset səhifələmə), §7 (SEO/sitemap), §8 (çoxdillilik), §9.7 (axtarış), §9.8 (admin) · Figma inventarı: [01-figma-analiz.md](01-figma-analiz.md) §3 ("Reklam bannerləri"), §4.1 (ana səhifə), §4.6 (Xəbərlər) · Əvvəlki plan (format nümunəsi): [07-addim-4-ana-axtaris-plan.md](07-addim-4-ana-axtaris-plan.md) · Vəziyyət: [08-davam-et.md](08-davam-et.md).

**Branch:** `addim-5-xeberler`, `main`-dən (91e6698, PR #5 mərc olunandan sonra).

---

## Açıq sualların cavabları (istifadəçi, bu planın hazırlanması zamanı)

- **R1 — Xəbər məqaləsinin şəkil/video-su:** admin örtük şəklindən başqa **əlavə şəkil(lər) və video linki də** əlavə edə bilməlidir. Figma-da ayrıca "Xəbər əlavə et" admin kadrı **yoxdur** (admin panelinin heç bir hissəsi Figma-da yoxdur — spec §9.8-dəki digər admin bölmələri kimi sadə və funksional qurulur, dizaynerə sual vermirik).
  - Qərar: admin formu → örtük şəkli (vacib) + başlıq + tarix + mətn (vacib) + **əlavə şəkillər** (0–3 — Tapşırıq 1-də sadələşdirildi, aşağıdakı "Controller qərarları"na bax, `news_images`, factory/product şəkilləri kimi) + **video linki** (YouTube URL, könüllü) + əlaqəli zavod (könüllü select, VIP/Premium "reportaj" üçün, spec-in `news.factory_id`-i).
  - Daxili səhifədə sıra: örtük → tarix+başlıq → mətn → qalereya (varsa) → video (varsa) → Paylaş. Figma-dakı mətn-arası lorem şəkil/video bəzəkdir, bu sıra ilə əvəzlənir.
- **R2 — Banner yerləri:** bütün səhifələrin footer-dən əvvəlki 240px (mobil 79px) yeri **bir ortaq slot** (`footer`) kimi qurulur, sayt-boyu bir dəfə (layout-da). Ana səhifənin bölmələr-arası 3 yeri (`home-1/2/3`) və zavod/xəbər-daxili səhifələrin şaquli sidebar yeri (`factory-sidebar`, `news-sidebar`) ayrıca slotlardır. Cəmi **6 slot**.
- **R3 — Bir slotda çox banner:** hələlik **yalnız 1 banner göstərilir** (slotun aktiv bannerlərindən `sort`-u ən kiçik olan). Rotasiya/dövr etmə yoxdur. İstifadəçi sonra bunu dəqiqləşdirəcək (indi rotasiya **qurulmur**, sonra asan əlavə olunacaq şəkildə sadə saxlanılır).
- **R4 — Qalereya 0–3 (controller, Tapşırıq 1 review-dan sonra):** planlaşdırılan 0–6 əvəzinə 3 sabit yer saxlanıldı (admin formu 3 ayrıca `UploadField` göstərir, `replaceGallery` hər save-də qalereyanı tam əvəz edir). Səbəb: sadəlik və admin formu daha yüngüldür; `news_images` cədvəli özü limitsizdir, sonra artırmaq asandır. `schema.ts`-dəki şərh və bu sənəd buna uyğunlaşdırıldı.
- **R5 — Paylaş ikonlarının həqiqi platformaları (controller, Tapşırıq 6):** Tapşırıq 0-da bu araşdırılmamışdı (vektor node-lar lokal keşdə görünmür), ona görə ilk tətbiqdə təxmini WhatsApp+E-mail+"linki kopyala" seçildi. Tapşırıq 6-da daxili brauzerlə Figma UI-dan (178:2791) birbaşa baxılıb: **Facebook, LinkedIn, X, Telegram** (bu sırayla). `ShareButtons` bu 4 platformanın həqiqi paylaşım linkləri ilə yenidən yazıldı (sosial SDK/tracking yoxdur, hər biri sadə `?url=...` paylaşım linkidir), "linki kopyala" düyməsi götürüldü (Figma-da yoxdur, 5-ci ikon olardı). Yeni ikonlar `public/icons/share-{facebook,linkedin,x,telegram}.svg` — mövcud `social-*` ikonlarının qlifləri (marka rəngi, `gray-100` dairə fonu), Telegram üçün yeni çəkilib (bu rəng/kompozisiya Figma-dakı kimidir).
- **R6 — `perf:news` əlavə edildi (Tapşırıq 6):** `scripts/seed/load.mts`-ə 40 media + 5000 xəbər (85% dərc/8% qaralama/7% planlaşdırılmış paylanması, 2 illik tarix aralığı) əlavə olundu; `scripts/perf/news.mts` siyahı (n=12/96, cəmi say) və axtarış (`searchNews`/`countNews`) sorğularını EXPLAIN ANALYZE ilə ölçür, qapı ≤50 ms (`news` cədvəlində seq scan yoxdur). Bütün sorğular hədəf daxilindədir (4233 dərc olunmuş xəbərdə).
- **R7 — Məhsul təsviri `Prose` ilə (Tapşırıq 6, köhnə minor həll edildi):** `products.tsx`-dəki məhsul daxili səhifəsinin tam təsviri (`whitespace-pre-line` tək `<p>`) xəbər mətni ilə eyni `Prose` komponentinə keçirildi (hər sətir öz `<p>`-si, "- " sətirləri bullet siyahı) — `08-davam-et.md`-dəki köhnə uyğunsuzluq (zavod "haqqında" mətni artıq `Prose` istifadə edir, məhsul təsviri etmirdi) aradan qalxdı. `tests/e2e/factory-products.spec.ts`-dəki uyğun test yeniləndi (iki sətir indi iki ayrı `<p>`-dir, `factory-page.spec.ts`-in "about" testi ilə eyni naxış).

## Arxitektura

- **Data modeli (yeni, `drizzle/00NN_*.sql` + `src/db/schema.ts`):**
  ```
  news         id, slug{az,en,ru}, title{az,en,ru}, excerpt{az,en,ru}, body{az,en,ru},
               cover_id → media, video_url(text, null), factory_id(nullable → factories),
               published_at(timestamptz, null = qaralama), search_vector(generated, title+excerpt),
               created_at, updated_at
  news_images  news_id, media_id, sort            (max 6, factory_images naxışı ilə)
  banners      id, slot, image_id{az,en,ru} → media, url(text), active_from, active_to, sort
  ```
  - `banners` spec-də artıq var (bölmə 4), dəyişiklik yoxdur.
  - `news.search_vector`: `az_norm` + `simple` konfiqurasiya, `title` A çəkisi, `excerpt` B çəkisi (3-cü addımın `factories.search_vector` naxışı ilə, amma `{az,en,ru}`-nin **hamısından** generated sütun — dil seçiləndə axtarış həmin dildəki məzmunu tapır).
  - `published_at IS NULL` = qaralama (ictimai heç yerdə görünmür); `published_at > now()` = planlaşdırılıb (hələ görünmür); keçmiş/indiki = canlı. Spec-də ayrıca `status` sütunu yoxdur, bu sahə kifayətdir.
  - **Banner aktivliyi:** `(active_from IS NULL OR active_from <= now()) AND (active_to IS NULL OR active_to >= now())`.
- **Banner slotları (texniki açar, Figma ölçüləri):**
  | Slot | Yer | Desktop | Mobil |
  |---|---|---|---|
  | `footer` | hər səhifənin footer-dən əvvəli (ortaq, layout-da bir dəfə) | 1320×240, r10 | tam en×79, r6 |
  | `home-1` | ana səhifə: Tövsiyə edilənlər → Zavodlar arası | 1320×240 | tam en×79 |
  | `home-2` | ana səhifə: Fabriklər → Sexlər arası | 1320×240 | tam en×79 |
  | `home-3` | ana səhifə: Emalatxanalar → Kombinatlar arası | 1320×240 | tam en×79 |
  | `factory-sidebar` | zavod səhifəsi, sağ sütun (yalnız desktop) | 397×533 | — |
  | `news-sidebar` | xəbər daxili səhifə, sağ sütun (yalnız desktop) | 420×574 | — |

  Bir `<BannerSlot slot="..." variant="wide"|"vertical">` komponenti bütün yerlərdə işlədilir (ölçü container-dən gəlir); banner yoxdursa (və ya aktiv deyil) heç nə render olunmur (boşluq da yoxdur — Figma-da bütün yerlər həmişə doludur, amma boş DB halında layout sınmamalıdır).
- **Cache:** `news`, `news:{id}`, `banners` teqləri (spec §3). Admin dəyişəndə `invalidateTags()`.
- **Axtarış:** `SEARCH_TABS`-dəki `"news"` artıq mövcuddur (`src/i18n/routes.ts:85`); bu addımda `searchNews()` sorğusu əlavə olunur (3-cü addımın `az_norm`/trigram alətlərini `news.search_vector` üzərində təkrar istifadə edir, amma ayrıca kiçik funksiya — factories axtarışına toxunmur).

---

## Ümumi qaydalar

- **UI Figma-dan:** ölçülər `npm run figma:inspect -- <node-id>` ilə (bax aşağıdaki node cədvəli), gözlə ölçülmür. Figma API hazırda (bu planın yazıldığı gün) ~108 saat 429 verir — skript özü `design/.cache/file.json` (2026-11-26) lokal nüsxəsinə keçir, bu tarix dizaynın son dəyişikliyindən (2026-11-11) sonradır, ona görə etibarlıdır. Tapşırıq icra olunarkən token sərbəst olarsa, canlı API ilə bir dəfə təsdiqlənsin.
- **Prioritet funksionallıq və sürətdir, UI normal olmalıdır** (istifadəçi qaydası). Hər yeni client komponenti `npm run perf:js` ilə ölçülür (ana səhifə onsuz da ən ağırdır, yeni bölmə onu aşırmamalıdır).
- **Token qaydası:** rəng/text style yalnız `tokens.css`-dən; yeni mətn stilı lazım olarsa generator ilə əlavə olunur.
- **Dil:** xəbər və banner məzmunu admin-dən `{az,en,ru}` (boş dil AZ-a fallback, admin-də qırmızı nişan — spec §8, `pages`/`faq` admin naxışı).
- **Linklər:** `next/link` yox, adi `<a>` (3-cü addım R14).
- **Səhifələmə:** `/xeberler` keyset (cursor) ilə, OFFSET yox (spec §6.2).
- **Testlər:** TDD, `typecheck && lint && test:unit`, `build` + `playwright test` (3100-ü əvvəlcə `lsof -ti:3100` ilə yoxla/bağla), öz datasını `e2e-` prefiksi ilə izolə edir.
- **Commit:** Azərbaycanca, sonda `Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>`.
- **Mühit:** Docker DB `localhost:5442`; yoxdursa BLOCKED bildir, istifadəçidən Docker Desktop açmasını xahiş et.

## Controller qərarları (plan anında)

- **Xəbər siyahısı kartı** (Figma `Card` komponenti, 420×457: şəkil 420×300 + tarix/başlıq/təsvir) **ana səhifə, `/xeberler`, axtarışın Xəbərlər tabı və "oxşar xəbərlər"-də eyni komponentdir** (`NewsCard`) — yalnız ilk sətirdə (ana səhifə + `/xeberler`) 1 "featured" kart (böyük şəkil + üzərində başlıq kartı + paylaş düymələri) əlavədir, onu ayrıca `FeaturedNewsCard` göstərir.
- **Ana səhifə sırası dəyişmir, yalnız genişlənir** (Figma `38:1045`): hero → **Xəbərlər (yeni)** → Tövsiyə edilənlər → `home-1` → Zavodlar → Fabriklər → `home-2` → Sexlər → Emalatxanalar → `home-3` → Kombinatlar → Aqroparklar → Tariflər → Əlaqə → `footer` (mövcud sıra 4-cü addımdan, bax `src/app/[lang]/page.tsx`).
- **Xəbər bölməsi boşdursa** (heç bir dərc olunmuş xəbər yoxdur) — digər bölmələr kimi gizlədilir.
- **Paylaş düymələri:** sosial SDK/tracking yoxdur; sadə `<a href="https://wa.me/?text=...">`, `mailto:`, `https://t.me/share/url?...` və "linki kopyala" (kiçik client island, `navigator.clipboard` + fallback). Figma-dakı 4 dairəvi ikonun həqiqi platformaları Tapşırıq 0-da Figma-dan yoxlanılır (vektor node-lar lokal keşdə görünmür, UI export lazım ola bilər).
- **Oxşar xəbərlər:** cari məqalədən başqa, ən son dərc olunan 3 xəbər (sadə sorğu, `factory_id` uyğunluğu yoxdur — spec bunu tələb etmir).
- **Slug dəyişəndə** `redirects` cədvəlinə yazılır (factories/products naxışı), köhnə URL 301 ilə.
- **Sitemap:** `news.xml` (spec §7.5-də onsuz da planlaşdırılıb, indi doldurulur), `NewsArticle` JSON-LD (spec §7.2).
- **Axtarışın Xəbərlər tabı:** `searchNews(q, limit)` — `az_norm`/trigram (3-cü addımın funksiyaları), `title`/`excerpt` üzərində; nəticə sayı tab sayı sorğusuna əlavə olunur (`countFactoriesByType` kimi, amma ayrıca `countNews(q)`); default tab məntiqinə təsir etmir (yalnız 6 tip + Xəbərlər, "ilk nəticəsi olan" halında Xəbərlər də namizəddir).
- **Admin naxışı:** `pages`/`faq`/`factories` admin-lərinin eynisi (siyahı → forma, `actions.ts` Server Action, `UploadField` şəkil üçün). Figma-da admin yoxdur, sadə cədvəl + forma.

---

### Tapşırıq 0 (controller, qısa): Figma yoxlaması və ikon export-u

- Canlı Figma-da (token sərbəst olarsa) bu planın node cədvəli bir dəfə təsdiqlənir; fərq varsa plan yenilənir.
- Paylaş düymələrinin 4 ikonu (`178:2794`, `255:9990`, `255:9992`, `178:2796`) UI-dan (Properties → Export, real klik, sonra Remove) yoxlanılır — platforma müəyyən olunur, SVG lazımdırsa export olunur (icazə alıb fayl sayını deyərək).
- Boş nəticə/placeholder ikonu lazım deyil (xəbər siyahısı boş olanda hələlik mətn kifayətdir, Figma-da ayrıca hal yoxdur).

### Tapşırıq 1: Verilənlər bazası + admin — Xəbərlər

**Fayllar:**
- `drizzle/00NN_news.sql` (`news`, `news_images`, generated `search_vector`, GIN indeks, FK-lər);
- `src/db/schema.ts`;
- `src/features/news/{schema,queries,admin,admin-db}.ts` (admin CRUD, `factories`/`pages` admin naxışı);
- `src/app/admin/(panel)/news/{page.tsx,news-form.tsx,actions.ts,[id]/page.tsx,new/page.tsx}`;
- testlər: `tests/unit/news-validation.test.ts`, `tests/e2e/admin-news.spec.ts`.

**Davranış:**
- Forma: başlıq/təsvir/mətn `{az,en,ru}` tab-larla (boş AZ-a fallback, qırmızı nişan — `pages` admin naxışı); örtük şəkli (vacib, `UploadField`); əlavə şəkillər (0–3, 3 sabit yer — `replaceGallery` hamısını əvəz etdiyi üçün planlaşdırılan 0–6 sadələşdirildi, review R4); video linki (YouTube URL, sadə regex yoxlaması); əlaqəli zavod (select, könüllü, mövcudluğu yoxlanılır); tarix (`published_at`, boş = qaralama, saat/tarix picker, Asia/Baku sabit saat qurşağı ilə).
- Slug admin-dən yazılır (və ya başlıqdan avtomatik), unikal olmalıdır; dəyişəndə `redirects`-ə yazılır.
- Silmə: təsdiq modalı (digər admin siyahıları kimi), şəkillər `media` cədvəlindən də təmizlənir (sweep).
- `invalidateTags(["news"])` və (əgər varsa) `news:{id}` yazma/silmədə.

**Testlər:** validasiya (boş başlıq, yanlış video URL, 6-dan çox şəkil), admin CRUD e2e (yarat → siyahıda görünür → redaktə → sil), qaralama (`published_at` boş) ictimai səhifədə görünmür.

### Tapşırıq 2: Verilənlər bazası + admin — Bannerlər

**Fayllar:**
- `drizzle/00NN_banners.sql` (`banners` cədvəli, spec-dəki sütunlarla);
- `src/db/schema.ts`;
- `src/features/banners/{queries,admin,admin-db}.ts` — `getActiveBanner(slot, lang)`, `use cache` + `cacheTag("banners")`;
- `src/app/admin/(panel)/banners/{page.tsx,banner-form.tsx,actions.ts,[id]/page.tsx,new/page.tsx}`;
- testlər: `tests/unit/banner-activity.test.ts` (tarix aralığı məntiqi), `tests/e2e/admin-banners.spec.ts`.

**Davranış:**
- Forma: slot (select: `footer`/`home-1`/`home-2`/`home-3`/`factory-sidebar`/`news-sidebar`), şəkil `{az,en,ru}`, link (`url`, könüllü — boşdursa banner klikə cavab vermir), `active_from`/`active_to` (hər ikisi könüllü), `sort`.
- `getActiveBanner(slot, lang)`: aktiv bannerlərdən `sort ASC, id ASC` ilə birincini qaytarır; yoxdursa `null`.
- Admin siyahısı slot-a görə qruplaşdırılmış (6 slot, hərəsinin öz bannerləri).

**Testlər:** aktivlik məntiqi (keçmiş/gələcək/limitsiz tarix kombinasiyaları), `sort` sırası, admin CRUD e2e.

### Tapşırıq 3: Banner yerləri (bütün sayt) + ana səhifənin Xəbərlər bölməsi

**Figma:**
- Ana səhifə bölmə sırası: `38:1045` (desktop), `669:18832` (mobil) — Xəbərlər `52:3617`/`670:18848`, banner yerləri `119:2340`/`675:19461`, `29:1270`/`675:19723`, `38:1039`/`675:19953`, ortaq footer bannerı `52:3556`/`682:19160`.
- Zavod səhifəsinin sidebar bannerı: `331:10269` (397×533, yalnız `312:11599` daxilində, mobil yoxdur).
- Ortaq footer banner nümunəsi (identik bütün səhifələrdə): `143:2119`, `153:4095`, `153:4200`, `153:4398`, `157:2168`, `273:6671`, `312:11665`, `382:11213`, `178:2694`, `182:5547`, `165:2536`, `174:2450` və s. — hamısı 1320×240, r10, pad 0/60.

**Fayllar:**
- `src/components/layout/banner-slot.tsx` (`BannerSlot`, `variant="wide"|"vertical"`);
- `src/app/[lang]/layout.tsx` (`<BannerSlot slot="footer">` Footer-dən əvvəl);
- `src/app/[lang]/page.tsx` (Xəbərlər bölməsi + `home-1/2/3`);
- `src/components/home/news-section.tsx` (`FeaturedNewsCard` + `NewsCard` qridi, "Hamısına bax" → `/xeberler`);
- `src/components/factory/factory-shell.tsx` (`factory-sidebar` bannerını sağ sütuna əlavə et, `factory-shell.tsx:17`-dəki köhnəlmiş şərhi sil);
- lüğətlər (`home.news`, "Hamısına bax" onsuz da var).

**Davranış:**
- `BannerSlot` server komponentdir (`getActiveBanner` çağırır), dildə uyğun şəkli göstərir, `url` varsa `<a>`, yoxdursa sadə `<div>`; banner yoxdursa heç nə render etmir (layout sınmır, `gap`/gözlənilən boşluq necə davranacağı `flex`/`space-y` qaydası ilə avtomatik həll olunur — tapşırıqda yoxlanılır).
- Ana səhifə Xəbərlər bölməsi: `FactorySection`-un eyni başlıq+"Hamısına bax" naxışı; 1 featured + 4 kart (desktop: sətir1 = featured(870×457, üzərində başlıq kartı+paylaş)+1 kart, sətir2 = 3 kart; mobil: 1 featured (üzərində paylaş) + 3 kart, hamısı bir sütun).
- Yalnız dərc olunmuş (`published_at` keçmiş) xəbərlər, ən sonuncular əvvəl.

**E2e:** footer bannerı bütün səhifə tiplərində (ana, kataloq, zavod, xəbər, axtarış, statik) görünür (aktiv banner olduqda) və olmadıqda sınmır; ana səhifənin 3 əlavə yeri düzgün sırada; zavod səhifəsinin sidebar bannerı yalnız desktop-da; ana səhifə Xəbərlər bölməsi kartları `/xeberler/{slug}`-a aparır.

### Tapşırıq 4: Xəbərlər ictimai səhifələri — siyahı və daxili

**Figma:**
- desktop: siyahı `165:2426`, daxili `174:2283`;
- mobil: siyahı `704:19938`, daxili `704:20240`.

**Fayllar:**
- `src/app/[lang]/xeberler/page.tsx`, `src/app/[lang]/xeberler/[slug]/page.tsx`;
- `src/features/news/view.ts` (`getNewsList(cursor, limit)`, `getNewsBySlug(slug)`, `getRelatedNews(id, limit=3)`);
- `src/components/news/{news-card.tsx,featured-news-card.tsx,share-buttons.tsx,news-gallery.tsx,video-embed.tsx}`;
- `src/app/sitemap.xml/news.xml/route.ts` (spec §7.5);
- `src/lib/structured-data.ts` (`newsArticleJsonLd`);
- lüğətlər, `src/i18n/routes.ts` (slug→URL onsuz da var, `staticRoutes.news`);
- testlər: `tests/e2e/news-list.spec.ts`, `tests/e2e/news-detail.spec.ts`, `tests/unit/news-cursor.test.ts`.

**Davranış:**
- Siyahı: breadcrumb, başlıq, 1 featured + kartlar qridi (3 sütun desktop, 1 sütun mobil), "Daha çox göstər" (keyset cursor, spec §6.2), `footer` bannerı, boş hal (heç bir xəbər yoxdursa sadə mətn).
- Daxili: breadcrumb (Ana səhifə › Xəbərlər › başlıq), örtük (840×505), tarix+başlıq (32/37.76), mətn (paraqraflara bölünür, `proseBlocks` naxışı — 08-davam-et.md-dəki minor ilə eyniləşdirilir), qalereya (varsa), video (varsa, `<iframe>` lazy), Paylaş, sağ sütun: 3 oxşar xəbər + `news-sidebar` bannerı (yalnız desktop).
- SEO: `NewsArticle` JSON-LD, indekslənir (spec §7.3), OG cover şəkli (spec §7.6), canonical.
- Keyset cursor: `(published_at, id) < (cursor_published_at, cursor_id)` sıra ilə, OFFSET yoxdur (spec §6.2, vakansiyalarla eyni naxış — mövcud deyil, bu addımda ilk nümunə, sonrakı addımlarda vakansiyalar da bunu təkrarlayacaq).

**E2e:** siyahı → "Daha çox" → yeni kartlar; daxili səhifə açılır, oxşar xəbərlər işləyir, paylaş düymələri düzgün URL qurur; qaralama/planlaşdırılan xəbər 404 (`notFound()`) qaytarır; slug dəyişəndə köhnə URL 301; sitemap `news.xml` dərc olunan xəbərləri göstərir.

### Tapşırıq 5: Axtarışın "Xəbərlər" tabının doldurulması

**Figma:**
- desktop: `182:5513` (nəticə), mobil: `715:21635`.

**Fayllar:**
- `src/features/search/queries.ts` (`searchNews(q, limit)`, `countNews(q)` əlavəsi);
- `src/features/search/search-sql.ts` (news üçün `az_norm`/trigram sorğusu, 3-cü addımın funksiyalarını təkrar istifadə edir);
- `src/app/[lang]/search/page.tsx` (Xəbərlər tabı artıq boş deyil);
- `src/components/search/search-results.tsx` (tab="news" olanda `NewsCard` qridi, featured kart yoxdur — sadə 3-sütun qrid, Figma `182:5522`-yə uyğun);
- testlər: `tests/e2e/search-news-tab.spec.ts` (mövcud `search-query.spec.ts` naxışı ilə).

**Davranış:**
- `tab=news` (lokallaşdırılmış seqment, `staticRoutes.news`) seçiləndə eyni axtarış sözü ilə xəbərlər (title/excerpt) üzrə tapılır.
- Tab sayı `countNews(q)` ilə hesablanır, default-tab seçimində iştirak edir (nəticəsi olan ilk tab).
- Qaralama/planlaşdırılan xəbərlər axtarışda görünmür (`published_at` şərti).

**E2e:** fixture xəbəri başlığı/mətni üzrə tapılır (3 dildə); Xəbərlər tabı sayı düzgündür; boş sorğuda digər tablar kimi davranır; gizli/qaralama xəbər tapılmır.

### Tapşırıq 6: Figma yoxlaması, fixture, tam yoxlama

- **Fixture (`db:seed-figma`):** 5–6 nümunə xəbər (1–2-si qalereya+video ilə), hər slota 1 banner (6 ədəd) əlavə olunur; ana səhifənin Xəbərlər bölməsi və `/xeberler` ilk kartları Figma-dakı kimi (sıra, şəkil).
- **Hədəflər (`tests/visual/targets.json`):**
  - desktop: `home-news` (`52:3617`), `news-list` (`165:2426`), `news-detail` (`174:2283`, başlıq/örtük sahəsi — mətn uzunluğu dəyişkən olduğu üçün alt hissə `crop`-la kəsilir, səbəbi yazılır), `search-news` (`182:5513`);
  - mobil: `home-news` (`670:18848`), `news-list` (`704:19938`), `news-detail` (`704:20240`), `search-news` (`715:21635`);
  - banner yerləri həndəsə testinə `footer`, `home-1/2/3`, `factory-sidebar` ölçüləri ilə əlavə olunur.
  - 1–4-cü addımların hədəfləri yaşıl qalmalıdır.
- **Sürət:** `perf:js` (ana səhifə + yeni bölmə, hələ ≤150 000 B), `perf:catalog`/`perf:factory`/`perf:search` təkrar (regressiya yoxlaması), yeni `perf:news` (əgər lazım olsa — xəbər sayı 5000-ə qədər yük seedində, siyahı sorğusu ≤50 ms).
- **Tam yoxlama:** typecheck, lint, unit, tam e2e, `visual:check` (1–5-ci addımlar).
- **Final whole-branch review (opus):** `91e6698..HEAD`. Nəticə: 0 Critical, 1 Important, 3 Minor. Hamısı düzəldildi:
  - **Important — xəbər yaradılanda köhnə yönləndirmə azad olunmur:** `saveNews`-in "yarat" qolu (`src/app/admin/(panel)/news/actions.ts`) köhnə slug-ı azad edən zavod/lüğət naxışını (`releaseFactorySlug`/`releaseLandingSlug`) təkrarlamırdı — başqa xəbər öz slug-ını dəyişəndə (`redirects`-ə yazılanda), həmin köhnə slug-la YENİ xəbər yaradılsa, proxy həmişə onu köhnə yönləndirməyə görə YANLIŞ xəbərə göndərirdi (yeni xəbər heç vaxt öz slug-ında açılmırdı). Düzəldildi: `src/features/news/slug-redirect.ts`-ə `releaseNewsSlug` əlavə olundu (`factory/slug-redirect.ts`-dəki `releasePaths` indi export olunur), "yarat" tranzaksiyasında çağırılır, `REDIRECTS_TAG` uyğun invalidasiya olunur. Yeni e2e test: "a new article takes back a slug an old one was renamed away from".
  - **Minor — slug böyük hərflə saxlanıla bilirdi:** `resolvedSlug` validasiyadan ƏVVƏLki (`values`) dəyəri oxuyurdu, `slugField`-in `.toLowerCase()` transform-u tətbiq olunmamış qalırdı. İndi doğrulanmış (`data.slug`) dəyər istifadə olunur.
  - **Minor — qalereyada sahiblik yoxlanmırdı:** gizli `galleryExisting.N` sahəsi başqa məqalənin (və ya zavod şəklinin) media id-ni qəbul edə bilərdi. İndi yalnız cari məqalənin öz `galleryIds`-ində olan id saxlanılır.
  - **Minor — banner linkində `rel` yox idi:** ödənişli reklam linki heç bir `rel` olmadan tam "izlənilən" linkdi (SEO riski). `rel="sponsored noopener"` + `target="_blank"` əlavə olundu.

---

## Final dalğasına yığılacaq minor-lar (indiyədək məlum)

- ~~Paylaş ikonlarının həqiqi platformaları (Tapşırıq 0-da aydınlaşdırılmalı).~~ Həll edildi, bax R5.
- ~~Məhsul təsviri ilə xəbər mətninin `proseBlocks` formatlanması eyniləşdirilməlidir.~~ Həll edildi, bax R7.
- ~~`perf:news` lazım olub-olmaması Tapşırıq 6-da qərarlaşdırılır.~~ Əlavə edildi, bax R6.
- `visual:check`: desktop/footer (1px yuvarlaqlaşma) və mobile/footer (2.67% subpiksel) — Addım 5-ə aid deyil (banner slotu boşdursa heç nə render olunmur), amma reqressiya zamanı rast gəlindi, eyni "crop"/"maxDiff" naxışı ilə düzəldildi (bax `tests/visual/targets.json`).
- `visual:check`: desktop/product və mobile/product FAIL verir — **Addım 5-ə aid deyil, Addım 8-in hələ qurulmamış "Müraciət et" CTA bloku** (bax `08-davam-et.md` §8). `products.tsx`/`rating-*` faylları bu branch-də toxunulmayıb; FAIL Addım 8-ə qədər davam edəcək, istifadəçiyə bildirilir.

## Addım 5 bitdi sayılır, əgər:

- [ ] Admin-dən xəbər yaradılır (örtük, mətn, əlavə şəkillər, video, əlaqəli zavod, planlaşdırılmış/qaralama tarix) və banner (6 slotun hər biri üçün, tarix aralığı, link).
- [ ] Ana səhifədə "Xəbərlər" bölməsi və 3 banner yeri görünür; zavod/xəbər-daxili səhifələrin sidebar bannerı (desktop) və bütün səhifələrin ortaq footer bannerı işləyir; banner yoxdursa layout sınmır.
- [ ] `/xeberler` (keyset "Daha çox") və `/xeberler/{slug}` (qalereya, video, oxşar xəbərlər, paylaş) 3 dildə açılır; qaralama xəbər 404-dür; slug dəyişəndə 301.
- [ ] Axtarışın Xəbərlər tabı dolu nəticə göstərir, say düzgündür, qaralama xəbər tapılmır.
- [ ] `sitemap.xml` → `news.xml` dərc olunan xəbərləri göstərir, `NewsArticle` JSON-LD var.
- [ ] `perf:js` ≤150 000 B; `perf:catalog`/`perf:factory`/`perf:search` əvvəlki nəticələrdən pisləşməyib.
- [ ] typecheck, lint, unit, tam e2e və `visual:check` (1–5-ci addımlar) yaşıldır.
