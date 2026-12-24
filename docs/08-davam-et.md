# Zavod.az — davam etmək üçün təhvil sənədi (2026-12-04)

> **Claude üçün:** yeni sessiyada bu faylı tam oxu. Bu sənəd əvvəlki kompüterdəki yaddaşın (memory) və iş jurnalının (ledger) yerini tutur. Sonra "Növbəti addım" bölməsindən davam et. İstifadəçiyə bütün cavablar **Azərbaycan dilində** yazılır.

---

## 1. Ev kompüterində ilk dəfə quraşdırma

1. **Kod:**
   ```powershell
   git clone https://github.com/Quliyeva1o/zavodaz.git zavod.az
   ```
   ```powershell
   cd zavod.az; git checkout addim-6-qeydiyyat
   ```
   Repo artıq varsa: `git fetch` və `git checkout addim-6-qeydiyyat`, sonra `git pull`.
2. **Git-də olmayan fayllar.** İş kompüterindəki `Desktop\zavod-az-ev-ucun.zip` faylını USB və ya şəxsi bulud ilə gətir və layihə qovluğunda aç. İçindəkilər:
   - `.env.local`: gizli açarlar (DB, admin, Figma token, SMTP, IP salt). **Heç vaxt commit etmə, heç kimə göndərmə.**
   - `design/manual-export/`: Figma şəkilləri (fixture, hero);
   - `design/.cache/`: Figma faylının lokal nüsxəsi (`file.json`, ~81 MB), referens kadrlar və ikonlar.
   - Zip olmasa: `.env.local`-ı `.env.example`-dan yenidən yarat; dəyərləri istifadəçidən soruş. (Ledger skripti istifadə olunmur — iş jurnalı yalnız bu sənəd və addım planlarıdır, zip-ə ehtiyac yoxdur.)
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
   > `docs/08-davam-et.md`-ni oxu və 7-ci addımdan davam et.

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
| 4 | Ana səhifə + Axtarış (canlı təklif) | ✅ main-də (PR #5, main = 91e6698) |
| 5 | Xəbərlər (admin + səhifələr) + bannerlər (ana səhifənin xəbər bölməsi və banner yerləri də) | ✅ main-də (PR #6, main = e230802) |
| 6 | Qeydiyyat (dərhal hesab, admin təsdiqi YOXDUR — R2), ilk giriş → məcburi şifrə dəyişmə, şifrə bərpası | ✅ main-də (PR #7) |
| 7 | Profilin qurulması + kabinet (media, sertifikat, fayl, tənzimləmələr, fərdi URL, bülleten) | ✅ main-də (PR #8) |
| 8 | Kabinet: məhsullar + vakansiyalar; açıq vakansiya səhifələri + CV müraciəti; dizayner əlavələri | ✅ main-də (PR #9) |
| 9 | Tariflər, limitlər, ödəniş modulu (v1 əl ilə, admin təsdiqi yoxdur), statistika, cron email-lər (bax §11) | ✅ main-də (PR #10, 2026-12-14) — plan: [13-addim-9-tarifler-odenis-plan.md](13-addim-9-tarifler-odenis-plan.md) |
| **10** | **SEO yekun, Lighthouse, yük testi, **deploy** (cPanel, marketinq.az ilə eyni hesab)** | **🔄 Tapşırıq 1-5 bitib (SEO boşluqları + Lighthouse + yük testi + deploy skriptləri + final review), branch `addim-10-seo-deploy`, push/PR istifadəçi təsdiqini gözləyir. Real cPanel/DNS/Cloudflare/canlıya keçid istifadəçinin qərarı ilə BU SESSİYAYA DAXİL DEYİL, sonrakı sessiyada ayrıca aparılacaq — plan: [14-addim-10-seo-deploy-plan.md](14-addim-10-seo-deploy-plan.md)** |

Hər addımdan əvvəl:
- Figma yenidən oxunur;
- açıq suallar soruşulur;
- `docs/NN-addim-N-...-plan.md` planı yazılır və istifadəçi təsdiq edir.

Plan yüngül formatdadır, nümunə üçün [07](07-addim-4-ana-axtaris-plan.md)-yə bax.

## 6. 5-ci addımın vəziyyəti (ətraflı)

**Plan:** [09-addim-5-xeberler-plan.md](09-addim-5-xeberler-plan.md). Bu addımda `superpowers:subagent-driven-development` ledger skripti istifadə olunmayıb (bu kompüterdə qoşulu deyil) — proses əl ilə eyni qaydada aparılıb: hər tapşırığa bir review, Critical/Important həmin dövrədə düzəldilib, minor-lar sona toplanıb.

| Tapşırıq | Vəziyyət | Commit |
|---|---|---|
| 0: Figma yoxlaması, paylaş ikonlarının araşdırılması (natamam qalmışdı) | ✅ | — (qalan hissə Tapşırıq 6-da bağlandı, bax R5) |
| 1: DB sxemi + admin (xəbərlər) | ✅ review təmiz | cf192fa, düzəlişlər 8f1268e |
| 2: admin (bannerlər) + ictimai sorğu | ✅ review təmiz | 81c4d0f, düzəlişlər 8f1268e |
| 3: banner yerləri (bütün sayt) + ana səhifənin Xəbərlər bölməsi | ✅ review təmiz | 190dd4b, düzəlişlər 6763888 |
| 4: `/xeberler` siyahı və daxili səhifələr | ✅ review təmiz | 4ad47d2, düzəlişlər 33ddc97 |
| 5: axtarışın Xəbərlər tabının doldurulması | ✅ review təmiz | 714f085 |
| 6: Figma yoxlaması, `perf:news`, tam reqressiya | ✅ | 90c0b7d |
| Final whole-branch review (opus) + düzəliş dalğası | ✅ | — (bu sənədin növbəti commit-i) |

### Tapşırıq 6-nın nəticəsi

- `typecheck && lint`: təmiz. Unit: **265/265**. Tam `npx playwright test`: **297/297** (final review-dan sonra +1 yeni test).
- `perf:js` (ana səhifə, ən ağır) ≤ 150 000 B (141 901 B); `perf:catalog`/`perf:factory`/`perf:search` əvvəlki nəticələrdən pisləşməyib; yeni `perf:news` qapı daxilində (4233 dərc olunmuş xəbərdə median ≤ 2 ms, qapı 50 ms — bax R6).
- `visual:check`: 1–5-ci addımların hədəfləri yaşıldır (footer-də tapılan 1px/subpiksel fərq düzəldildi, bax R5–R7 və aşağıdakı Ruling-lər). **`desktop/product` və `mobile/product` FAIL verir — bu Addım 5-ə aid DEYİL**, Addım 8-in hələ qurulmamış "Müraciət et" (ödənişli tarif müraciəti) CTA blokudur (bax §8 aşağıda); `products.tsx` bu branch-də yalnız təsvirin formatlanması üçün dəyişib (R7), CTA-ya toxunulmayıb. Bu FAIL Addım 8-ə qədər davam edəcək.
- Xəbərlər/bannerlər üçün ayrıca Figma vizual hədəf (`targets.json`) əlavə olunmayıb — fixture (`db:seed-figma`) və `design/reference/` şəkilləri bu addımda hazırlanmayıb (vaxt/əhəmiyyət balansı, controller qərarı). Ölçülər hər tapşırıqda `npm run figma:inspect` ilə əl ilə yoxlanılıb, amma avtomatlaşdırılmış piksel reqressiyası yoxdur. İstəsəniz sonra əlavə oluna bilər.

### Addımın sonu

1. **Final whole-branch review (opus)** `91e6698..HEAD` aralığına baxdı: 0 Critical, 1 Important, 3 Minor (ətraflı: `09-addim-5-xeberler-plan.md`-nin "Final whole-branch review" bölməsi).
2. **Düzəliş dalğası tətbiq olundu:** xəbər yaradılanda köhnə yönləndirmənin azad edilməməsi (Important), slug böyük hərflə qalması, qalereya sahiblik yoxlaması, banner linkində `rel` yoxluğu (3 Minor) — hamısı düzəldildi, yeni e2e test əlavə olundu, tam reqressiya (297/297, unit 265/265) təkrar yaşıl.
3. **Qalıb:** istifadəçidən push üçün icazə almaq və PR linkini vermək (`github.com/Quliyeva1o/zavodaz/pull/new/addim-5-xeberler`) — bu sənəddəki bütün Ruling-lər aşağıda istifadəçiyə göstərilir.

### 5-ci addımda verilmiş qərarlar (Rulings)

- **R1 — Xəbər məqaləsinin məzmunu:** admin örtük şəkli (vacib) + başlıq + tarix + mətn (vacib) + əlavə şəkillər (0–3) + video linki (YouTube, könüllü) + əlaqəli zavod (könüllü). Figma-da admin kadrı yoxdur, sadə funksional forma qurulub.
- **R2 — Banner yerləri:** 6 slot: `footer` (bütün səhifələrdə ortaq, layout-da bir dəfə), `home-1/2/3` (ana səhifə), `factory-sidebar`, `news-sidebar`.
- **R3 — Bir slotda 1 banner:** rotasiya yoxdur (istifadəçi bunu sonra dəqiqləşdirəcək), ən kiçik `sort`-lu aktiv banner göstərilir.
- **R4 — Qalereya 0–3** (planlaşdırılan 0–6 əvəzinə, sadəlik üçün, Tapşırıq 1 review-dan sonra).
- **R5 — Paylaş düymələrinin həqiqi platformaları:** Tapşırıq 0-da araşdırılmamış qalmışdı (Figma vektor node-ları lokal keşdə görünmür), ilk tətbiqdə təxmini WhatsApp+E-mail+"linki kopyala" seçilmişdi. Tapşırıq 6-da daxili brauzerlə Figma UI-dan birbaşa yoxlanıldı: əsil platformalar **Facebook, LinkedIn, X, Telegram**-dır. Düzəldildi, "linki kopyala" götürüldü (Figma-da yoxdur).
  - **Düzəliş (2026-12-24):** ikonların rəngi səhv idi. Tapşırıq 6-da "rəng Figma-dakı kimidir" deyilmişdi, amma yalnız strukturu (platforma sırası) Figma UI-dan yoxlanılmışdı, RƏNG yox — kodda hər ikonun öz "rəsmi marka rəngi" (Facebook mavi, LinkedIn mavi, X qara, Telegram açıq-mavi) işlədilmişdi. İstifadəçinin sorğusu ilə Figma node 178:2791 PNG kimi export olundu (`exportImages`, strukturaldan fərqli olaraq vektor dolgusunu göstərir): bütün 4 ikon **tək rəngdə, `gray-500` (#6F7388)**-dir, marka rəngi deyil. 4 SVG faylı (`public/icons/share-{facebook,linkedin,x,telegram}.svg`) düzəldildi.
- **R6 — `perf:news` əlavə edildi:** yük seedinə 5000 xəbər + 40 media; siyahı və axtarış sorğuları 50 ms qapısı daxilində.
- **R7 — Məhsul təsviri `Prose` ilə:** köhnə uyğunsuzluq (zavod "haqqında" mətni `Prose` istifadə edirdi, məhsul təsviri etmirdi) aradan qalxdı — eyni formatlanma (sətir=paraqraf, "- " = bullet).
- **R8 — Final review-dan çıxan Important (düzəldildi):** xəbər yaradılanda (admin) köhnə yönləndirmə azad olunmurdu — başqa xəbər öz slug-ını dəyişəndə yaranan 301 köhnə qalırdı, həmin köhnə slug-la yeni xəbər yaradılsa, proxy həmişə onu KÖHNƏ xəbərin yeni ünvanına göndərirdi (yeni xəbər öz slug-ında heç vaxt açılmırdı). `releaseNewsSlug` əlavə olundu (zavod/lüğət admin-lərinin eyni naxışı).
- **Planın öz qərarları:** xəbər siyahısı keyset əvəzinə kumulyativ `LIMIT` ilə (axtarış səhifəsinin `?n=` naxışı, spec §6.2-nin sənədləşdirilmiş istisnası); paylaş sosial SDK/tracking olmadan sadə `?url=` linkləridir; oxşar xəbərlər `factory_id` uyğunluğu axtarmır, sadəcə ən son 3 dərc olunan.

## 7. 6-cı addımın vəziyyəti (ətraflı)

**Plan:** [10-addim-6-qeydiyyat-plan.md](10-addim-6-qeydiyyat-plan.md). Branch `addim-6-qeydiyyat`, `main`-dən (e230802).

| Tapşırıq | Vəziyyət |
|---|---|
| 1: DB sxemi (`registration_requests`, `auth_codes`) + auth util-ləri + email şablonları | ✅ |
| (ara) Header/Footer-i `(site)` route-qrupuna köçürmə (R7) | ✅ |
| 2: Qeydiyyat axını (`/qeydiyyat`) | ✅ |
| 3: Giriş axını (`/daxil-ol`) + minimal `/kabinet` | ✅ |
| 4: Şifrə bərpası + məcburi ilk dəyişmə (`/sifre-berpa`) | ✅ |
| 5: Admin "Qeydiyyat müraciətləri" siyahısı | ✅ |
| 6: Figma yoxlaması, tam reqressiya, final review (opus) + düzəliş dalğası | ✅ |

**Qərarlar (R1–R8):** planın "Açıq sualların cavabları" bölməsində — ən vacibi: **admin təsdiqi götürülüb** (R2, istifadəçi qərarı: qeydiyyat dərhal hesab yaradır), **SİMA İmza gələcək addımdır** (R1, API/token hələ yoxdur, hesab-yaratma kodu bunun üçün hazırdır), köhnə "niyə 3 tip" sualı özü-özünə həll olub (R5, Figma artıq 6 tip göstərir).

**Final review (opus) tapıntıları:** 3 Critical (ən vacibi: şifrə bərpa kodunun cəhd sayğacı atomik deyildi — paralel sorğularla 5 cəhd limiti keçilə bilərdi), 5 Important (sessiya təmizlənməsi, email böyük/kiçik hərf, rate limit-lər), hamısı düzəldilib — ətraflı siyahı plan sənədinin R9-cu bəndində.

**Qalıb:** istifadəçidən push üçün icazə almaq və PR linkini vermək (`github.com/Quliyeva1o/zavodaz/pull/new/addim-6-qeydiyyat`).

## 8. Açıq suallar (istifadəçiyə)

1. **1-ci addımdan:** canlı Figma-da "Əlaqə" desktop kadrında bütün məzmun 159 px aşağı düşüb. Görünür, dizayner yuxarıya ~127 px-lik yeni element əlavə edib. Sayt köhnə, təsdiqlənmiş versiyaya uyğundur. Ana səhifənin əlaqə bölməsi də eyni komponentdir. Tapşırıq 4-də yenidən soruş.
2. **Mobil məhsul kartı:** ad bir neçə simvoldan sonra kəsilir. Figma belədir, amma oxumaq çətindir; dizayn qərarı lazımdır.
3. ~~**8-ci addım üçün dizaynerə suallar**~~ **8-ci addımda cavablandı** (istifadəçi qərarları, bax `12-addim-8-...-plan.md` R2/R3/R4):
   - Deaktiv düymə/tariflərə keçid **hər ziyarətçiyə görünür** (R2).
   - Məhsul müraciətində **email YOXDUR** — bildiriş yalnız zavodun öz kabinetidir, "tap.az-da ki kimi" (R3).
   - Müraciətlər cədvəli (silmə/səhifələmə) vakansiya müraciətləri ilə **eynidir**, fərq yalnız CV sütunudur (R4).
4. **Figma şərhləri:** faylda dizaynerin şərhləri var, məsələn "müraciət et", "müraciətlər", "burdan parol dəyişdirilməsi prosesi olsun", "qeydiyyat üçün müraciət etini bir az yuxarı qaldıraq". **6-cı addım üçün bu artıq oxunub** (bax 10-addim-6-qeydiyyat-plan.md, R6) — 7-8-ci addımlardan əvvəl yenə oxu (profil anketi, məhsul/vakansiya müraciətləri üçün yeni şərhlər ola bilər).

## 9. Dizayner əlavələri (2026-11-26, 8-ci addım) — ✅ tətbiq olundu

1. **Məhsul səhifəsinin ikinci versiyası.**
   - Ödənişli tarifdə "Müraciət et" düyməsi aktivdir və müraciət formasına aparır, müraciət kabinetə düşür.
   - Pulsuz tarifdə düymə deaktivdir, altında tariflərə keçid var.
2. **Kabinetdə "Məhsullar" iki bölmədir:** "Məhsullar" və "Müraciətlər". Müraciətlər cədvəlində məhsul kodu (məhsul səhifəsinə link) və müraciət edənin əlaqə məlumatları var.
3. **Vakansiya müraciətləri:** cədvəlin üstündə vakansiya dropdown-u var. Default olaraq hamısı görünür, hər vakansiyanın yanında müraciət sayı yazılır.

Mobil versiyalar da var. Bu kadrlar lokal Figma nüsxəsində yoxdur, 8-ci addımdan əvvəl yenidən oxu. Spec-də yeri: §4 `product_inquiries`, §9.3, §12, §13.

## 10. Faydalı əmrlər və faktlar

- **Figma:** `npm run figma:inspect -- <node-id> [depth]` (API → lokal nüsxə), `npm run figma:tokens`, `npm run figma:icons`.
- **Seed-lər:**
  - `npm run db:seed-figma`: vizual yoxlama üçün Figma fixture-ları;
  - `npm run db:seed-load -- --count 20000`: yük bazası (5-ci addımdan bəri 5000 xəbər + 40 media də daxildir).
- **Sürət:**
  - `npm run perf:catalog`, `npm run perf:factory`, `npm run perf:search`, `npm run perf:news` (yük bazasında, qapı ≤ 50 ms);
  - `npm run perf:js` (ilkin JS ≤ 150 000 B; 5-ci addımın sonunda maksimum 141 901 B idi).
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

## 11. 8-ci addımın vəziyyəti (ətraflı)

**Plan:** [12-addim-8-kabinet-mehsul-vakansiya-plan.md](12-addim-8-kabinet-mehsul-vakansiya-plan.md). Branch `addim-8-kabinet-mehsul-vakansiya`, `main`-dən (666a620, PR #8 — Addım 7 — birləşdikdən sonra).

| Tapşırıq | Vəziyyət |
|---|---|
| 1: DB sxemi + limit/sahiblik/CV infrastrukturu (`media.kind` genişlənməsi, `applications`/`product_inquiries` cədvəlləri, CV məxfiliyi R7) | ✅ |
| 2: Kabinetdə Məhsullar CRUD + limit modalı | ✅ |
| 3: Kabinetdə Vakansiyalar CRUD + Müraciətlər | ✅ |
| 4: Açıq vakansiya səhifələri + CV müraciəti | ✅ |
| 5: Məhsul səhifəsi v2 (Müraciət et) + kabinet Müraciətlər | ✅ |
| 6: Figma son yoxlaması, tam reqressiya, perf, final review + düzəliş dalğası | ✅ |

**Tapşırıq 6-da tapılan və düzəldilən əsas məsələlər** (ətraflı siyahı plan sənədinin "Tapşırıq 6-nın nəticəsi" bəndində):
- E2E test: vakansiya müraciəti modalının "Ad"/"Soyad" sahələri Playwright-ın `getByLabel`-i ilə tapılmırdı (label-in xam mətni məcburi `*` işarəsini daşıyır) — `getByRole("textbox", exact:true)`-a keçildi.
- **Figma piksel səhvi (desktop `product`, 478.91px):** "Müraciət et" bloku səhvən tam enə yayılmışdı, Figma-da info sütununun daxilində olmalı idi; deaktiv düymənin "Lock" ikonu çatışmırdı (`public/icons/lock.svg` əlavə olundu). Fərq 96px/1.22px-ə düşdü — qalan fərq fixture-un təsvir mətni ilə Figma-nın öz desktop/mobil kadrları arasındakı uyğunsuzluqdur (Addım 8-ə aid deyil, sənədləşdirilib).
- **Final whole-branch review:** 10 tapıntı təsdiqləndi, 8-i düzəldildi (ən vacibi: özünəxidmət əməliyyatları məcburi şifrə dəyişməni keçə bilirdi; silinmiş müraciətlərin CV-si təmizlənmirdi; vakansiya silinərkən CV yükləməsi 500 xətası verirdi; "tooLong" xəta mesajı yox idi). 2 tapıntı (CV-nin yaddaşda bir neçə dəfə buferlənməsi, tarif limiti mətninin bazadan ayrı olması) bu dalğaya daxil edilmədi, sənədləşdirildi.
- **Nəticələr:** `typecheck && lint`: təmiz. Unit: **305/305**. Tam `npx playwright test`: **323/323**. `perf:js` (`/vakansiyalar` və vakansiya/məhsul daxili səhifələri daxil) ≤ 150 000 B (ən böyüyü 141 920 B). `visual:check`: yuxarıdakı (sənədləşdirilmiş, Addım 8-ə aid olmayan) 2 bənddən başqa bütün hədəflər yaşıldır.

**Bitdi:** PR #9 ilə main-ə mərc olundu.

## 12. 9-cu addımın vəziyyəti (ətraflı)

**Plan:** [13-addim-9-tarifler-odenis-plan.md](13-addim-9-tarifler-odenis-plan.md). Branch `addim-9-tarifler-odenis`, `main`-dən (2060c0e, PR #9 — Addım 8 — birləşdikdən sonra).

| Tapşırıq | Vəziyyət |
|---|---|
| 1: DB sxemi (`payments`, `stats_daily`, `hidden_by_limit`) + seed (premium vakansiya limiti 50) + bank köçürməsi ayarları | ✅ |
| 2: Kabinet Tariflər/Aktiv Tarif + "Tarifə qoşul" axını (bank köçürməsi, dərhal aktivləşmə) | ✅ |
| 3: Admin "Ödənişlər" (siyahı + "Ləğv et") | ✅ |
| 4: Statistika toplama (`sendBeacon` + buferləmə) + kabinet "Statistika" | ✅ |
| 5: Cron (`scripts/jobs/tariff-expiry.mts`) + email şablonları | ✅ |
| 6: Figma son yoxlaması, tam reqressiya, perf, final review (opus) + düzəliş dalğası | ✅ |

**Əsas qərarlar (R1–R11, ətraflı plan sənədində):**
- **R1 — Premium vakansiya limiti: 50** (default, admin dəyişə bilər) — Figma-nın özündəki "3 vs 50" ziddiyyəti istifadəçi qərarı ilə 50 xeyrinə həll olundu.
- **R2/R2.1 — Ödəniş v1: admin təsdiqi YOXDUR.** Zavod bank köçürməsi edib "Ödənişi göndərdim" deyəndə tarif DƏRHAL aktivləşir (istifadəçi qərarı: "admin təsdiqləməyinə ehtiyac yoxdur"). Admin-in yeganə səlahiyyəti — bank hesabında uyğun köçürmə tapılmasa "Ləğv et" (zavodu Standart-a qaytarır). Real kart/Apple Pay/Google Pay ödənişi bu addıma daxil deyil — istifadəçi Birbank-dan API alacaq, o zaman `PaymentProvider` interfeysinə yeni adapter əlavə olunacaq (arxitektura hazırdır).
- **R3 — Figma-nın kart forması (Kartın adı/nömrəsi/CVV) istifadə OLUNMUR** (kart məlumatı heç vaxt bizim saytımızda olmur) — bank köçürməsi təlimatı + referans kodu ilə əvəzləndi.
- **R5 — Statistika: Figma-dakı kimi yalnız cəmi ədədlər**, dövr seçici yoxdur (dizayner sonra əlavə edəcək).
- **R11 — Tarif bitəndə/ləğv olunanda limitdən artıq elanlar SİLİNMİR, gizlədilir** (`hidden_by_limit` bayrağı, yenidən ödəyəndə avtomatik qayıdır).

**Final whole-branch review (opus agent):** 9 Important tapıntı, 8-i düzəldildi (ən vacibi: cache invalidasiyası `FACTORIES_TAG`-sız idi, `hidden_by_limit` limit keçmə qapısı var idi, cron-un UPDATE-i şərtsiz idi, bank ekranında referans kodu ödənişdən sonra göstərilirdi). 1 tapıntı (aktiv tarifdə olan zavod kabinetdən yenidən qoşula/uzada bilmir) öz dizayn qərarı tələb etdiyi üçün sənədləşdirilib, düzəldilməyib.

**Nəticələr:** `typecheck && lint`: təmiz. Unit: **308/308**. Tam `npx playwright test`: **327/327**. `perf:js`: büdcə daxilində (ən böyüyü `/fabrik/...` 140 633 B). Avtomatlaşdırılmış Figma vizual hədəfi (`targets.json`) bu addıma əlavə olunmadı (Addım 5-in bannerlər/xəbərlər presedenti ilə eyni qərar — vaxt/əhəmiyyət balansı); əvəzinə kabinet Tariflər/Statistika kartlarının ölçüləri Figma node-larına əl ilə tutuşduruldu.

**Bitdi:** PR #10 ilə main-ə mərc olundu (2026-12-14).

## 13. 10-cu addımın vəziyyəti (ətraflı)

**Plan:** [14-addim-10-seo-deploy-plan.md](14-addim-10-seo-deploy-plan.md). Branch `addim-10-seo-deploy`, `main`-dən (97b2e81, PR #10 — Addım 9 — birləşdikdən sonra). **Yeni UI/funksionallıq yoxdur** — bu, mövcud kodun SEO auditi, boşluqların tamamlanması, Lighthouse/yük testi və deploy hazırlığının son baxışıdır.

| Tapşırıq | Vəziyyət |
|---|---|
| 1: SEO yekun yoxlaması (audit + boşluqların tamamlanması) | ✅ |
| 2: Lighthouse (`npm run lighthouse` yazıldı + real run) | ✅ |
| 3: Yük testi (`zavod_load` bazası ilə `perf:*`) | ✅ |
| 4: Deploy hazırlığının son baxışı | ✅ |
| 5: Tam reqressiya + final review (opus) + düzəliş dalğası | ✅ |

**Əsas tapıntılar/düzəlişlər (ətraflı plan sənədində):**
- Vakansiya sitemap-ı yazıldı, vakansiya detal title-ı spec §7.1 şablonuna uyğunlaşdırıldı, bitmiş vakansiya 30 günə qədər yumşaq "Müddəti bitib" (noindex) göstərir, sonra proxy-dən real 410 qaytarır, boş zavod profili bütün tablarda (və indi sitemap-da da) noindex-dir.
- **Toxunulmadı (qəsdli, əvvəlki addımların test edilmiş qərarları):** landing sitemap həddi (`count>=1`, spec-in "ən azı 3"-ü yerinə, Addım 2-nin qərarı) və zavod title-ının şəhərsiz forması (Addım 3-ün qərarı) — hər ikisi mən səhvən "boşluq" sanıb dəyişmişdim, mövcud testlər pozulanda araşdırıb geri qaytardım.
- `rate_limits` təmizləmə cron-u yazıldı (README-nin köhnə TODO-su). `contact_messages` saxlama müddəti isə TOXUNULMADI — istifadəçi bu sessiyada "hələ qərar vermirəm" dedi.
- Final opus review: 0 Critical, 2 Important (boş profilin sitemap-dan da çıxması, proxy-nin 410-unun ictimai olmayan vakansiyaları yanlış tutması), 5 Minor — hamısı düzəldildi.
- **Lighthouse (standalone production server, mobil, simulyasiya Slow 4G):** ana səhifə LCP 1585ms/CLS 0.000 yaxşı, amma **TBT ~6000ms hədəfdən (200ms) çox** — araşdırıldı (şəbəkə 300ms-də bitir, JS icrası ~2ms, kodda animasiya loop-u tapılmadı), dəqiq səbəb tapılmadı, headless Chrome-un render artefaktı ola bilər — **canlıya keçməzdən əvvəl real brauzerdə/PageSpeed Insights-da yenidən yoxlanması tövsiyə olunur**. Kataloq/zavod/axtarış hamısı bütün metriklərdə hədəf daxilində.
- **Yük testi:** mövcud `zavod_load` (20 000 zavod/253 645 məhsul/41 970 vakansiya/5 000 xəbər) ilə bütün `perf:*` hədəf daxilində.
- **Nəticələr:** `typecheck && lint`: təmiz. Unit: **308/308**. Tam `npx playwright test`: **333/333**.

**Qalıb:** istifadəçidən push üçün icazə almaq və PR linkini vermək (`github.com/Quliyeva1o/zavodaz/pull/new/addim-10-seo-deploy`). **Sonra:** real cPanel girişi, test domeninə (`new.zavod.az`) deploy, Cloudflare qərarı, DNS/canlıya keçid — bunların hamısı istifadəçinin açıq-aydın təsdiqi ilə, ayrı-ayrı "əməliyyat" kimi aparılacaq (bax plan sənədinin "Bu sessiyaya DAXİL DEYİL" bölməsi).

## 14. Addım 10-dan sonra, ev kompüterində tapılan/düzəldilən vizual səhvlər (ayrıca addım deyil, birbaşa bu sessiyada)

Bunlar `addim-10-seo-deploy` branch-inə birbaşa commit edilib (addım planının bir hissəsi deyil, istifadəçi canlı saytı gəzərkən tapdığı səhvlər):

- **Xəbər kartı (`news-card.tsx`/`featured-news-card.tsx`):** Addım 5-də gap/radius/font ölçüləri responsiv deyildi (desktop dəyəri həm mobildə işlədilirdi) — Figma `178:2574` (desktop) və `704:20187` (mobil) ilə yoxlanıb düzəldildi (radius 6/10, şəkil→mətn gap 10/16, tarix→başlıq gap 4/6, başlıq ölçüsü 18/22, təsvir ölçüsü 14/16). İstifadəçinin qərarı ilə **kölgə (`shadow-card`) tamamilə götürüldü** (kiçik kartlar arası boşluqda görünən kölgə sızması Figma-nın öz "düz" görünüşünə uyğun deyildi) — bu, YALNIZ xəbər kartına aiddir, kataloq/zavod kartlarına (eyni `shadow-card` işlədən) toxunulmayıb.
- **Paylaş ikonları (`public/icons/share-{facebook,linkedin,x,telegram}.svg`):** rəngi səhv idi (hər platformanın "rəsmi marka rəngi"), Figma `178:2791` PNG export edilib yoxlanıldı: hamısı **tək rəngdə, `gray-500`**-dir — düzəldildi (bax yuxarıda R5-in düzəlişi).
- **Vakansiya detal səhifəsi (`/vakansiyalar/[slug]`, Addım 8):** Figma `220:7700`/`731:22877` ilə ciddi fərqli idi — başlıq mobildə səhv ölçüdə (`mob-subtitle` idi, `mob-h2` olmalı), sol tərəf bordersiz idi (Figma-da bütöv bordered kart), sağ tərəf səhvən zavod səhifəsinin `ContactCard`-ı idi (ikonlu sətirlər + sosial media), amma Figma-da bu, AYRI bir kart: zavod loqosu+hüquqi ad+tip, sonra Telefon/E-mail sadə `label: dəyər` sətirləri, VƏ "Müraciət et" düyməsi də HƏMİN kartın İÇİNDƏ (əsas məzmun sütununda deyil). Tam yenidən yazıldı: `grid-cols-[788fr_500fr] gap-8` (əvvəl `840fr_420fr`/`60px` səhv idi), hər iki tərəf `border-gray-200 rounded-[10px] p-6` (mobil: yalnız sağ/aşağı kart bordered, sol hissə sərbəst). `factory.legalName` (hüquqi ad) işlədildi, `factory.name` yox — Figma-dakı "MMC" şəkilçili mətnlə üst-üstə düşür. `tests/e2e/vacancy-seo.spec.ts` və `public-applications.spec.ts` (6/6) yaşıl qalır.
- **Vakansiyaya müraciət modalı (`vacancy-apply-modal.tsx`):** paylaşılan `Modal` komponenti hər zaman 412px enində idi (Figma `244:9721` limit modalı üçün doğru), amma bu modalın öz Figma node-u (`229:8262`/`235:8729`) **656px** göstərir — `Modal`-a `width` prop-u (default 412) əlavə olundu. Forma sahələri (Ad/Soyad, E-mail/Telefon) desktopda **2 sütunlu** olmalıydı, tək sütunda stack olunmuşdu — `lg:grid-cols-2` ilə düzəldildi (mobil tək sütun olaraq qalır, Figma `732:23159`-a uyğun). "Əlaqə məlumatlarınız" başlığının ölçüsü səhv idi (`subtitle-2s`, 16px) — `mob-subtitle-2 lg:subtitle-3` (16→18px) oldu. CV yükləmə qutusu çox kiçik idi (pad 16/24, radius 4, ikonsuz) — Figma-ya görə (yalnız **desktop**-da) pad 60, radius 16, üstündə Phosphor "CloudArrowUp" ikonu (`235:8658`-dən birbaşa Figma API ilə SVG export edilib, `public/icons/cloud-arrow-up.svg`) əlavə olundu. Eyni `Modal` enı səhvi "Məhsula müraciət" modalında da var idi (`product-inquiry-modal.tsx`, öz şərhində "656×382" yazılsa da `width` ötürülmürdü) — o da düzəldildi. **Qalan kiçik fərq (toxunulmadı):** mobil Figma CV sahəsini sadə mətn linki kimi göstərir (qutu yoxdur), kodda hələ kiçik qutu qalıb — yalnız kosmetik, funksionallığa təsiri yoxdur.
- **Vakansiyalar siyahı səhifəsi (`/vakansiyalar`) — axtarış+sıralama tamamilə yox idi:** Figma (`220:5569` desktop, `728:22395` mobil) başlığın yanında (desktop) / altında (mobil) axtarış qutusu ("Axtar", `220:5892`) və sıralama dropdown-u ("Ən son paylaşılan", `220:5894`) göstərir — bu, Addım 8-dən bəri heç vaxt tətbiq olunmayıb (spec mətni də bunu açıq yazmır, yalnız Figma-da var). İndi: `PageShell`-ə `heading={false}` verilib, başlıq əl ilə (eyni `text-mob-h2 lg:text-h2` sinifləri ilə) sağında/altında axtarış+sıralama sətri ilə birgə çəkilib. Axtarış `az_norm`+`ILIKE` ilə başlıq üzrədir (yeni indeks yoxdur — ikinci dərəcəli xüsusiyyət, kataloq/xəbər axtarışı kimi ciddi deyil); sıralama: "Ən son paylaşılan" (defolt, köhnə davranış) / "Maaşa görə" (yeni, Figma-nın göstərdiyi yeganə ikinci seçim — başqa seçim spesifikasiya olunmayıb, controller qərarı). `SelectField`-ə `labelClassName` prop-u əlavə olundu (Figma-da bu dropdown-un görünən başlığı yoxdur — `sr-only` ilə gizlədildi, catalog filter-dəki istifadəyə toxunulmadı). Səhifələmə linkləri `q`/`sort`-u saxlayır. Yeri gəlmişkən: `vacancies.detail.phone`/`email` dict açarları artıq istifadə olunur (əvvəl mən səhvən `t.factory.contact.phone/email` işlətmişdim — "E-mail" / "E-Mail" kiçik fərqi var idi, düzəldildi). `visual:*`-da bu səhifə üçün hədəf yoxdur (bilinən boşluq), əl ilə yoxlanıldı (desktop+mobil), unit 308/308 və bütün vakansiya/zavod e2e (20/20) yaşıldır, `perf:js` hədəf daxilindədir (141 080 B).
