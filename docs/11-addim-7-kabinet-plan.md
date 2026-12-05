# Addım 7 — Profilin qurulması və kabinet: icra planı

> **Yüngül proses** (istifadəçi qərarı, 3-cü addımdan bəri): hər tapşırığa bir review (sonnet); Critical/Important bir dövrədə düzəlir; minor-lar addımın sonunda toplu; addım sonunda bütöv-branch final review (opus) + bir düzəliş dalğası + `visual:check`.

**Məqsəd:** qeydiyyatdan keçmiş zavod sahibi ilk girişdən sonra öz profilini (anket) doldursun, sonra öz kabinetində bu məlumatları idarə edə bilsin: şəkillər, sertifikatlar, reklam videosu, PDF fayllar, tənzimləmələr (profil redaktəsi, şifrə dəyişmə, fərdi URL, xəbər bülleteni). **Məhsullar/Vakansiyalar (8), Tariflər/ödəniş/Statistika (9) bu addıma DAXIL DEYİL** — spec §12-dəki bölgüyə görə, kabinetin sol menyusunda yalnız yer tutucu olaraq görünürlər.

**Spec:** [02-spec.md](02-spec.md) §9.2 (Zavod profili), §4 (data modeli: `factories`, yeni `notification_prefs`), §5 (URL: `/kabinet/tenzimlemeler`, fərdi URL), §6.5 (yükləmə limitləri), §9.1 bənd 3 (ilk giriş → profil anketi) · Figma inventarı: [01-figma-analiz.md](01-figma-analiz.md) §4.8 bənd 5, §4.9 · Vəziyyət: [08-davam-et.md](08-davam-et.md) §7, §9.

**Branch:** `main`-dən `addim-7-kabinet`.

---

## Figma node-ları (bu addım üçün, local keş 2026-11-26 + canlı yoxlama bu sessiyada)

| Ekran | Desktop | Mobil |
|---|---|---|
| Profilin qurulması (anket, boş/dolu) | `447:12524` / `451:14879` | `793:37684` / `794:38252` |
| Şəxsi kabinet (boş/dolu) | `447:11375` / `497:16849` | `817:38015` / `840:40393` |
| Şəkil/Sertifikat/Video/Fayl əlavə et (hər biri boş+dolu) | `494:14648…497:16657` | `831:38770…840:40210` |
| Tənzimləmələr/Şəxsi kabinet (profil redaktə tabı) | `540:15052` | — (mobil ekranı bu sessiyada tapılmadı, tapşırıq icrasında yenidən axtarılır) |
| Tənzimləmələr/Şifrə | `1149:52457` | `1155:53233` |
| Tənzimləmələr/Xəbər bülleteni | `561:15955` | `877:39496` |
| Sol menyu (sidebar) mətnləri | `442:11397` (qeyd bölməsi) | — |

Ölçülər tapşırıq icra olunarkən `npm run figma:inspect -- <node-id>` ilə təsdiqlənir (bu plan yalnız struktur/mətnləri yoxladı, piksel ölçülərini yox).

---

## Açıq sualların cavabları (istifadəçi + Figma yoxlaması, bu planın hazırlanması zamanı)

