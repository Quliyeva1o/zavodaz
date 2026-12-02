# Zavod.az — davam etmək üçün təhvil sənədi (2026-11-30)

> **Claude üçün:** yeni sessiyada bu faylı tam oxu. Bu sənəd əvvəlki kompüterdəki yaddaşın (memory) və iş jurnalının (ledger) yerini tutur. Sonra "Növbəti addım" bölməsindən davam et. İstifadəçiyə bütün cavablar **Azərbaycan dilində** yazılır.

---

## 1. Ev kompüterində ilk dəfə quraşdırma

1. **Kod:**
   ```powershell
   git clone https://github.com/Quliyeva1o/zavodaz.git zavod.az
   ```
   ```powershell
   cd zavod.az; git checkout addim-4-ana-axtaris
   ```
   Repo artıq varsa: `git fetch` və `git checkout addim-4-ana-axtaris`, sonra `git pull`.
2. **Git-də olmayan fayllar.** İş kompüterindəki `Desktop\zavod-az-ev-ucun.zip` faylını USB və ya şəxsi bulud ilə gətir və layihə qovluğunda aç. İçindəkilər:
   - `.env.local`: gizli açarlar (DB, admin, Figma token, SMTP, IP salt). **Heç vaxt commit etmə, heç kimə göndərmə.**
   - `design/manual-export/`: Figma şəkilləri (fixture, hero);
   - `design/.cache/`: Figma faylının lokal nüsxəsi (`file.json`, ~81 MB), referens kadrlar və ikonlar;
   - `.superpowers/sdd/07-addim-4-ana-axtaris-plan/`: 4-cü addımın iş jurnalı.
   - Zip olmasa: ledger-in nüsxəsi git-də `docs/sdd/07-addim-4-ana-axtaris-plan/`-dadır, `.superpowers/sdd/`-yə köçür. `.env.local`-ı isə `.env.example`-dan yenidən yarat; dəyərləri istifadəçidən soruş.
3. **Proqramlar:**
   - Node.js (iş kompüterində v22+);
   - Docker Desktop;
   - Git;
   - Google Chrome (Playwright sistem Chrome-unu istifadə edir).
4. **Asılılıqlar:** `npm ci`.
5. **Baza və poçt:**
   - Docker Desktop-u aç;
   - sonra `docker compose -f docker-compose.dev.yml up -d`. Postgres 13 `localhost:5442`-də, Mailpit `localhost:1027` / UI `http://localhost:8027`-də qalxır.
6. **Dev bazası** (`zavod`):
   ```powershell
   npm run db:migrate
   ```
   ```powershell
   npm run db:seed-admin
   ```
   ```powershell
   npm run db:seed-content
   ```
   ```powershell
   npm run db:seed-figma
   ```
7. **Yük testi bazası** (`zavod_load`, perf skriptləri üçün): `npm run db:seed-load -- --count 20000`. Baza özü yaranır və miqrasiya olunur.
8. **Yoxlama:**
   - `npm run typecheck && npm run lint && npm run test:unit`;
   - `npm run build`;
   - `npx playwright test` (serveri özü 3100-də qaldırır);
   - `npm run visual:check` üçün əvvəlcə 3100-də prod server lazımdır.
9. **Claude Code:** layihə qovluğunda yeni sessiya aç və bunu yaz:
   > `docs/08-davam-et.md`-ni oxu və 4-cü addımdan davam et.

---

## 2. Layihə və istifadəçinin ümumi tapşırığı

- **Zavod.az** Azərbaycanın sənaye platformasıdır:
  - 6 tipli kataloq: zavod, fabrik, sex, emalatxana, kombinat, aqropark;
  - zavod səhifələri, məhsullar, vakansiyalar və CV müraciətləri;
  - zavod hesabları və kabinet;
  - ödənişli tariflər, xəbərlər, axtarış.
- **İstifadəçinin ilkin tapşırığı:**
  - Next.js ilə front və back birlikdə qurulsun;
  - Figma dizaynı analiz edilsin və UI Figma ilə eyni olsun;
  - böyük həcmdə məlumatla güclü performans və SEO;
  - deploy marketinq.az və podcast.az ilə **eyni hosting.com cPanel hesabına** olsun;
  - aydın olmayan yerdə sual verilsin.
