# Addım 8 — Kabinetdə məhsul/vakansiya idarəetməsi + müraciətlər: icra planı

> **Yüngül proses** (istifadəçi qərarı, 3-cü addımdan bəri): hər tapşırığa bir review (sonnet); Critical/Important bir dövrədə düzəlir; minor-lar addımın sonunda toplu; addım sonunda bütöv-branch final review (opus) + bir düzəliş dalğası + `visual:check`.

**Məqsəd:** zavod sahibi öz kabinetindən məhsul və vakansiyalarını idarə etsin (CRUD, tarif limiti), ziyarətçilər açıq vakansiya səhifəsindən CV ilə müraciət etsin, ödənişli tarifdəki zavodların məhsul səhifəsindən ziyarətçilər müraciət göndərə bilsin — hər iki müraciət növü kabinetdə cədvəl kimi görünsün.

**Spec:** [02-spec.md](02-spec.md) §9.3 (Məhsullar və vakansiyalar, dizayner əlavələri daxil), §4 (yeni cədvəllər: `applications`, `product_inquiries`, `media.kind=cv`), §5 (URL-lər), §6.5 (yükləmə limitləri), §9.5 (tarif/limit anlayışı, `tariff_plans`), §9.9 (email şablonları) · Figma inventarı: [01-figma-analiz.md](01-figma-analiz.md) §4.5, §4.9, bənd 102-103 (limit cədvəli, **premium vakansiya limitində Figma öz-özü ilə ziddiyyətdədir — bax R6, Addım 9-a aiddir**) · Vəziyyət: [08-davam-et.md](08-davam-et.md) §5, §9.

**Branch:** `main`-dən `addim-8-kabinet-mehsul-vakansiya`.

---

## Açıq sualların cavabları (istifadəçi, bu sessiyada)

- **R1 — CV limiti: Figma-dakı 200 MB saxlanılır** (10 MB-a düşürülmür, istifadəçi qərarı). Email bildirişi CV-ni **əlavə (attachment) kimi göndərmir**, yalnız kabinetdəki müraciətə keçid verir — böyük fayllı email-in SMTP-də asılı qalması riski bununla aradan qalxır.
- **R2 — Məhsul müraciətində pulsuz tarifin deaktiv düyməsi/tariflərə keçid hər ziyarətçiyə görünür** (zavod sahibinə xüsusi deyil, istifadəçi qərarı).
- **R3 — Məhsul müraciətində email YOXDUR, bildiriş yalnız zavodun öz kabinet dashboard-udur** (istifadəçi: "maila ehtiyac yoxdur, eyni tap.az-da ki kimi"). `product_inquiries` DB-yə yazılır, `factory_id` ilə MƏHZ o məhsulu qeydiyyatdan keçirib yerləşdirən zavodun/fabrikin profiline (öz kabinetindəki "Məhsullar/Müraciətlər" cədvəli) düşür — email göndərmə kodu YAZILMIR. (Vakansiya müraciətindəki email bildirişi isə spec-də artıq qətidir, `notification_prefs.vacancyApplications`-dan istifadə edir, dəyişmir.)
- **R4 — Müraciətlər cədvəli: Figma özü aydınlaşdırdı.** `Şəxsi kabinet/Məhsullara müraciət` (`1249:55200`) və `Şəxsi kabinet/Vakansiyalar/Müraciətlər` (`589:18331`) eyni naxışdadır (səhifələmə `1 2 3 … 10`, seçib-silmə üst paneli) — fərq yalnız sütunlardadır: vakansiya müraciətində **CV/"Yüklə"** sütunu var, məhsul müraciətində YOXDUR (məhsul müraciət formasında fayl yükləmə sahəsi yoxdur, bax Tapşırıq 5). Seçib-silmə/səhifələmə məntiqi bir ortaq komponentdən paylaşılır.
- **R5 — Moderasiya: kabinetdə yaradılan yeni məhsul/vakansiya DƏRHAL `published` olur** (istifadəçi qərarı). Admin lazım gələrsə mövcud admin alətləri ilə (məhsul üçün artıq var, vakansiya üçün bu addımda əlavə olunur, bax Arxitektura) sonradan `hidden`-ə keçirə bilər.
- **R6 — Premium vakansiya limiti Figma-da ziddiyyətlidir, BU ADDIMDA HƏLL OLUNMUR.** Tarif kartında "3 Vakansiya paylaşmaq" (`47:1693` və bənzərləri), kabinetin öz "Vakansiyalar (Premium tarifdə)" ekranında isə "Premium tariflə 50 vakansiyaya qədər…" (`589:18016`). Bu, spec §13-də artıq Addım 9-a yazılmış açıq sualdır. **Kod həlli:** limit heç vaxt hardcode olunmur, hər yoxlama `tariff_plans.limits.products`/`limits.vacancies`-dən canlı oxunur (admin bu dəyərləri Tariflər admin səhifəsindən dəyişə bilir, Addım 1-dən bəri mövcud) — rəqəm 9-cu addımda dəqiqləşəndə kod dəyişmir.
- **R7 — CV faylı məxfidir** (spec §4: `media.kind(image|pdf|cv)`, `owner_user_id`, `is_private`). İctimai `/media/[...path]` marşrutu (keşlənən, kimlik yoxlamasız) CV üçün işlədilmir — yeni, sessiya+sahiblik yoxlamalı marşrut yazılır (Arxitektura).
- **R8 — Mobil tapşırığı: çatışmayan hal TAPILMADI.** Bu addımın bütün ekranlarının (siyahı, CRUD, müraciət formaları, limit modalı, uğur halı) Figma-da mobil versiyası var (lokal keş, `lastModified: 2026-11-26`) — dizaynerə sual göndərilmədi, tapşırığın "çatışmayan hal" bəndi bununla bağlıdır.