- **R1 — "İstehsalın tipi" profil anketində/tənzimləmələrdə redaktə oluna bilər.** İstifadəçi: "figmada necedirse ele edek". Figma-da bu sahə `Əməkdaşlıq imkanı" ilə EYNİ interaktiv komponentdir (`Controls`, `Type: Checkbox`, `State: Active/Default` variantları) — yəni dekorativ göstərici deyil, seçilə bilən sahədir (əsas fərq: tip tək-seçimlidir, əməkdaşlıq çox-seçimlidir). Ona görə: **tip bu addımda redaktə oluna bilər** (6 tip, tək seçim, kiçik "checkbox pill" görünüşü — qeydiyyatın böyük kart seçicisi, `FactoryTypePicker`, YENİDƏN İSTİFADƏ OLUNMUR, çünki Figma-da fərqli, kiçik komponentdir). Dəyişiklik sadəcə `factories.type`-ı yeniləyir, slug/URL-ə təsir etmir.
- **R2 — Moderasiya/yayım.** İstifadəçi: "figmada necedirse ele edek". Figma-da yeni moderasiya ekranı/axını YOXDUR (yalnız təsviri mətn: "profillər moderator tərəfindən yoxlanılır"). Admin-də artıq (Addım 2-dən) `status` (draft/published/hidden) və `verified` idarəetməsi var. Qərar: **yeni alət qurulmur** — anket/tənzimləmə "Yadda saxla" edəndə `factories.status` DƏYİŞMİR (admin `draft`-dan `published`-a keçirənə qədər draft qalır, mövcud "Zavodlar" admin siyahısı ilə).
- **R3 — Profili silmək bu addıma daxil edilmir** (istifadəçi qərarı). Figma-da hazır ekran/modal yoxdur, yalnız qeyd var. Sonrakı addımda dizayn gələndə qurulacaq. Bu addımda "sil" ikonası/düyməsi göstərilmir (funksiyasız düymə qoymaq "əsas prioritet funksionallıqdır" qaydasına ziddir).
- **R4 — Tikilməyən bölmələr (Məhsullar/Vakansiyalar/Tariflər/Statistika) sidebar-da deaktiv/"tezliklə" görünür** (istifadəçi qərarı). Figma-ya piksel-piksel tam sidebar, bu 4 link bu addımda `aria-disabled` + kiçik "tezliklə" nişanı ilə işləməz saxlanılır (8/9-cu addımlarda real səhifə ilə əvəzlənəcək, nişan götürülür).
- **R5 — Fərdi URL sərbəst mətndir (spec §13-dəki sual öz-özünə həll olundu).** Figma `540:15052`-də "Fərdi URL-inizi redaktə edin" başlığı altında sərbəst redaktə olunan input göstərir (`https://zavod.az/AgroTradeSupply`, dəyər CamelCase, `slugify` TƏTBIQ OLUNMUR). Qərar: `factories.customSlug` sərbəst mətn sahəsi, unikal (case-insensitive), 2–60 simvol, yalnız latın hərf/rəqəm/tire (`^[A-Za-z0-9][A-Za-z0-9-]{1,59}$`), mövcud marşrut seqmentləri (bütün dillərdə statik/tip seqmentləri + `admin`/`api`/`media`/`sitemaps`/dil kodları) qadağandır. Boşdursa fərdi URL yoxdur (yalnız kanonik `/fabrik/{slug}` işləyir).
- **R6 — Tənzimləmələrdə "Şifrəni dəyiş" tabı aşkar olundu (Figma `1149:52457`), planın əvvəlki qeydlərində yox idi.** Cari şifrəni bilərək dəyişmək (unudulmuş-şifrə `/sifre-berpa` axınından ayrı) bu addıma əlavə olunur, çünki Figma-da birbaşa Tənzimləmələr daxilindədir.
- **R7 — "Profilin qurulması" (anket) müstəqil, kabinet-sidebar-sız tam-enli səhifədir**, breadcrumb-u "Ana səhifə / Qeydiyyat / Şəxsi kabinetin qurulması" (qeydiyyat axınının davamı kimi göstərilib, `/kabinet` deyil). Marşrut: `/qeydiyyat/profil` (en `/register/profile`, ru `/registraciya/profil`) — `src/app/[lang]/register/profile/page.tsx`, `register`/`login`/`reset` kimi header/footer-siz, sessiya tələb edir.
- **R8 — Anketdəki demək olar bütün sahələr Figma-da "*" (məcburi) işarəlidir** (admin-in HƏR sahəni ixtiyari saydığı sxemdən fərqli olaraq). Özünəxidmət formu üçün ayrıca, daha sərt validasiya yazılır (`features/cabinet/profile-schema.ts`), admin-in `factoryContentShape`-i DƏYİŞDİRİLMİR (admin köhnə davranışını saxlayır). Eyni sərt forma həm anketdə, həm Tənzimləmələr/"Şəxsi kabineti tənzimlə" tabında işlədilir (Figma-da hər ikisində eyni "*" nümunəsi var).
- **R9 — "Reklam videosu" bloku ayrıca cədvəl deyil**, sadəcə `factories.youtubeUrl`-un özünü redaktə edən qısayoldur (anketdəki "Video (Youtube Linki)" sahəsi ilə eyni sütun) — "Şəkil/Sertifikat/Fayl əlavə et" isə mövcud `factory_images`/`factory_certificates`/`factory_files` cədvəllərinə yazır (admin-in Addım 3-dəki eyni cədvəlləri, sadəcə sahiblik yoxlaması admin-dən fərqlidir: path parametri yox, sessiyadaki `userId`-dən tapılan öz zavodu).
- **R10 — Xəbər bülleteni 7 bəndi (Figma mətni, dəyişməz saxlanılır):** Administrasiyadan vacib mesajlar, Məlumat xarakterli mesajlar, Vakansiyalara müraciətlər, Saytda yeniliklər, Saytda paylaşılan yeni məqalələr və xəbərlər, Səhifənizin aylıq statistikası, Aktiv tarifin bitməsi ilə bildirişlər. Default: hamısı aktiv (opt-out), sətir DB-də yoxdursa da UI-da "hamısı işarəli" göstərilir (lazy upsert, yalnız "Yadda saxla"da sətir yaranır/yenilənir). Faktiki email göndərmə məntiqi (cron) Addım 9-dur — bu addım yalnız seçimi saxlayır.