- **Figma:** fayl açarı `iLz9wZPvZmcyxEWRKjMY4m`, token `.env.local`-dadır. Dizayn hələ dəyişir, ona görə hər səhifədən əvvəl Figma yenidən oxunur.
- **Sənədlər:**
  - [01-figma-analiz.md](01-figma-analiz.md): Figma inventarı;
  - [02-spec.md](02-spec.md): texniki spec, əsas mənbə;
  - addım planları `03`–`07`.
- **Stack:**
  - Next.js 16.4.6 (App Router, Cache Components: `use cache`, `cacheTag`, `cacheLife`);
  - React 19, TypeScript, Tailwind v4 (token-lər Figma-dan `src/styles/tokens.css`-ə);
  - PostgreSQL 13 + Drizzle, zod 4, sharp, nodemailer;
  - testlər: Playwright (e2e + vizual) və `node:test` (unit).
- **GitHub:** `Quliyeva1o/zavodaz`. `gh` quraşdırılmayıb, PR-ı istifadəçi linklə açır: `github.com/Quliyeva1o/zavodaz/pull/new/<branch>`.

## 3. İstifadəçinin qaydaları (mütləq)

1. **Dil.** Hər cavab, plan, sual, sənəd və commit mesajı Azərbaycan dilindədir. İstifadəçi İngiliscə mətni başa düşmür.
2. **Əsas prioritet funksionallıq və performansdır, UI da normal olmalıdır** (istifadəçi, 2026-11-23).
   - UI Figma dəyərlərindən qurulur (`npm run figma:inspect -- <node-id>`), gözlə ölçülmür. İkon və şəkillər Figma-dan export olunur, əl ilə çəkilmir.
   - Hər addımın sonunda bir dəfə `visual:check`: hər Figma mətni üçün həndəsə ±1px, piksel fərqi ≤ 2.5%. İstisna yalnız səbəbi yazılmış `maxDiff` (≤7%), `ignore`, `crop` və ya `alias` ilə olur.
   - Figma-nın öz uyğunsuzluğunda ən sadə ağlabatan həll seçilir və qeyd olunur. Referensi dəyişmək, ya da yoxlamadan keçsin deyə elementi gizlətmək olmaz.
3. **Yüngül proses** (3-cü addımdan bəri, "ciddi səhv buraxmamaq şərti ilə"):
   - addımda 5–6 böyük tapşırıq;
   - hər tapşırığa bir review;
   - Critical/Important bir dövrədə düzəlir, controller testlə yoxlayır;
   - minor-lar addımın sonundakı final düzəliş dalğasına yığılır;
   - addımın sonunda bütöv branch üçün final review (opus) və bir düzəliş dalğası;
   - modellər: implementer və review üçün sonnet, final review üçün opus.
4. **Deploy yalnız sonda** ("sonda edərik"). Bütün səhifələr bitənə qədər deploy, DNS və hosting haqqında soruşma.
5. **Push və PR yalnız istifadəçi istəyəndə.** Addım bitəndə soruş və PR linkini ver. İstifadəçi PR-ı özü merge edir.
6. **Gizli məlumat:**
   - `.env.local` və açarlar heç vaxt çap olunmur və commit edilmir;
   - istifadəçinin e-poçtu xarici xidmətlərə göndərilmir.
7. **Figma girişi istifadəçinindir.** Daxili brauzerdə Figma-ya giriş edilib, istifadəçinin hüququ yalnız baxmaqdır (view-only). Hesabdan çıxma, ayarları dəyişmə.
8. **Yükləmə.** Hər yükləmədən əvvəl istifadəçidən icazə al və faylların sayını de. Çoxlu zip çıxanda istifadəçi narahat olmuşdu.
9. **Proseslər.** Yalnız öz başlatdığın serverləri dayandır. Eyni anda yalnız bir Playwright işə sal, paralel işlər yanlış xəta verir.

## 4. Təkrarlanan maneələr və həlləri