---

## Figma node-ları (lokal keş, `lastModified: 2026-11-26`; canlı API 2026-12-05-də "low" səviyyə rate-limitindədir, ~36 saat gözləmə — plan tam lokal keşdən quruldu, tapşırıq icrasında əvvəlcə `figma:inspect` cəhd edəcək, uğursuz olsa avtomatik keşə keçir)

### Açıq (public) səhifələr

| Ekran | Desktop | Mobil |
|---|---|---|
| Vakansiyalar siyahısı | `220:5569` | `728:22395` |
| Vakansiya daxili | `220:7700` | `731:22877` |
| Vakansiyaya müraciət et (boş) | `229:8262` | `732:23159` |
| Vakansiyaya müraciət et (CV yüklənib) | `235:8976` | `732:23464` |
| Vakansiyaya müraciət et (uğurlu) | `244:9480` | `732:23660` |
| Məhsul daxili (pulsuz tarif, CTA-sız) | `382:11083` | `775:23288` |
| Məhsul daxili (ödənişli tarif, CTA aktiv) | `1245:52149` | `1247:52334` |
| Məhsula müraciət et (forma: Ad*/Soyad*/E-mail*/Telefon*) | `1247:52575` | `1247:53259` |
| Məhsula müraciət et (uğurlu) | `1247:52915` | `1247:53552` |
| Tarif limiti mətni (kart) | `157:2106` "Vakansiya 1/3/Limitsiz", "Məhsul 1/50/200" | `696:19453` |

### Kabinet (sol tərəfdə `405:12083` "İstifadəçi profili / Dashboard" bölməsi)

| Ekran | Desktop | Mobil |
|---|---|---|
| Məhsullar (boş) | `561:17184` | `878:41307` |
| Məhsullar (1 məhsul əlavə edilib) | `563:17634` | `878:41654` |
| Məhsullar (premium tariflə) | `563:18488` | `891:43347` |
| Məhsullar/Yeni məhsul (boş / doldurulmuş) | `563:18020` / `563:18232` | `890:42937` |
| Məhsulu tənzimlə (redaktə) | `563:18826` | `879:41964` / `890:43147` |
| Məhsulu silmək (modal) | `563:19031` | `889:42512` |
| Limit modalı, "Tarifnizi dəyişin" (figma yazım səhvi, kodda "Tarifinizi dəyişin") | `563:17835` | `889:42732` |
| Məhsullar/Müraciətlər cədvəli | `1249:55200` | `1249:55750` / `1249:56173` |
| Müraciətləri seçib silmək (eyni cədvəlin seçim halı) | `1249:53903` | yuxarıdakı mobil cədvəl, seçim halı — tapşırıq icrasında dəqiqləşir |
| Vakansiyalar (boş, 2 variant) | `563:19236` / `563:20365` | `891:43591` / `894:44592` |
| Vakansiyalar (premium tariflə) | `589:18016` | `894:44786` |
| Limit modalı, vakansiya | `604:19412` | `894:44347` — tapşırıq icrasında təsdiqlənir |
| Vakansiyalar/Yeni vakansiya (boş / doldurulmuş) | `563:19658` / `563:20029` | `893:44108` ailəsində — tapşırıq icrasında dəqiq node tapılır |
| Vakansiyalar/Tənzimlə (redaktə) | `563:20558` | yuxarıdakı kimi |
| Vakansiyanı sil (modal) | `588:17557` | yuxarıdakı kimi |
| Vakansiyalar/Müraciətlər cədvəli (dropdown + say) | `589:18331` | `894:45042` |
| Müraciətləri seçib silmək | `604:19644` | `894:45409` |