---

## Arxitektura

**Artıq mövcud olan (YALNIZ təkrar istifadə olunur, dəyişmir, əgər aşağıda əksi deyilməyibsə):**
- `src/lib/auth/index.ts` → `requireFactory(lang)` (sessiya + `mustChangePassword` yoxlanışı).
- `src/features/factory/content-admin.ts` → `youtubeVideoId`, `youtubeWatchUrl`, `MAX_FACTORY_IMAGES`(6), `parseTitle`, `moveItem` — bu modulun özü **dəyişmir** (admin + özünəxidmət eyni util-ləri import edir).
- `src/app/admin/(panel)/factories/[id]/actions.ts` → `addFactoryImage`/`deleteFactoryImage`/`moveFactoryImage`/`addCertificate`/`deleteCertificate`/`addCatalogFile`/`deleteCatalogFile` — **nüsxələnmir**, eyni DB sorğu NAXIŞI özünəxidmət üçün təkrarlanır (`requireAdmin()` → `requireFactory()` + sahiblik yoxlaması, `factoryId` path-dan yox, sessiyadan).
- `src/features/factories/admin-db.ts` → `dictOptions()` (şəhər/sahə/məhsul tipi/istehsalat modeli seçimləri) — ictimai lüğət oxuması, admin-ə məxsus deyil, birbaşa import olunur.
- `src/components/auth/factory-type-picker.tsx` → YOX, bu addımda **yenidən istifadə olunmur** (Figma-da fərqli, kiçik komponent — R1).
- `src/features/settings/links.ts` → `SOCIALS`, `SOCIAL_LABELS` (6 şəbəkə).
- `src/i18n/routes.ts` → `cabinetPath()` artıq `tariffs` bölməsi üçün hazır naxış göstərir; bu addım `settings` bölməsini əlavə edir, eyni naxışla.
- `src/lib/cache/redirect-proxy.ts` + `src/features/factory/redirect-map.ts` (`RedirectMapCache`) → fərdi URL axtarışı üçün EYNİ keş sinfi təkrar istifadə olunur (ayrıca instance, `FACTORIES_TAG` versiyası ilə).

**Yeni DB (`drizzle/0011_cabinet.sql` + `schema.ts`):**
```
factories.custom_slug      text, unique (nullable, default null)  — R5
factories.profile_setup_done  boolean not null default false      — ilk-anket keçidi üçün bayraq
notification_prefs         user_id (PK → users, cascade), keys(jsonb not null default '{}'), updated_at
```
- `custom_slug` üçün unikal indeks + `factories_custom_slug_idx` (partial, `where custom_slug is not null`, media sweep naxışı kimi — amma bura media yox, sadəcə sürətli axtarış üçün).
- `notification_prefs.keys` formatı: `{adminImportant, infoMessages, vacancyApplications, siteNews, newsArticles, monthlyStats, tariffExpiry}` (7 boolean, R10-dakı mətn sırası ilə); sətir yoxdursa UI/sorğu hamısını `true` sayır.