- **Docker Desktop** kompüter yenidən başlayanda dayanır. Baza yoxdursa, istifadəçidən Docker Desktop-u açmasını xahiş et, sonra `docker compose -f docker-compose.dev.yml up -d`. Avtomatik başlatmanı açmaq tövsiyə olunur.
- **Figma API** "low" səviyyəlidir və tez-tez 429 qaytarır (bəzən ~100 saatlıq).
  - `figma:inspect` avtomatik lokal nüsxəyə (`design/.cache/file.json`, 2026-11-13) keçir.
  - Şəkil fill-ləri `/v1/files/<key>/images` ilə çox vaxt yenə alınır.
  - **SVG və PNG export-u Figma UI-dan, daxili brauzerdən:**
    1. `https://www.figma.com/design/iLz9wZPvZmcyxEWRKjMY4m/Zavod.az?node-id=<id>` aç (~60 saniyə yüklənir);
    2. sağ paneldə **Properties** tabına keç;
    3. Export "+" bas, format seç, **real klik** ilə Export et (JS klik yükləmir);
    4. sonra "−" ilə ayarı sil. View-only hesabda ayar yalnız lokaldır, fayl dəyişmir.
    - Fayl Downloads-a `.svg`, `.png`, `.tmp` və ya (adında "/" olanda) tək faylı olan zip kimi düşür.
    - Brauzer paneli gizlidirsə ekran şəkli alınmır. İstifadəçidən Ctrl+Shift+B ilə paneli açmasını xahiş et.
- **Limitlər.** Claude-un 5 saatlıq limiti agentləri yarıda kəsir. Limit sıfırlananda agentə SendMessage ilə "davam et" yaz; agentin iş qovluğu itmir.

## 5. Addımlar (spec §12) və vəziyyət