Dropdown mətni: "Bütün vakasiyalar" (Figma-nın öz yazım səhvi, kodda düzgün "Bütün vakansiyalar" yazılır) + "48 müraciət" say nişanı.

Ölçülər tapşırıq icra olunarkən `npm run figma:inspect -- <node-id>` ilə təsdiqlənir (bu plan quruluş/mətnləri və node-ları yoxladı, piksel ölçülərini yox — adət üzrə).

---

## Arxitektura

**Artıq mövcud olan (YALNIZ təkrar istifadə olunur, dəyişmir, əgər aşağıda əksi deyilməyibsə):**
- `src/lib/auth/index.ts` → `requireFactory(lang)`, `getSessionUser()`.
- `src/features/factory/content-admin.ts` → `MAX_PRODUCT_IMAGES`(6), `MAX_PRODUCT_DESCRIPTION`(400), `CONTENT_STATUSES`, `productFormSchema`/`parseProduct`, `parseTitle`, `moveItem`, `optionalText`/`multiline`/`webUrl` — **bu modul dəyişmir**, YENİ `vacancyFormSchema`/`parseVacancy` (başlıq, şəhər, maaş, valyuta, iş rejimi, bitmə tarixi, "Haqqında 0/700" — Figma `01-figma-analiz.md` §4.9) buraya ƏLAVƏ olunur (admin və özünəxidmət eyni util-i import edir, admin-in hələ qurulmamış vakansiya CRUD-u da bunu istifadə edəcək).
- `src/app/admin/(panel)/factories/[id]/actions.ts` → `addProductImage`/`deleteProductImage`/`moveProductImage` naxışı — özünəxidmət üçün EYNİ naxış təkrarlanır (`requireAdmin()` əvəzinə `requireFactory()` + sahiblik, `factoryId` path-dan yox sessiyadan), admin-in öz action-ları dəyişmir.
- `src/features/media/store.ts` → `saveFile`/`saveImage`/`savePdf`, `src/features/media/upload-body.ts` → `readCapped`/`isSameOrigin`/`uploadBodyLimit` — CV üçün genişlədilir (aşağıda).
- `src/features/contact/spam.ts` → `spamCheck` (honeypot + vaxt), `src/lib/rate-limit.ts` → `consumeAttempt`, `src/lib/client-ip.ts` → `clientIpHash` — vakansiya müraciəti VƏ məhsul müraciəti formalarında EYNİ util-lər import olunur (nüsxələnmir).
- `src/components/cabinet/sidebar.tsx` → "Məhsullar"/"Vakansiyalar" sətirləri `aria-disabled`-dan çıxıb aktiv linkə çevrilir (Tariflər/Statistika "tezliklə" olaraq qalır, Addım 9).
- `src/features/cabinet/notification-keys.ts` → `vacancyApplications` açarı artıq var, birbaşa istifadə olunur (dəyişmir).
- `src/i18n/routes.ts` → `CABINET_SECTIONS`-a `products`/`vacancies` əlavə olunur, eyni `cabinetPath()` naxışı.

**Yeni DB (`drizzle/00NN_...sql` + `schema.ts`):**
```
media.kind                  genişlənir: "image" | "pdf" | "cv"
media.owner_user_id         uuid, references users(id) on delete set null, nullable (yalnız cv üçün doldurulur)
media.is_private            boolean not null default false

applications          id uuid pk, vacancy_id uuid references vacancies(cascade),
                       first_name, last_name, email, phone text not null,
                       cv_media_id uuid references media(id) not null,
                       created_at timestamptz not null default now(), deleted_at timestamptz
product_inquiries     id uuid pk, product_id bigint references products(cascade),
                       factory_id uuid references factories(cascade),   -- denormalizasiya: kabinet sorğusu məhsul→zavod join-i aparmadan birbaşa factory_id ilə filtrlənir
                       first_name, last_name, email, phone text not null,
                       created_at timestamptz not null default now(), deleted_at timestamptz
```
- `applications`/`product_inquiries`: "seçib sil" **soft delete** (`deleted_at`) — vakansiya müraciətlərinin sayı (`stats_daily`, Addım 9) tarixi məlumat kimi qalır, admin audit üçün də faydalıdır; siyahı sorğuları həmişə `deleted_at is null` filtri ilə.
- İndekslər: `applications_vacancy_idx (vacancy_id, created_at desc)`, `product_inquiries_factory_idx (factory_id, created_at desc)`, `product_inquiries_product_idx (product_id)`.
- `media` cədvəlinin mövcud orphan-sweep yoxlamasına (`features/media/sweep.ts`) `applications.cv_media_id` və `product_inquiries`-in YOX (inquiry-də fayl yoxdur) referansı əlavə olunur.