**Yeni modullar:**
- `src/features/cabinet/queries.ts`: `getMyFactory(userId)` (factories + cover/logo media join, admin-in `getFactoryForEdit`-inin sahiblik-yoxlamalı versiyası).
- `src/features/cabinet/profile-schema.ts`: özünəxidmət üçün sərt (hamısı "*") zod sxemi — `factoryContentShape`-in required variantları + `name`/`about`(400, məcburi)/`equipmentText`(400, məcburi — admin-dəki 4000 limiti YOX, Figma anketdə "0/400" göstərir)/`industryId`/`productTypeId`/`productionModelIds`(tək seçim, Figma-da `*` + tək dəyər görünür — admin-dəki massiv DƏYİŞMİR, sxem səviyyəsində tək elementli massivə çevrilir)/`cityId`/`employeeCount`/`capacityText`/`type`(R1) + `customSlug`(R5).
- `src/features/cabinet/notifications.ts`: `getNotificationPrefs(userId)` (default-with-fallback), `saveNotificationPrefs(userId, keys)` (upsert).
- `src/features/cabinet/password.ts`: `changeOwnPassword(userId, current, next)` — admin login-dəki bcrypt müqayisə naxışı, uğurlu olanda `deleteUserSessions` (cari sessiya xaric — YENİ, admin-də yoxdur: tək-sessiya silmək əvəzinə cari sessiyanı yenidən yaradır ki, istifadəçi öz kabinetindən çıxarılmasın).
- `src/lib/cache/custom-slug-proxy.ts`: `customSlugRedirectFor(path)` — `RedirectMapCache` instansı, `factories.customSlug → /fabrik/{slug}` yüklənir, versiya mənbəyi `FACTORIES_TAG`.
- `src/app/api/kabinet/media/route.ts`: `/api/admin/media`-nın nüsxəsi, `role !== "factory"` olduqda 401 (admin-in öz route-u dəyişmir).

**Proxy (`src/proxy.ts`) dəyişikliyi:** `case "notFound":`-a düşmədən əvvəl, YALNIZ path dil prefiksindən sonra tək seqmentdirsə (və qorunan sözlərdə deyilsə) `customSlugRedirectFor` çağırılır; tapılsa 301, tapılmasa mövcud notFound davranışı davam edir. Qorunan söz siyahısı `staticRoutes`/`typeRoutes`/dil kodları + `admin`/`api`/`media`/`sitemaps`-dan avtomatik qurulur (əl ilə təkrarlanmır).

**Routing (`src/i18n/routes.ts`):** `CABINET_SECTIONS`-a `settings: {az: "tenzimlemeler", en: "settings", ru: "nastrojki"}` əlavə olunur; yeni `registerProfileHref(lang)` (`/qeydiyyat/profil` naxışı, R7).

**Kabinet guard dəyişikliyi (`src/app/[lang]/cabinet/layout.tsx`):** `requireFactory` çağırışından sonra `getMyFactory` ilə `profileSetupDone` yoxlanır; `false`-dursa `registerProfileHref(lang)`-a yönləndirir (profil-qurma səhifəsi `/kabinet` daxilində OLMADIĞI üçün dövrə girmir).

---

## Ümumi qaydalar

- **UI Figma-dan:** ölçülər `npm run figma:inspect -- <node-id>` ilə, gözlə ölçülmür.
- **Prioritet funksionallıq və sürətdir.** Kabinet səhifələri SSR (spec §3 cədvəli, "Şəxsi kabinet, admin: cache yoxdur"), `perf:js` bu səhifələrə aid deyil.
- **Təhlükəsizlik:** bcrypt (admin naxışı), sessiya CSRF Server Actions ilə, media upload rate-limit YOXDUR (admin-də də yoxdur, konsistent) amma fayl tipi/ölçü yoxlaması admin-dəki eynidir (sharp/`saveFile`).
- **Sahiblik yoxlaması hər action-da məcburidir:** `factoryId` heç vaxt client-dən gəlmir, sessiyadan tapılır (admin-in path-parametrli naxışından fərqli ən vacib fərq).
- **Token qaydası:** rəng/text style yalnız `tokens.css`-dən.
- **Linklər:** `next/link` yox, adi `<a>`.
- **Testlər:** TDD, `typecheck && lint && test:unit`, `build` + `playwright test` (3100 — əvvəlcə `lsof -ti:3100` yoxla/bağla).
- **Commit:** Azərbaycanca, sonda `Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>`.

---

### Tapşırıq 1: DB sxemi + sahiblik sorğuları + fərdi URL infrastrukturu