| # | Addım | Vəziyyət |
|---|---|---|
| 0 | Təməl: layihə, token-lər, UI kit, Header/Footer/Mobil menyu, i18n, DB, admin girişi | ✅ main-də |
| 1 | Statik səhifələr (Qaydalar, Məxfilik, Yardım, Tariflər) + Əlaqə forması + admin | ✅ main-də |
| 2 | Zavod modeli, lüğətlər, admin-dən zavod, yük seed-i, Kataloq + filtrlər + tip səhifələri + SEO landing | ✅ main-də |
| 3 | Zavod səhifəsi (5 tab) + məhsul səhifəsi + reytinq | ✅ main-də (PR #4, main = 1d905b9) |
| **4** | **Ana səhifə + Axtarış (canlı təklif)** | **🔄 gedir, branch `addim-4-ana-axtaris`** |
| 5 | Xəbərlər (admin + səhifələr) + bannerlər (ana səhifənin xəbər bölməsi və banner yerləri də) | gözləyir |
| 6 | Qeydiyyat müraciəti → admin təsdiqi → ilk giriş → şifrə bərpası | gözləyir |
| 7 | Profilin qurulması + kabinet (media, sertifikat, fayl, tənzimləmələr, fərdi URL, bülleten) | gözləyir |
| 8 | Kabinet: məhsullar + vakansiyalar; açıq vakansiya səhifələri + CV müraciəti; **dizayner əlavələri** (bax §8) | gözləyir |
| 9 | Tariflər, limitlər, ödəniş modulu (v1 əl ilə), statistika, cron email-lər | gözləyir |
| 10 | SEO yekun, Lighthouse, yük testi, **deploy** (cPanel, marketinq.az ilə eyni hesab) | gözləyir |

Hər addımdan əvvəl:
- Figma yenidən oxunur;
- açıq suallar soruşulur;
- `docs/NN-addim-N-...-plan.md` planı yazılır və istifadəçi təsdiq edir.

Plan yüngül formatdadır, nümunə üçün [07](07-addim-4-ana-axtaris-plan.md)-yə bax.

## 6. 4-cü addımın vəziyyəti (ətraflı)

**Plan:** [07-addim-4-ana-axtaris-plan.md](07-addim-4-ana-axtaris-plan.md).

**Ledger:** `.superpowers/sdd/07-addim-4-ana-axtaris-plan/progress.md`; git-dəki nüsxəsi `docs/sdd/07-addim-4-ana-axtaris-plan/`-dadır.
- Tapşırıq brifini yaratmaq üçün: `bash .superpowers/sdd/07-addim-4-ana-axtaris-plan/brief.sh <N>`.
- Bu skript `superpowers:subagent-driven-development` skill-i ilə işləyir; skill-in öz `scripts/review-package` skripti də istifadə olunur.

| Tapşırıq | Vəziyyət | Commit |
|---|---|---|
| 0: Figma export-ları (8 SVG, hero şəkli, 14 referens PNG) | ✅ | 3a664ce. Referenslər `design/.cache/figma-frames/<node>.png`-dədir (zipdə) |
| 1: Axtarış mühərriki (az_norm, tsvector, trigram, keşlənmiş sorğular, perf:search) | ✅ review təmiz | 82d3f95 |
| 2: Axtarış səhifəsi + `/api/search/suggest` | ✅ review təmiz, tam e2e 258/258 | cf483af |
| 3: Ana səhifə | ✅ ev kompüterində tam yoxlanıldı, review təmiz (bax `task-3-report.md`) | 79fa378 |
| 4: Figma yoxlaması, fixture, tam yoxlama | gözləyir | — |
| Final review (opus) + düzəliş dalğası | gözləyir | — |

### Tapşırıq 3-ün vəziyyəti

**Hazırdır:**
- `src/app/[lang]/page.tsx`, `src/features/home/*` (`getHomeSections`), `src/components/home/*`;
- `ContactSection` (əlaqə səhifəsi `h1`, ana səhifə `h2`);
- `FactoryCard variant="carousel"`;
- `websiteJsonLd`, `siteOrganizationJsonLd`;
- `scripts/figma/hero-image.mts` və `public/home/hero-{640,960,1520}.webp` (saturation 0.6);
- yeni text token-lər `hero-search`, `mob-type-card` (generatorun `EXTRA_TEXT`-i ilə);
- `Button` variant `soft`, `magnifying-glass` ikonu, lüğətlərdə `home` bloku;
- `catalog-sql.ts` artıq `cardColumns`, `DEFAULT_ORDER`, `PUBLISHED` export edir;
- `tests/e2e/home.spec.ts`, `tests/unit/home-sections.test.ts`.

**Son yoxlama:**
- typecheck və lint təmiz, unit 251/251;
- əvvəlki build-də `home.spec.ts` 16/16 keçib.

**Son düzəliş yoxlanmayıb:** desktop qridi 1440-da 3 sütun göstərirdi, çünki `lg:grid-cols-3` 4-sütunluq sinfi üstələyirdi. `min-[85rem]:grid-cols-4` ilə düzəldildi. Eyni düzəliş Tapşırıq 2-nin `src/components/search/search-results.tsx` faylına da edildi.

**Qalan iş** (Docker açılandan sonra):
1. `npm run build`. 1440-da ana səhifə və axtarışda 4 sütun olduğunu yoxla.
2. `npx playwright test tests/e2e/home.spec.ts`, sonra **bir** tam `npx playwright test`.
3. `npm run perf:js`: ≤ 150 000 B olmalıdır. Ana səhifə ən ağır səhifədir; aşsa əlaqə formasının hidrasiyası görünəndə başlasın (`use-lazy`).
4. `npm run visual:check`: 1–3-cü addımların hədəfləri yaşıl qalmalıdır, əlaqə səhifəsi xüsusilə.
5. Hesabatı `.superpowers/sdd/07-addim-4-ana-axtaris-plan/task-3-report.md`-yə yaz. Sonra Tapşırıq 3 üçün review agenti göndər (sonnet). Review WIP commit-dən əvvəlki `cf483af..HEAD` aralığına baxır.

### Tapşırıq 4: plandakı kimi

- **Fixture:** `db:seed-figma`-da ana səhifənin hər bölməsinin ilk 12 kartı Figma ilə eyni olsun.
- **Referenslər:** `design/.cache/figma-frames/`-dən `design/reference/<desktop|mobile>/<ad>.png`-yə köçürülür. Kölgə daşanda `refOffset`, uzun kadrda `crop` istifadə olunur.
- **Hədəflər:** `tests/visual/targets.json`-a 14 hədəf.
  - Desktop: `home-hero` 38:1043, `home-recommended` 449:13537, `home-zavodlar` 29:720, `home-tariffs` 38:1216, `home-contact` 560:15614, `search-results` 178:2587, `search-empty` 182:7988.
  - Mobil: 669:18835, 682:19619, 682:19721, 680:19955, 682:18924, 714:21241, 715:22113.
- **Axtarış hədəfi:** `?q=Lorem&tab=zavodlar` ilə çəkilir. Başlıqdakı söz fərqi alias kimi qeyd olunur.
- **Sürət:** `perf:search`, `perf:catalog`, `perf:factory`, `perf:js`.
- **Tam yoxlama:** typecheck, lint, unit, tam e2e, `visual:check` (1–4-cü addımlar).

### Addımın sonu

1. **Final whole-branch review (opus)** `1d905b9..HEAD` aralığına baxır. Ledger-dəki minor-ları da görür.
2. **Bir düzəliş dalğası.** Bu minor-lar da daxildir:
   - **Tapşırıq 1:**
     - tsquery testi 6 söz limiti ilə maskalanır;
     - "trigram vuruşu həmişə aşağıdadır" şərhi və sənəd yanlışdır;
     - uzunluq yoxlaması boşluqları sayır;
     - test boşluqları: 96 qapısı, məhsul + tip, typo sayları;
     - `limit` clamp;
     - deploy qeydi: 0008 miqrasiyası cədvəli yenidən yazır;
     - `hasTrigram` schema yoxlaması.
   - **Tapşırıq 2:**
     - `az.ts`-dəki artıq boşluq;
     - mobil "Daha çox" 288 eni, Figma-da 244;
     - hostile-query e2e yoxlaması zəifdir.
   - **3-cü addımdan qalanlar:**
     - mobil breadcrumb-da görünməyən fokus;
     - məhsul təsviri `proseBlocks` ilə formatlanmalıdır;
     - `capture.mjs` `routeVideoStill`-ə timeout;
     - DB asılanda gözləyən yükləmələrin limiti;
     - `preview` parametri səhifələmədə itir.
3. **Bitəndə:**
   - `superpowers:finishing-a-development-branch`;
   - istifadəçidən push üçün icazə al və PR linkini ver;
   - ledger-dəki bütün `Ruling:` sətirlərini istifadəçiyə siyahı kimi göstər;
   - iş qovluğunu sil.

### 4-cü addımda verilmiş qərarlar (Rulings)

- **R1:** Figma export-ları Tapşırıq 1 gedərkən controller tərəfindən edildi.
- **R2:** Tapşırıq 1-in performans üçün etdiyi fərqlər qəbul edildi; 50 ms qapısını saxlayırlar:
  - `ts_rank_cd` əvəzinə `ts_rank`;
  - trigram yalnız ≥4 hərfdə və dəqiq uyğunluq 96-dan az olanda işləyir;
  - məhsul uyğunluğu ≥3 hərfdə;
  - təkliflər iki mərhələlidir.
- **Planın öz qərarları:**
  - xəbərlər və bannerlər 5-ci addımdadır; "Xəbərlər" tabı indi boş haldır;
  - tablarda say göstərilmir (Figma-da yoxdur);
  - "Daha çox" `?n=24…96` ilə LIMIT edir; spec §6.2-dəki keyset qaydasının istisnasıdır;
  - canlı təkliflər panelinin Figma dizaynı yoxdur, token-lərlə qurulur.

## 7. Açıq suallar (istifadəçiyə)

1. **1-ci addımdan:** canlı Figma-da "Əlaqə" desktop kadrında bütün məzmun 159 px aşağı düşüb. Görünür, dizayner yuxarıya ~127 px-lik yeni element əlavə edib. Sayt köhnə, təsdiqlənmiş versiyaya uyğundur. Ana səhifənin əlaqə bölməsi də eyni komponentdir. Tapşırıq 4-də yenidən soruş.
2. **Mobil məhsul kartı:** ad bir neçə simvoldan sonra kəsilir. Figma belədir, amma oxumaq çətindir; dizayn qərarı lazımdır.
3. **8-ci addım üçün dizaynerə suallar** (spec §13-də də var):
   - Məhsul müraciətində pulsuz tarifdə deaktiv düymə və tariflərə keçid hər ziyarətçiyə görünür, yoxsa yalnız zavod sahibinə?
   - Müraciət gələndə zavoda email getsin? Bu imkan hansı tarifdədir?
   - Müraciətlər cədvəlində silmə, yükləmə və səhifələmə vakansiya müraciətlərindəki kimi olsunmu?
4. **Figma şərhləri:** faylda dizaynerin şərhləri var, məsələn "müraciət et", "müraciətlər", "burdan parol dəyişdirilməsi prosesi olsun", "qeydiyyat üçün müraciət etini bir az yuxarı qaldıraq". 6–8-ci addımlardan əvvəl Figma-nın "Comments" tabını oxu.

## 8. Dizayner əlavələri (2026-11-26, 8-ci addım)

1. **Məhsul səhifəsinin ikinci versiyası.**
   - Ödənişli tarifdə "Müraciət et" düyməsi aktivdir və müraciət formasına aparır, müraciət kabinetə düşür.
   - Pulsuz tarifdə düymə deaktivdir, altında tariflərə keçid var.
2. **Kabinetdə "Məhsullar" iki bölmədir:** "Məhsullar" və "Müraciətlər". Müraciətlər cədvəlində məhsul kodu (məhsul səhifəsinə link) və müraciət edənin əlaqə məlumatları var.
3. **Vakansiya müraciətləri:** cədvəlin üstündə vakansiya dropdown-u var. Default olaraq hamısı görünür, hər vakansiyanın yanında müraciət sayı yazılır.

Mobil versiyalar da var. Bu kadrlar lokal Figma nüsxəsində yoxdur, 8-ci addımdan əvvəl yenidən oxu. Spec-də yeri: §4 `product_inquiries`, §9.3, §12, §13.

## 9. Faydalı əmrlər və faktlar

- **Figma:** `npm run figma:inspect -- <node-id> [depth]` (API → lokal nüsxə), `npm run figma:tokens`, `npm run figma:icons`.
- **Seed-lər:**
  - `npm run db:seed-figma`: vizual yoxlama üçün Figma fixture-ları;
  - `npm run db:seed-load -- --count 20000`: yük bazası.
- **Sürət:**
  - `npm run perf:catalog`, `npm run perf:factory`, `npm run perf:search` (yük bazasında, qapı ≤ 50 ms);
  - `npm run perf:js` (ilkin JS ≤ 150 000 B; 3-cü addımın sonunda maksimum 141 387 B idi).
- **Vizual yoxlama:**
  - `npm run visual:check` = capture + geometry + compare;
  - `VISUAL_ONLY=<ad>` ilə yalnız bir hədəf yoxlanır;
  - `FIGMA_OFFLINE=1` ilə lokal nüsxə istifadə olunur.
- **Next 16-dan öyrəndiklərimiz:**
  - səhifə daxilində `notFound()` və `permanentRedirect()` 200 ilə stream olunur, ona görə əsl 301 `src/proxy.ts`-də edilir;
  - `next/link` əvəzinə adi `<a>` istifadə olunur (JS büdcəsinə görə);
  - şübhə olanda `node_modules/next/dist/docs/`-a bax.
- **Kataloqun standart sırası:** `tariff_rank DESC, verified DESC, created_at DESC, id DESC`. "Tövsiyə edilənlər" = paket alanlar (`tariff_rank > 0`).
- **Deploy qeydləri** (10-cu addım üçün, `deploy/cpanel/README.md`):
  - PDF-lər üçün body limiti ≥ 20.1 MB;
  - `CLIENT_IP_FROM` yoxlaması;
  - PDF-lərdə CSP sandbox Chrome viewer-i bloklaya bilər, deploy-dan sonra yoxla;
  - `UPLOAD_DIR` prod-da məcburidir.