**Yeni modullar:**
- `src/features/media/url.ts` → `MediaKind = "image" | "pdf" | "cv"`, `MAX_CV_BYTES` (200 MB, R1).
- `src/features/media/store.ts` → `saveCv(file, ownerUserId)`: `savePdf` ilə eyni məzmun yoxlaması (`%PDF-`), 200 MB tavan, DB sətrində `kind: "cv"`, `ownerUserId`, `isPrivate: true`.
- `src/app/api/vakansiya/muraciet/route.ts` (POST, sessiyasız, `isSameOrigin` + `spamCheck` + `consumeAttempt` IP-based): tək multipart sorğuda ad/soyad/email/telefon + CV faylı qəbul edir (admin/kabinet media route-unun nüsxəsi deyil — sessiya tələb ETMİR, görünən vakansiyanın `status=published` olduğunu yoxlayır), `saveCv` + `applications` insert, uğurlu olsa `after()` ilə (pref açıqdırsa) email.
- `src/app/api/kabinet/applications/[id]/cv/route.ts` (GET, sessiyalı): `requireFactory()` + müraciətin bağlı olduğu vakansiyanın `factoryId`-sinin sessiyadakı zavodla üst-üstə düşməsi yoxlanır, fayl `Content-Disposition: attachment`, `Cache-Control: private, no-store` ilə ötürülür (ictimai `/media/[...path]`-dən TAM ayrı, həmin marşrut dəyişmir).
- `src/features/cabinet/limits.ts`: `checkProductLimit(factoryId)`, `checkVacancyLimit(factoryId)` — `factories.tariffCode` → `tariff_plans.limits` oxuyur, cari aktiv (silinməmiş) say ilə müqayisə edir, `{ ok: true } | { ok: false, limit: number }` qaytarır (R6: limit ƏDƏDİ heç vaxt kodda yazılmır).
- `src/features/cabinet/products.ts`, `.../vacancies.ts`: `getMyProducts`, `saveMyProduct`, `deleteMyProduct` (+ şəkil əlavələri), `getMyVacancies`, `saveMyVacancy`, `deleteMyVacancy` — admin-in eyni sorğu NAXIŞI, sahiblik sessiyadan.
- `src/features/cabinet/applications.ts`: `getVacancyApplications(factoryId, vacancyId|null, page)`, `deleteApplications(factoryId, ids[])` (sahiblik yoxlamalı, soft delete).
- `src/features/cabinet/product-inquiries.ts`: eyni naxış, `getProductInquiries(factoryId, page)`, `deleteProductInquiries(factoryId, ids[])`.
- `src/features/products/inquiry.ts`: məhsul müraciəti forması üçün zod sxemi + `submitProductInquiry` Server Action (spam/rate-limit, status yoxlaması: zavod ödənişli tarifdədirsə).
- `src/components/cabinet/applications-table.tsx`: vakansiya müraciətləri VƏ məhsul müraciətləri ÜÇÜN ORTAQ cədvəl komponenti (seçib-sil checkbox-ları, səhifələmə, `columns` prop ilə CV sütununun olub-olmaması fərqləndirilir — R4).

**Routing (`src/i18n/routes.ts`):** `CABINET_SECTIONS`-a `products: {az:"mehsullar", en:"products", ru:"produkciya"}`, `vacancies: {az:"vakansiyalar", en:"vacancies", ru:"vakansii"}` əlavə olunur. Vakansiya müraciətləri alt-səhifəsi: `/kabinet/vakansiyalar/muracietler` (hamısı) və `/kabinet/vakansiyalar/{id}/muracietler` (dropdown filtri, spec §5 cədvəlindəki naxış) — dropdown sadə `<a>` linki (JS-siz işləyir, layihə qaydası). Məhsul müraciətləri: `/kabinet/mehsullar/muracietler` (tək səhifə, filtrsiz).