**Fayllar:** `drizzle/0011_cabinet.sql`, `schema.ts` (yuxarıdakı tərif), `features/cabinet/queries.ts`, `features/cabinet/profile-schema.ts`, `lib/cache/custom-slug-proxy.ts`, `proxy.ts` (qorunan-söz siyahısı + notFound qolu), `i18n/routes.ts` (`settings` bölməsi, `registerProfileHref`).

**Testlər:** `tests/unit/cabinet-profile-schema.test.ts` (sərt validasiya, customSlug reqex/qadağan sözlər), `tests/unit/custom-slug-proxy.test.ts` (RedirectMapCache-in fərdi URL üçün sahiblənməsi, saxta loader/saat ilə — mövcud `redirect-map.test.ts` naxışı).

**Davranış:** sırf util/sxem/proxy, UI yoxdur. Migrasiya tətbiq olunur.

### Tapşırıq 2: Profilin qurulması (anket) `/qeydiyyat/profil`

**Fayllar:** `src/app/[lang]/register/profile/page.tsx` (server: `requireFactory` + `getMyFactory`, `profileSetupDone=true`-dursa `/kabinet`-ə redirect) + `src/components/cabinet/profile-form.tsx` (client, tək səhifə — Figma-da wizard YOXDUR, tək "Yadda saxla"); `src/features/cabinet/actions.ts` → `saveProfile` (validasiya → `factories` update → `profileSetupDone=true` → `invalidateTags`); lüğətlər (`cabinet.profile.*`); `tests/e2e/profile-setup.spec.ts` (ilk giriş → məcburi anket → doldur → yadda saxla → `/kabinet`; boş/yanlış sahələr; "İstehsalın tipi" seçimi dəyişdirmə).

**Davranış:** Zavod haqqında məlumatlar (ad, haqqında 0/400, avadanlıq 0/400, tip [R1], əməkdaşlıq, sahə/məhsul tipi/model, işçi sayı, istehsal gücü) + Ümumi məlumatlar (şəhər, ünvan, email, telefon, vebsayt, YouTube) + Şəkillər (max 6, bu tapşırıqda sadə yükləmə, modalsız — Tapşırıq 3-ün media alətləri ilə üst-üstə düşür, bax qeyd aşağıda) + Sosial media (6 şəbəkə). "Yadda saxla" → bütün sahələr keçərlidirsə `factories` yenilənir, `profileSetupDone=true`, `/kabinet`.

> **Qeyd:** Şəkillər sahəsi Tapşırıq 2-də YALNIZ anketin öz submit-i ilə (ilk doldurma) işləyir; Tapşırıq 3-dəki "Əlavə et" modalları (tək-tək yükləmə, `/api/kabinet/media`) ilə eyni `factory_images` cədvəlinə yazır — iki fərqli UI, bir table, komponent səviyyəsində kod bölüşdürülür (`components/cabinet/image-grid.tsx` hər ikisində).

### Tapşırıq 3: Kabinet sidebar + "Şəxsi kabinet" əsas səhifəsi (media blokları)

**Fayllar:** `src/app/[lang]/cabinet/layout.tsx` (yenidən: real sidebar, Figma `442:11397` mətnləri, Məhsullar/Vakansiyalar/Tariflər/Statistika deaktiv+"tezliklə" [R4], `profileSetupDone` yoxlaması); `src/app/[lang]/cabinet/page.tsx` (cover+logo redaktə, 4 blok: Şəkillər/Sertifikatlar/Reklam videosu/Fayllar, "Premium tarifə qoşul" → `/tarifler`); `src/components/cabinet/{image-grid,certificate-list,file-list,video-field}.tsx`; `src/features/cabinet/content-actions.ts` (admin-in content actions-ının sahiblik-yoxlamalı nüsxələri: `addImage/deleteImage/moveImage/addCertificate/deleteCertificate/addFile/deleteFile/saveVideoUrl/saveCover/saveLogo`); `src/app/api/kabinet/media/route.ts`; `tests/e2e/cabinet-media.spec.ts` (şəkil/sertifikat/fayl əlavə et-sil-sırala, max 6 limiti, cover/logo dəyişmə, video linki).

**Davranış:** hər blok admin-in Addım-3 ekvivalenti (eyni validasiya mesajları), fərq yalnız sahiblik mənbəyidir.

### Tapşırıq 4: Tənzimləmələr (profil redaktəsi + şifrə + bülleten + fərdi URL)

**Fayllar:** `src/app/[lang]/cabinet/settings/page.tsx` (3 tab: `?tab=profile|password|newsletter`, Figma `540:15052`/`1149:52457`/`561:15955`); `src/components/cabinet/{settings-profile-tab,settings-password-tab,settings-newsletter-tab}.tsx` (profil tabı Tapşırıq 2-nin `profile-form.tsx`-ni yenidən istifadə edir, fərq: `customSlug` sahəsi əlavə [R5] + ilkin dəyərlər doldurulmuş); `src/features/cabinet/actions.ts`-ə əlavə: `saveProfile` (Tapşırıq 2-dəkinin eynisi, customSlug daxil), `changePassword`, `saveNewsletterPrefs`; `src/features/cabinet/password.ts`, `src/features/cabinet/notifications.ts`; `tests/e2e/cabinet-settings.spec.ts` (profil redaktə → dəyişiklik görünür, fərdi URL yadda saxla → açıq saytda `zavod.az/{customSlug}` 301 ✅ test, toqquşma/qadağan söz xətası; şifrə dəyiş (köhnə səhv, yeni uyğunsuz, uğurlu); bülleten checkbox-ları saxlanır).

**Davranış:** "Şəxsi kabineti tənzimlə" = anketin dolu forması + Fərdi URL; "Şifrəni dəyiş" = cari+yeni+təkrar (uğursuzda "Şifrəni unutmuşam" `/sifre-berpa`-ya aparır); "Xəbər bülleteni" = 7 checkbox (R10).

### Tapşırıq 5: Figma yoxlaması, tam reqressiya, final review

**Fayllar yoxdur — yalnız yoxlama.** `npm run figma:inspect` ilə Tapşırıq 2–4-ün bütün node-larının ölçüləri son dəfə təsdiqlənir; əgər vaxt imkan verirsə `tests/visual/targets.json`-a bu addımın hədəfləri əlavə olunur (əks halda addım 5/6-dakı R-qərarı təkrarlanır və səbəb yazılır). `typecheck && lint && test:unit`, tam `playwright test`, `perf:js` (kabinet səhifələri cache-siz olduğu üçün hədəfə aid deyil, amma JS bundle-ın ümumi ölçüsünə təsiri yoxlanır).

**Vizual/perf nəticələr:** `npm run perf:js` dəyişməyib (ana səhifə 141 925 B, ≤150 000 B — kabinet səhifələri bu büdcəyə aid deyil, SSR+cache-siz). `npm run visual:check`: 1–6-cı addımların bütün hədəfləri yaşıl; yalnız ƏVVƏLDƏN məlum, Addım 8-ə aid `desktop/product`/`mobile/product` FAIL-ları davam edir (bax `08-davam-et.md` §6) — Addım 7 heç bir yeni hədəf əlavə etməyib (R-qərarı, addım 5/6-dakı eyni səbəb: yeni ekranlar üçün Figma-dan həqiqi reference şəkil yoxdur). Daxili brauzerlə canlı yoxlamada bir hidrasiya xətası (iç-içə `<form>`, ProfileForm-un Şəkillər bölməsi) tapıldı və dərhal düzəldildi (ayrıca commit, aşağıya bax).

**Final whole-branch review (8 paralel axtarış aşkarı: sətir-sətir, silinmiş-davranış, çarpaz-fayl, təkrar istifadə, sadələşdirmə, səmərəlilik, hündürlük, qaydalar):**