**Açıq vakansiya marşrutu:** `staticRoutes.vacancies` (`/vakansiyalar`) artıq var (`vacancy-card.tsx`-dəki `href("vacancies", lang, v.slug)` bunu gözləyir) — bu addım `src/app/[lang]/(site)/vacancies/` (və ya mövcud `(site)` qrupuna uyğun qovluq adı) altında siyahı + `[slug]` daxili səhifəni qurur.

**Məhsul səhifəsi v2:** `src/components/factory/products.tsx`-dəki `ProductView` komponentinə CTA bloku əlavə olunur (`factory.tariffCode !== "standart"` yoxlaması ilə aktiv/deaktiv), müraciət forması isə AYRI marşrutda (`.../mehsullar/{code}/muraciet`, spec-in URL cədvəlində yoxdur, Figma-dakı ayrı frame-ə uyğun yeni sub-route) — `ProductView`-un özü dəyişmir, yalnız CTA əlavə olunur.

---

## Ümumi qaydalar

- **UI Figma-dan:** ölçülər `npm run figma:inspect -- <node-id>` ilə (uğursuz olsa avtomatik lokal keşə keçir, R8 qeydi), gözlə ölçülmür.
- **Prioritet funksionallıq və sürətdir.** Açıq vakansiya/məhsul səhifələri ictimai olduğu üçün `visual:check`/`perf:js` əhatəsinə düşür (bu addımın sonunda `desktop/product`/`mobile/product` hədəfləri YAŞILA düşməlidir — köhnə borc, bax `08-davam-et.md` §6).
- **Sahiblik yoxlaması hər action/route-da məcburidir:** `factoryId`/`vacancyId`/`productId` heç vaxt client-dən etibarlı sayılmır, həmişə sessiyadakı zavodla çarpaz yoxlanır.
- **Tarif limiti SERVERDƏ yoxlanır** (Server Action daxilində, tranzaksiya ilə) — UI-dakı limit mətni yalnız göstərici, qərar vermir.
- **Rate limit/spam:** açıq vakansiya müraciəti VƏ məhsul müraciəti formaları `contact` modulundaki honeypot+vaxt+IP-based `consumeAttempt` naxışını təkrarlayır (ayrı instansiya, ayrı açar prefiksi).
- **CV məxfiliyi:** CV faylı `is_private`, yalnız sahib zavod (sessiya) və admin görə bilər; ictimai `/media/` marşrutundan HEÇ VAXT açılmır.
- **Token qaydası:** rəng/text style yalnız `tokens.css`-dən. **Linklər:** adi `<a>`, `next/link` yox.
- **Testlər:** TDD, `typecheck && lint && test:unit`, `build` + `playwright test` (3100 — əvvəlcə `lsof -ti:3100` yoxla/bağla, tapılan PID `kill -9`).
- **Commit:** Azərbaycanca, sonda `Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>`.

---

## Tapşırıqlar

### Tapşırıq 1 — DB sxemi + limit/sahiblik/CV infrastrukturu
- Migration: `media.kind` genişlənməsi + `owner_user_id`/`is_private`; `applications`, `product_inquiries` cədvəlləri.
- `features/media/url.ts`/`store.ts`: `MediaKind="cv"`, `MAX_CV_BYTES`, `saveCv`.
- `src/app/api/vakansiya/muraciet/route.ts` (sessiyasız, CV yükləmə + `applications` insert, spam/rate-limit) — BU TAPŞIRIQDA yalnız API, UI Tapşırıq 4-də.
- `src/app/api/kabinet/applications/[id]/cv/route.ts` (sessiyalı, yükləmə).
- `features/cabinet/limits.ts`, `features/cabinet/applications.ts`, `features/cabinet/product-inquiries.ts`.
- Unit testlər: limit hesablama (products/vacancies, sərhəd dəyərləri), sahiblik yoxlaması, CV tip/ölçü rədd halları, soft-delete filtri.

### Tapşırıq 2 — Kabinetdə Məhsullar CRUD + limit modalı
- Sidebar-da "Məhsullar" aktivləşir (`563:17634`/`561:17184` ilə piksel-piksel).
- `/kabinet/mehsullar`: siyahı, "Məhsul əlavə edin" → `/kabinet/mehsullar/yeni` (`563:18020`), redaktə (`563:18826`), silmə modalı (`563:19031`).
- Yaratmadan əvvəl `checkProductLimit` → aşılırsa limit modalı (`563:17835`, mətn Figma-dan dəqiq).
- Şəkillər (max 6): admin-in `addProductImage`/`deleteProductImage`/`moveProductImage` naxışı, sahiblik sessiyadan.
- Mobil: `878:41307`/`878:41654`/`891:43347`/`890:42937`/`879:41964`/`889:42512`/`889:42732`.
- e2e: CRUD axını, limit aşımı modalı, şəkil sırası.