- **Important (hamısı düzəldildi):**
  - `content-actions.ts`-də `addImage`/`addCertificate`/`addFile`/`moveImageAction` admin-in eyni funksiyalarından fərqli olaraq `factories` sətrini kilidləmirdi (`.for("update")` yox idi) — paralel sorğularla qalereya limiti keçilə, sertifikat/fayl sıra nömrələri toqquşa bilərdi. Hər 4 funksiyaya kilid əlavə olundu.
  - `profile-schema.ts`: `socials.<şəbəkə>` xətaları "socials" açarı ilə qaytarılırdı, amma `ProfileForm` "social_<şəbəkə>" axtarırdı — səhv sosial media linki sakitcə heç bir xəta göstərmədən "yox olurdu". Admin-in `parseFactory`-dəki eyni "social_" açarlama naxışı tətbiq olundu.
  - `saveProfile`: başqa sahə səhv olanda təqdim edilmiş Fərdi URL dəyəri geri qaytarılmırdı (forma köhnə saxlanmış dəyərə "sıçrayırdı", heç bir itki xəbərdarlığı olmadan). İndi hər xəta yolunda `customSlug` əks olunur.
  - `factories.custom_slug`-un unikallığı yalnız tətbiq kodunda case-insensitive yoxlanılırdı, DB indeksi isə case-sensitive idi — iki paralel sorğu fərqli böyük/kiçik hərfli eyni adı keçirə bilərdi. İndeks `lower(custom_slug)` üzərində yenidən yaradıldı (`0012` migrasiyası) + unikal-pozma xətası indi adi sahə xətasına çevrilir.
  - `changePassword`/`saveNewsletterPrefs` sessiya yoxlamasını əl ilə təkrarlayır və uğursuzluqda sərt "az" dilinə yönləndirirdi (`mustChangePassword` yoxlaması da yox idi) — hər ikisi `requireFactory(lang)`-a keçirildi (hidden `lang` sahəsi əlavə olundu).
  - Bir neçə yeni mətn (sertifikat/kataloq başlıq etiketləri, yükləmə status/xəta mətnləri, qalereya yuxarı/aşağı/sil etiketləri) dictionary-dən keçmədən birbaşa Azərbaycanca yazılmışdı (spec §8-in 3-dilli interfeys qaydasını pozur) — hamısı `cabinet.{main,gallery,upload}` açarlarına köçürüldü, az/en/ru-da əlavə olundu.
- **Minor (tətbiq olunanlar):** `dropMedia`-nın ardıcıl sil-dövrəsi və `saveCoverLogo`-nun iki ardıcıl `uploadUsable` yoxlaması `Promise.all`-a keçirildi; `saveProfile`-da iki asılı olmayan oxuma paralelləşdirildi; sertifikat/fayl siyahılarının kiçik düymə stilinə `disabled:opacity-40` əlavə olundu (qalereya ilə uyğunlaşdırıldı).
- **Qəbul edilib, dəyişdirilməyib (sənədləşdirilmiş qərarlar):** `productionModelIds`-in admin-dən çoxlu seçilmiş dəyərinin özünəxidmət formasında tək dəyərə endirilməsi R1-in bilərəkdən qərarıdır (Figma tək-seçimdir); yeni `profile_setup_done=false` bayrağının mövcud hesablara geriyə doldurulmaması narahatlıq doğurmur, çünki sayt hələ canlıya çıxmayıb (deploy yalnız Addım 10-dan sonra, istifadəçi qaydası) — bu bayraq yalnız development/seed hesablarına təsir edir; şifrə xətalarının sırası (əvvəl cari şifrə, sonra uzunluq/təkrar) UX-ə görə dəyişdirildi, təhlükəsizliyə təsiri yox idi.

Düzəliş dalğasından sonra tam reqressiya təkrar yaşıl: unit 290/290, e2e 319/319.

---

## Addım 7 bitdi sayılır, əgər:

- [x] İlk girişdən sonra (şifrə dəyişdikdən sonra) istifadəçi məcburi `/qeydiyyat/profil` anketinə yönləndirilir, doldurub "Yadda saxla" edəndə `/kabinet`-ə keçir.
- [x] `/kabinet`: real sidebar (Figma `442:11397`), "Şəxsi kabinet" əsas səhifəsi — cover/logo, Şəkillər (max 6)/Sertifikatlar/Reklam videosu/Fayllar əlavə-sil-sırala işləyir.
- [x] `/kabinet/tenzimlemeler`: profil redaktəsi + Fərdi URL (unikal, qadağan sözlər yoxlanır, açıq saytda 301 işləyir) + Şifrəni dəyiş + Xəbər bülleteni (7 checkbox) işləyir.
- [x] Məhsullar/Vakansiyalar/Tariflər/Statistika sidebar-da deaktiv+"tezliklə" görünür, klikləmir.
- [x] Profili silmək funksiyası YOXDUR (R3, qəsdən).
- [x] typecheck, lint, unit (290/290), tam e2e (319/319) yaşıldır; mövcud `visual:check` (1–6-cı addımlar) pozulmayıb.
- [ ] İstifadəçidən push üçün icazə alınır, PR linki verilir.