### Tapşırıq 3 — Kabinetdə Vakansiyalar CRUD + Müraciətlər (CV yüklə/seçib-sil/səhifələmə, dropdown)
- `content-admin.ts`-ə `vacancyFormSchema`/`parseVacancy` əlavə olunur.
- Sidebar-da "Vakansiyalar" aktivləşir. `/kabinet/vakansiyalar`: siyahı (`563:19236`/`589:18016`), yeni (`563:19658`/`563:20029`), tənzimlə (`563:20558`), sil modalı (`588:17557`), limit modalı (`604:19412`).
- `/kabinet/vakansiyalar/muracietler` + `/kabinet/vakansiyalar/{id}/muracietler`: dropdown (default "Bütün vakansiyalar" + hər vakansiyanın yanında say), `ApplicationsTable` (CV sütunu ilə) — yüklə (`/api/kabinet/applications/[id]/cv`), seçib-sil, səhifələmə (`589:18331`/`604:19644`).
- Mobil: `891:43591`/`894:44592`/`894:44786`/`894:45042`/`894:45409` + Tapşırıq icrasında tapılacaq Yeni/Tənzimlə/Sil mobil node-ları (R8 qeydi — "çatışmayan" deyil, sadəcə node adı dəqiqləşir).
- e2e: CRUD, limit aşımı, müraciətlər cədvəli (dropdown filtri, seçib-sil, səhifələmə).

### Tapşırıq 4 — Açıq vakansiya səhifələri + CV müraciəti
- `/vakansiyalar` (siyahı, filtrsiz — spec-də filtr göstərilmir) + `/vakansiyalar/{slug}` (daxili, `220:5569`/`220:7700`).
- Müraciət modalı (`229:8262` boş → `235:8976` CV yüklənib → `244:9480` uğurlu), Tapşırıq 1-dəki `/api/vakansiya/muraciet` route-unu çağırır.
- Email bildirişi: `after()` ilə, YALNIZ `notification_prefs.vacancyApplications` açıqdırsa, CV linki (yox attachment, R1) ilə.
- Mobil: `728:22395`/`731:22877`/`732:23159`/`732:23464`/`732:23660`.
- e2e: müraciət axını (boş→CV→uğur), spam/rate-limit rədd halı, bağlı/bitmiş vakansiyaya müraciət edilə bilməməsi.

### Tapşırıq 5 — Məhsul səhifəsi v2 (Müraciət et) + kabinetdə Məhsullar/Müraciətlər
- `ProductView`: ödənişli tarif → aktiv "Müraciət et" (`1245:52149`) → `.../muraciet` (forma `1247:52575`/`1247:53259`, 4 sahə: Ad/Soyad/E-mail/Telefon) → uğur (`1247:52915`/`1247:53552`); pulsuz tarif → deaktiv düymə + `/tarifler` keçidi, HƏR ziyarətçiyə görünür (R2).
- `submitProductInquiry`: spam/rate-limit, `product_inquiries` insert, email YOX (R3).
- Kabinetdə Məhsullar iki alt-bölmə: "Məhsullar" / "Müraciətlər" (`/kabinet/mehsullar/muracietler`, `1249:55200`/`1249:53903`) — `ApplicationsTable`-ın CV-siz variantı (məhsul kodu→link sütunu ilə).
- Bu tapşırıqdan sonra `visual:check`-in `desktop/product`/`mobile/product` hədəfləri yenidən yoxlanır (əvvəlki addımlardan qalan FAIL-in bağlanma şərti).
- e2e: aktiv/deaktiv CTA halları, müraciət axını, kabinet cədvəli.

### Tapşırıq 6 — Figma son yoxlaması, tam reqressiya, perf, final review
- `npm run figma:inspect` ilə hər yeni ekranın piksel ölçüləri (xüsusən limit modalı, dropdown, cədvəl sütun enləri).
- `npm run visual:check` (bütün yeni + köhnə `product` hədəfləri), `npm run perf:js` (yeni səhifələr `/vakansiyalar`, `/fabrik/.../muraciet` daxil), `typecheck && lint && test:unit`, tam `npx playwright test`.
- Final whole-branch review (opus, `main..HEAD`) + bir düzəliş dalğası.
- Qalan: istifadəçidən push/PR icazəsi.

#### Tapşırıq 6-nın nəticəsi

- **E2E yazılarkən tapılan səhv (`public-applications.spec.ts`):** vakansiyaya müraciət modalında "Ad"/"Soyad" sahələri tapılmırdı. Səbəb: Playwright-ın `getByLabel` metodu `<label>`-in XAM mətnini yoxlayır (məcburi sahə `*` işarəsi daxil, `aria-hidden` olsa belə) — `exact:true` "Ad"/"Soyad" üçün heç vaxt uyğun gəlmirdi. Həll: testdə `getByRole("textbox", {name, exact:true})`-a keçildi (düzgün accessible-name hesablamasından istifadə edir) və submit düyməsi dialoqa görə məhdudlaşdırıldı (modal açılanda eyni adlı 2 düymə olur — tətikləyici + forma submit). Bundan sonra anti-bot 3.1 saniyəlik gözləmə əlavə olundu (`MIN_FILL_MS`, digər formalardakı kimi).
- **Figma piksel səhvi (desktop `product`, 478.91px fərq):** məhsul səhifəsindəki "Müraciət et"/deaktiv düymə bloku `lg:col-span-2` ilə TAM ENƏ yayılmışdı, amma Figma-nın öz node-u (`388:11510`) göstərir ki, bu blok İNFO SÜTUNUNUN DAXİLİNDƏ olmalıdır (qalereya ilə yanaşı, 427px enində) — "tam en genişlikdə" şərhi (əvvəlki tapşırıqda yazılmış) səhv fərziyyə imiş. Düzəldildi: CTA bloku info sütununun son elementi edildi (`lg:col-span-2` silindi). Bundan əlavə, deaktiv düymənin Figma-dakı "Lock" ikonu yox idi (mətn tək-başına mərkəzləşdirilmişdi) — bu, 12.41px-lik əlavə fərqə səbəb olurdu. `public/icons/lock.svg` əlavə olundu (Figma-nın vektor node-u lokal keşdə həll olunmur, `arrow-left` ilə eyni qayda: eyni ikon ailəsindən əl ilə çəkildi, rəng `#B5B7C4`/gray-300 Figma-dakı mətn rənginə uyğun). Mobildə əlavə 6px fərq var idi (Figma-nın öz "info sütunu→CTA" gap-i 16px, "kod→ad→təsvir" daxili gap-i isə 10px — fərqli dəyərlər; masaüstündə hər ikisi təsadüfən 24-dür) — `mt-1.5 lg:mt-0` ilə düzəldildi. Nəticə: desktop/mobile `product` hədəflərinin fərqi 478.91px/12.41px-dən 96px/1.22px-ə düşdü.
  - **Qalan 96px (desktop) və 1.22px (mobil) Addım 8-ə aid DEYİL:** fixture-un təsvir mətni (`LOREM_PRODUCT`, `scripts/seed/figma-factory-data.ts`) Figma-nın DESKTOP node-undakı (168px, 7 sətir) istinad mətnindən bir cümlə uzundur, amma Figma-nın MOBİL node-u (`775:23613`) elə HƏMİN uzun mətni göstərir (408px, saytla dəqiq uyğundur) — bu, Figma faylının öz masaüstü/mobil kadrları arasındakı uyğunsuzluğudur (fixture mətni dəyişməyib, bu branch-də toxunulmayıb). Qalan 1.22px isə "Müraciət üçün" sözünün Chrome vs Figma mətn render fərqidir (subpiksel hərf enliyi) — CSS ilə düzəldilə bilməz. Hər ikisi sənədləşdirilib, istifadəçiyə bildirilir.
- **Final whole-branch review (`main..HEAD`, 8 istiqamətli axtarış + hər tapıntı üçün ayrıca doğrulama):** 10 tapıntı təsdiqləndi, 8-i düzəldildi:
  - **Vacib — özünəxidmət əməliyyatları məcburi şifrə dəyişməni keçə bilirdi:** `vacancy-actions.ts`/`product-actions.ts`/`application-actions.ts`/`product-inquiry-actions.ts` hər biri öz `myFactoryId()`-ni təkrarlayırdı, `requireFactory()`-nin `mustChangePassword` yoxlamasını çağırmırdı. Bir ortaq `myFactoryId()` (`features/cabinet/queries.ts`) yaradıldı, bu yoxlamanı əlavə edir, 4 fayl ona keçdi.
  - **Vacib — silinmiş müraciətlərin CV-si heç vaxt təmizlənmirdi:** `sweep.ts`-in `unreferenced()` yoxlaması `applications.deleted_at`-ı yoxlamırdı — zavod müraciəti "silsə" belə CV faylı məxfilik niyyətinə zidd olaraq diskdə əbədi qalırdı (admin-in CV marşrutunda da eyni çatışmazlıq var idi, hər ikisi düzəldildi).
  - **Vacib — vakansiya silinərkən CV yükləməsi davam edirsə, 500 xətası:** böyük CV yüklənərkən zavod sahibi vakansiyanı silsə, `applications` insert-i FK xətası ilə tutulmamış şəkildə çökürdü, yeni yazılmış CV "yetim" qalırdı. `try/catch` əlavə olundu, uğursuz olanda CV dərhal təmizlənir (24 saat gözləmədən) və istifadəçiyə "vakansiya artıq mövcud deyil" cavabı qaytarılır.
  - **Vacib — "tooLong" xəta açarı yox idi (hər iki forma):** vakansiya müraciəti forması çox uzun ad/email üçün HEÇ bir xəta göstərmirdi (səssiz uğursuzluq); məhsul müraciəti forması isə xam zod kodunu (məs. "tooLong") birbaşa, tərcüməsiz göstərirdi. Hər iki lüğətə (3 dil) "tooLong" açarı əlavə olundu, hər iki komponentdə düzgün whitelist/tərcümə tətbiq olundu.
  - **Vacib — mövcud olmayan şəhər ID-si vakansiya saxlanmasında 500 xətası verirdi:** `cityId` FK-sı yoxlanmırdı (admin profil formasındakı `missingDictRefs` naxışı təkrarlanmamışdı). `cityExists()` əlavə olundu, saxlamadan əvvəl yoxlanır.
  - **Vacib — anti-spam vaxt yoxlaması (vakansiya müraciəti modalı) səhv idi:** server "notReady" qaytaranda `startedAt` düzəldilmirdi (yan komponent `product-inquiry-modal.tsx`/`contact-form.tsx`-də bu düzgün idi) — nadir hallarda real istifadəçinin təkrar cəhdi bot kimi (səssiz) rədd edilə bilərdi. Düzəldildi.
  - **Kiçik — tarif yoxlaması iki yerdə təkrarlanırdı:** `tariffCode !== "standart"` həm `products.tsx`-də, həm `inquiry-actions.ts`-də ayrı-ayrı yazılmışdı. `isPaidTariff()` (`features/catalog/types.ts`) çıxarıldı, hər iki yerdə istifadə olunur.
  - **Vacib (qaydalara görə) — `az.ts` lüğətində ingiliscə mətn var idi:** `cvDragDrop`/`cvBrowse` açarları `en.ts`-dən səhv kopyalanmış İngiliscə mətn daşıyırdı ("Drag and drop or"/"browse"). Azərbaycan dilinə çevrildi ("Faylı bura sürüşdürün və ya"/"seçin").
  - **Düzəldilməyib (sənədləşdirildi, bu dalğaya daxil deyil):** (1) CV yükləməsi 3-4 dəfə tam yaddaşda buferlənir (axan/stream yoxdur) — 200MB limitlə, ictimai marşrutda, OOM riski var; stream-ə keçid daha böyük refaktorinq tələb edir. (2) Kabinet mətnlərindəki tarif limiti rəqəmləri (`limitNote`/`limitModalText`) statik yazılıb, amma `tariff_plans.limits` admin tərəfindən dəyişdirilə bilir (R6-nın davamı, Addım 9-a aid məzmun qərarı).
- **Nəticələr:** `typecheck && lint`: təmiz. Unit: **305/305**. Tam `npx playwright test`: **323/323** (fix dalğasından sonra təkrar). `perf:js` (`/`, `/kataloq`, `/elaqe`, `/vakansiyalar`, `/fabrik/.../media`/`mehsullar`/`mehsullar/<kod>`, `/vakansiyalar/<slug>`, həm 1440 həm 320 en) — hamısı ≤ 150 000 B (ən böyüyü 141 920 B, ana səhifə; `/vakansiyalar` 137 149 B). `visual:check`: yuxarıdakı 2 bənddən başqa (Addım 8-ə aid olmayan, sənədləşdirilmiş) bütün hədəflər yaşıldır.
- **Qalıb:** istifadəçidən push/PR icazəsi (`github.com/Quliyeva1o/zavodaz/pull/new/addim-8-kabinet-mehsul-vakansiya`).
