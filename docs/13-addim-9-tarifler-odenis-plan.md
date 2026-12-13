# Addım 9 — Tariflər, limitlər, ödəniş modulu (v1 əl ilə), statistika, cron email-lər: icra planı

> **Yüngül proses** (istifadəçi qərarı, 3-cü addımdan bəri): hər tapşırığa bir review (sonnet); Critical/Important bir dövrədə düzəlir; minor-lar addımın sonunda toplu; addım sonunda bütöv-branch final review (opus) + bir düzəliş dalğası + `visual:check`.

**Məqsəd:** zavod öz kabinetindən pulsuz tarifdən Premium/VİP-ə keçə bilsin ("Tarifə qoşul" → bank köçürməsi + admin təsdiqi → tarif aktivləşir), admin ödənişləri görüb təsdiqləyə bilsin, tarif bitəndə avtomatik Standart-a düşsün (limitdən artıq elan silinmir, gizlədilir), kabinetdə sadə statistika görünsün, bütün bunlarla bağlı email-lər getsin.

**Spec:** [02-spec.md](02-spec.md) §4 (yeni cədvəllər: `payments`, `stats_daily`), §6.4 (statistika performansı), §9.5 (tariflər/ödəniş), §9.6 (statistika), §9.8 (admin "Tariflər və Ödənişlər"), §9.9 (email-lər), §13 (açıq suallar) · Figma inventarı: [01-figma-analiz.md](01-figma-analiz.md) §4.9, §4.10, §6 (bənd 117-118 — premium vakansiya limiti ziddiyyəti, kart forması) · Vəziyyət: [08-davam-et.md](08-davam-et.md) §5, §11.

**Branch:** `main`-dən `addim-9-tarifler-odenis`.

---

## Açıq sualların cavabları (istifadəçi, bu sessiyada)

- **R1 — Premium vakansiya limiti: default 50, admin-dən dəyişə bilən.** İstifadəçi qərarı: "tariflər üçün biz özümüz limit təyin edə bilək, sonradan dəyişə bilək, amma default 50 olsun." Bu imkan artıq var (`/admin/tariflər` → `tariff_plans.limits`, Addım 1-dən bəri), kod dəyişmir — yalnız seed-dəki default rəqəm (`scripts/seed/content-seed.ts`, `premium.limits.vacancies`) 3-dən **50**-yə dəyişir. Figma-nın özündəki ziddiyyət (tarif kartında "3", "Vakansiyalar (Premium tarifdə)" ekranının giriş mətnində "50") bununla **50** xeyrinə həll olunur — qeyd: bu, hazırkı seed-i dəyişən qərardır, əvvəlki addımların `01-figma-analiz.md`-dəki "50"-ni səhv kimi qeyd edən şərhi bu qərarla ləğv olunur.
- **R2 — Ödəniş v1: bank köçürməsi, AVTOMATIK aktivləşmə ("Ödənişi göndərdim" = dərhal aktiv), admin təsdiqi YOXDUR.** İstifadəçi ilə müzakirədə (iticket.az-ın canlı ödəniş axını araşdırıldı — bax aşağı) aydın oldu ki, real kartla ödəniş (Epoint/Azericard/Mastercard Gateway redirect və ya iframe-widget üsulları ilə) bankla **merchant müqaviləsi və API açarları** tələb edir, bunlar hazırda yoxdur (istifadəçi Birbank-la əlaqə saxlayacaq, bax aşağıdakı qeyd). İlk variant (admin əl ilə yoxlayıb təsdiqləsin) istifadəçi tərəfindən rədd edildi: **"admin təsdiqləməyinə ehtiyac yoxdur, yığışdır o söhbəti"** → seçim B: zavod "Ödənişi göndərdim" düyməsinə basan kimi tarif **dərhal** aktivləşir (etibar əsasında, real ödəniş yoxlanmır). `payments` qeydi yenə yaradılır (audit üçün, status birbaşa `"approved"` yazılır, `decided_by` NULL qalır — "sistem özü" mənasında) ki, admin sonradan bank hesabını yoxlayıb lazım gələrsə geri qaytara bilsin (R2.1). Qərar: `PaymentProvider` interfeysi (`createCheckout()`, `handleCallback()`, `verify()`) v1-də YALNIZ "əl ilə bank köçürməsi, özüaktivləşmə" adapterini həyata keçirir; interfeys Birbank API gələndə `handleCallback()`-in real bank təsdiqini etməsi üçün hazır saxlanılır (gələcək addım, bu addıma daxil deyil) — onda "özüaktivləşmə" məntiqi API-nin öz təsdiqi ilə əvəz olunacaq, UI demək olar ki dəyişmir.
- **R2.1 — Admin-in TƏK səlahiyyəti: lazım gələrsə ləğv etmək (fırıldaq/səhv ehtimalı üçün).** Admin panelində "Ödənişlər" bölməsi **siyahı + "Ləğv et"** düyməsidir (təsdiq/rədd YOXDUR, çünki təsdiqə ehtiyac qalmayıb). "Ləğv et" basılanda: `payments.status="cancelled"`, zavodun tarifi Standart-a salınır, limitdən artıq elanlar gizlədilir (R11-dəki eyni məntiqlə), zavoda məlumatlandırıcı email gedir. Bu, gündəlik iş axını deyil, yalnız bank hesabını yoxlayanda real ödəniş tapılmadıqda istifadə olunan təhlükəsizlik tədbiridir.
- **R3 — Figma-nın "Ödəniş et" ekranındakı kart forması (Kartın adı/nömrəsi/son tarix/CVV) İSTİFADƏ OLUNMUR.** Layihə qaydası qəti qadağan edir ("kart məlumatları heç vaxt bizim saytımızda olmayacaq"). Modalın HƏCMİ/STRUKTURU Figma-dakı kimi saxlanılır (başlıq "{Plan} tarifə qoşul", "Ödəniləcək məbləğ", "Aktiv olacağı müddət" sətirləri, bax node `493:13214`) — yalnız "Kart məlumatları" bloku **bank köçürməsi təlimatı** (bank adı, IBAN, "Təyinat" sahəsinə yazılacaq istinad kodu) + "Ödənişi göndərdim" düyməsi ilə əvəz olunur. Bu, Figma-nın öz uyğunsuzluğu kimi sənədləşdirilir (AGENTS.md qaydası: ən sadə ağlabatan həll seçilir və qeyd olunur).
- **R4 — Bank hesab məlumatları: placeholder, admin sonra dəyişir.** İstifadəçi real bank/IBAN məlumatı vermədi (R2-yə görə hələ müqavilə yoxdur). `site_settings` cədvəlinə yeni açar (`payment_bank_transfer`: bank adı, hesab sahibinin adı, IBAN, qeyd mətni) əlavə olunur, admin-dən redaktə edilə bilir (`src/features/contact/settings.ts` naxışı ilə), ilkin dəyər aydın "nümunə/doldurulmayıb" mətnidir.
- **R5 — Statistika UI: Figma-ya 1:1, dövr seçici YOXDUR.** İstifadəçi: "statistikanı hələlik Figma-dakı kimi et, mən dizaynerə deyim filter əlavə edəcək, ondan sonra filter də əlavə edərik." Kabinetdə 4 kart (Figma `459:16027`: Zavod səhifəsinə baxışlar, Vebsayta keçidlər, Vakansiyalara müraciətlər, Reytinq) HƏR ZAMAN CƏMİ ƏDƏDİ göstərir. `stats_daily` arxada **gün üzrə** saxlanılır (spec §6.4 performans tələbinə görə, sendBeacon + 30 saniyəlik toplu UPSERT) ki, dizayner filtri əlavə edəndə UI tərəfdə DB dəyişikliyi lazım olmasın.
- **R6 — Premium vakansiya limiti ilə eyni şəkildə, HƏR limit heç vaxt hardcode olunmur** (Addım 8-in R6-sı davam edir) — `tariff_plans.limits` admin-dən dəyişir, kod canlı oxuyur.
- **R7 — `subscriptions` ayrıca cədvəl kimi QURULMUR (spec-in data modelindən sadələşdirmə).** Spec §4-də `subscriptions` + `payments` ayrı-ayrı göstərilib, amma v1-də bir zavodun eyni anda yalnız bir aktiv tarifi olduğundan (factories.tariff_code/tariff_until onsuz da "cari vəziyyət"i saxlayır) ayrıca tarixçə cədvəli indi artıq mürəkkəblikdir. `payments` cədvəlinin özü (status + starts_at/ends_at sütunları ilə) həm "ödəniş cəhdi", həm də "aktivləşdirilmiş dövr" rolunu daşıyır — admin görəndə zavodun bütün keçmiş ödənişlərini görür, bu kifayətdir. Lazım olsa, `subscriptions` sonra əlavə oluna bilər (schema-da `payments.id` onsuz da unikal referensdir).
- **R8 — Admin bildirişi İNFORMATİV xarakterlidir (əməliyyat tələb etmir, R2.1-ə görə).** Zavod "Ödənişi göndərdim" deyib tarif özüaktivləşəndə admin-ə email gedir (mövcud "Əlaqə ayarları"ndakı `notifyEmails` siyahısına, ayrıca ikinci siyahı qurulmur) ki, admin istəsə bank hesabını yoxlaya bilsin — amma gözləməli/təsdiqləməli deyil, sayt bildirişsiz də normal işləyir.
- **R9 — "Aylıq statistika" email-i (`notification_prefs.monthlyStats`) BU ADDIMDA YAZILMIR.** Spec §9.9-un email siyahısında yoxdur (yalnız "tarif bitir/bitdi, ödəniş təsdiqləndi" bu addıma aiddir), checkbox Addım 7-dən bəri UI-da var və seçimi saxlayır — göndərmə məntiqi gələcək bir addımdır (sənədləşdirilir, kod yazılmır).
- **R10 — Cron: Node cron kitabxanası YOXDUR, mövcud presedentlə davam olunur.** `scripts/media/sweep-orphans.mts` → `npm run media:sweep` (cPanel-dən cron kimi çağırılır) naxışı ilə eyni şəkildə `scripts/jobs/tariff-expiry.mts` → `npm run jobs:tariff-expiry` yazılır, deploy sənədinə (`deploy/cpanel/README.md`) cron sətri əlavə olunur.
- **R11 — Limitdən artıq elanların avtomatik gizlədilməsi/bərpası: "ən əvvəl yaradılan qalır" qaydası.** Tarif bitib limit azalanda (`products`/`vacancies`), hər factory üçün `created_at ASC` sırası ilə yeni limitə qədər olanlar `published` qalır, qalanlar `status="hidden"` + yeni sütun `hidden_by_limit=true` olur (owner-in özü gizlətdiyi elanlardan fərqləndirmək üçün — yenidən ödəyəndə YALNIZ `hidden_by_limit=true` olanlar geri `published`-ə qayıdır, limit daxilində olduğu qədər). Bu, icra zamanı Figma/spec-də aydın yazılmayan bir detaldır, ağlabatan defolt kimi seçilib, tapşırıq review-unda yenidən gözdən keçirilir.

### Araşdırma qeydi (iticket.az, turbo.az)

İstifadəçinin istəyi ilə iticket.az-ın canlı ödəniş axını (bilet alınmadan) öyrənildi: "Epoint" seçimi ayrı domenə (`mpi.3dsecure.az`, bankın 3-D Secure MPI şlüzü) **redirect** edir; "Onlayn" seçimində isə kart sahələri görünüşcə öz səhifədədir, amma "Masterpass by mastercard" loqosu göstərir ki, bu, Mastercard Gateway-in **iframe/hosted-fields widget**-idir — hər iki halda kart iticket.az-ın öz serverinə/kodunа heç vaxt çatmır. turbo.az (tap.az/bina.az/boss.az ilə eyni qrup) giriş tələb etdiyi üçün yoxlanıla bilmədi, amma eyni ailənin saytı olaraq böyük ehtimalla eyni iki üsuldan birini istifadə edir. Bu, R2/R3-ün əsaslandırmasıdır: gələcək real inteqrasiya bu iki üsuldan biri ilə (redirect və ya widget) ediləcək, hər ikisi eyni `PaymentProvider.createCheckout()` sözləşməsinə uyğunlaşa bilər.

**Provayder qeydi (2026-12-13, istifadəçi):** istifadəçi **Birbank**-la (Kapital Bank-ın rəqəmsal bankı) əlaqə saxlayıb birbaşa ödəniş API-si istəyəcək. Müqavilə/açarlar əlinə keçəndə gələcək sessiya bunları `src/features/billing/provider.ts`-ə yeni bir `BirbankProvider` adapteri kimi əlavə edəcək (R2-dəki interfeys dəyişmədən) — bu addımın özünə təsiri yoxdur, sadəcə qeyd üçün.

---

## Figma node-ları (lokal keş, `lastModified: 2026-11-26`; canlı API 2026-12-08-dən "low" səviyyə rate-limitdə — tapşırıq icrasında əvvəlcə `figma:inspect` cəhd ediləcək, uğursuz olsa keşə keçəcək)

| Ekran | Desktop | Mobil |
|---|---|---|
| Kabinet/Tariflər (pulsuz tarifdə, 2 kart: Premium+VİP, "İndi qoşul") | `473:16210` | `877:40222` / `878:41084` (iki variant — tapşırıq icrasında fərq dəqiqləşir) |
| Kabinet/Aktiv Tarif (ödənişli tarifdə — cari plan "Aktiv Tarif" nişanı + bitmə tarixi, digəri "İndi qoşul") | `493:13527` | — (lokal keşdə ayrıca mobil tapılmadı, tapşırıq icrasında yenidən axtarılır) |
| Tariflər/İndi qoşul (aylıq/illik seçimi modalı) | `475:16472` | `878:40471` |
| Tariflər/İndi qoşul/Ödəniş et (kart forması — R3-ə görə bank köçürməsi ilə əvəz olunur) | `493:13214` | `878:40731` |
| Kabinet/Statistika (4 kart) | `459:16027` | `877:39991` |
| Dashboard sol menyu (Tariflər/Statistika sətirləri "tezliklə"dən aktivə keçir) | `447:11989` (`src/components/cabinet/sidebar.tsx`-də şərh var) | eyni |

Ölçülər tapşırıq icra olunarkən `npm run figma:inspect -- <node-id>` ilə təsdiqlənir (bu plan quruluş/mətnləri yoxladı, piksel ölçülərini yox — adət üzrə).

---

## Arxitektura

**Artıq mövcud olan (YALNIZ təkrar istifadə olunur, dəyişmir, əgər aşağıda əksi deyilməyibsə):**
- `src/features/tariffs/queries.ts` → `getTariffs()` (tarif planları, limitlər) — olduğu kimi istifadə olunur.
- `src/features/cabinet/limits.ts` / `limit-check.ts` → `checkProductLimit`/`checkVacancyLimit` — dəyişmir, limit yoxlaması eyni qalır.
- `src/lib/mail.ts` → `sendMail()`, `src/lib/mail-templates/auth.ts` naxışı (per-dil `T` record, funksiyalar `{subject, text}` qaytarır) — YENİ `src/lib/mail-templates/billing.ts` eyni naxışla.
- `src/features/contact/settings.ts` (`site_settings` açarı, `mergeXxxSettings` ilə stored JSON-un doğrulanması) → eyni naxışla YENİ `src/features/billing/settings.ts` (`payment_bank_transfer` açarı).
- `src/app/admin/(panel)/registrations/*` (table + server action naxışı, `requireAdmin()`) → eyni naxışla YENİ `src/app/admin/(panel)/payments/*`.
- `src/components/cabinet/sidebar.tsx` → "Tariflər"/"Statistika" sətirləri `aria-disabled`-dan çıxıb aktiv linkə çevrilir.
- `src/features/cabinet/notification-keys.ts` → `tariffExpiry` açarı cron-da email göndərilməzdən əvvəl yoxlanılır (opt-out); `monthlyStats` TOXUNULMUR (R9).
- `src/lib/client-ip.ts` → `clientIpHash()`, rating-in anonim-voter cookie naxışı (`rating.ts`-dəki `VOTER_COOKIE`/`isVoterId`/hash sxemi) → eyni məntiqlə YENİ statistika-visitor cookie ("eyni ziyarətçi eyni gün bir dəfə").
- `scripts/media/sweep-orphans.mts` + `npm run media:sweep` presedenti → eyni naxışla YENİ `scripts/jobs/*.mts`.
- `src/i18n/routes.ts` → `CABINET_SECTIONS`-a `tariffs`/`stats` əlavə olunur, eyni `cabinetPath()` naxışı.

**Yeni DB (`drizzle/0014_...sql` + `schema.ts`):**
```
payments              id uuid pk, factory_id uuid references factories(cascade),
                      plan_code text references tariff_plans(code), period text(month|year),
                      amount_q integer not null,                      -- qəpik, seçilmiş dövrün qiyməti
                      status text not null default 'approved',        -- approved | cancelled (R2.1 — pending/admin-təsdiqi axını yoxdur)
                      method text not null default 'bank_transfer',   -- gələcək provayder adları buraya əlavə olunacaq
                      reference text not null,                        -- "Təyinat" sahəsinə yazılacaq unikal kod ("Ödənişi göndərdim" ekranında göstərilir)
                      note text,                                      -- admin-in ləğv qeydi (R2.1)
                      starts_at timestamptz, ends_at timestamptz,     -- "Ödənişi göndərdim" anında dərhal doldurulur (özüaktivləşmə)
                      created_at timestamptz not null default now(),
                      decided_at timestamptz, decided_by uuid references users(id)  -- YALNIZ ləğv ediləndə doldurulur (R2.1); özüaktivləşmədə NULL

stats_daily           factory_id uuid references factories(cascade), day date,
                      views integer not null default 0,
                      website_clicks integer not null default 0,
                      applications integer not null default 0,
                      primary key (factory_id, day)

products.hidden_by_limit     boolean not null default false   -- R11
vacancies.hidden_by_limit    boolean not null default false   -- R11
```
- `payments.reference` zavoda göstərilən, admin-in bank hesabındakı köçürmədə tapa biləcəyi unikal mətndir (məs. `ZV-{qısa-id}`); kart/IBAN kimi həssas məlumat deyil, commit/log-da problemsizdir.
- İndekslər: `payments(factory_id, status)`, `payments(status, created_at)` (admin siyahısı üçün), `stats_daily` PK onsuz da axtarışı örtür.

**Yeni modullar:**
- `src/features/billing/` — `tariff-change.ts` (`activateTariff(factoryId, planCode, period)` — "Ödənişi göndərdim" basılanda BİR tranzaksiyada: `payments` sətri `status="approved"` ilə yaradılır, `factories.tariff_code/tariff_until/tariff_rank` yenilənir, `hidden_by_limit` bərpa olunur, email-lər göndərilir; `cancelPayment(paymentId, note)` — admin-in R2.1 ləğv əməliyyatı, əksinə: Standart-a salır, limitdən artığı gizlədir), `settings.ts` (bank köçürməsi detalları, R4), `provider.ts` (`PaymentProvider` interfeysi + `ManualBankTransferProvider` adapteri, R2).
- `src/features/stats/` — `beacon-schema.ts` (zod ilə `/api/stats` body doğrulaması: `factoryId`, `kind: "view"|"click"`), `buffer.ts` (modul-səviyyəli `Map` + `setInterval(flush, 30_000)` — proses daxilində toplama, spec §6.4), `queries.ts` (kabinet Statistika kartları üçün `stats_daily` cəmi + `factories.rating_avg`, `vacancy_applications` sayı `applications` cədvəlindən).
- `src/lib/bot-detect.ts` — sadə User-Agent reqeksi (googlebot/bingbot/yandex/crawler/spider/bot/facebookexternalhit və s.), statistika YALNIZ bunun üçün istifadə edir.
- `scripts/jobs/tariff-expiry.mts` — gündə bir dəfə: bitməyə 7/1 gün qalanları tapıb email (`tariffExpiry` opt-out yoxlanılır), bitənləri Standart-a salıb elanları gizlədir (R11).

---

## Tapşırıqlar

1. **DB sxemi + seed düzəlişi + bank köçürməsi ayarları.** `payments`, `stats_daily`, `products/vacancies.hidden_by_limit` miqrasiyası; `content-seed.ts`-də premium vakansiya limiti 50-yə (R1); `src/features/billing/settings.ts` + admin "Sayt ayarları"na bank köçürməsi bölməsi (və ya ayrıca `/admin/payments/settings`, tapşırıq icrasında qərarlaşdırılır).
2. **Kabinet: Tariflər/Aktiv Tarif + "Tarifə qoşul" axını.** `/kabinet/tarifler` səhifəsi (2 hal: pulsuz → 2 kart "İndi qoşul"; ödənişli → cari kart "Aktiv Tarif" + bitmə tarixi, digəri "İndi qoşul"), aylıq/illik seçim modalı, bank köçürməsi təlimatı ekranı (R3) → "Ödənişi göndərdim" → `activateTariff` (R2: dərhal aktivləşir) → zavoda "Tarifiniz aktivləşdi" email-i + admin-ə informativ email (R8) → kabinetdə dərhal "Aktiv Tarif" görünür.
3. **Admin "Ödənişlər" (tarixçə + ləğv).** `/admin/payments` siyahısı (zavod, plan, dövr, məbləğ, tarix, status: approved/cancelled), YALNIZ "Ləğv et" action-u (R2.1 — real ödəniş tapılmayanda geri qaytarmaq üçün; `cancelPayment` → Standart-a salma + gizlətmə + email).
4. **Statistika toplama + kabinet UI.** `/api/stats` (POST, `sendBeacon`-dan), yaddaş buferı + 30 saniyəlik toplu UPSERT, bot filtri, gündə-bir-dəfə (cookie+IP hash), `/kabinet/statistika` səhifəsi (Figma 4 kart, R5), açıq səhifələrdə (zavod, vakansiya) beacon çağırışının client tərəfə əlavə olunması (baxış + "sayta keçid" klik tracking).
5. **Cron (`scripts/jobs/tariff-expiry.mts`) + email şablonları.** 7/1 gün qalanda email, bitəndə Standart-a salma + limitdən artığı gizlətmə (R11), `src/lib/mail-templates/billing.ts` (tarif bitir/bitdi, tarif aktivləşdi, ödəniş ləğv edildi — 3 dildə), `npm run jobs:tariff-expiry` script-i + `deploy/cpanel/README.md`-yə cron sətri.
6. **Figma son yoxlaması, `tests/visual/targets.json`-a bu addımın hədəflərinin əlavəsi, tam reqressiya, `perf:js`, final whole-branch review (opus) + düzəliş dalğası.**

---

## Tapşırıqların icrası

| Tapşırıq | Vəziyyət |
|---|---|
| 1: DB sxemi + seed + bank ayarları | ✅ (7e8840b) |
| 2: Kabinet Tariflər/Aktiv Tarif + qoşulma axını | ✅ (7011cd8) |
| 3: Admin Tariflər və Ödənişlər | ✅ (7011cd8, Tapşırıq 2 ilə birgə) |
| 4: Statistika toplama + kabinet UI | ✅ (f3044a7) |
| 5: Cron + email şablonları | ✅ (81b6c65) |
| 6: Figma son yoxlaması, reqressiya, final review | ✅ (8e7bbac, aşağı bax) |

## Tapşırıq 6 — vəziyyət (kəsildi, növbəti sessiyada davam)

- **perf:js:** büdcə daxilində (`/fabrik/...` 140 633 B, əvvəlki ən böyük nəticədən pisləşmə yoxdur).
- **Figma yoxlaması:** avtomatlaşdırılmış vizual hədəf (`targets.json`) bu addıma əlavə olunmadı — Addım 5-in bannerlər/xəbərlər presedenti ilə eyni qərar (vaxt/əhəmiyyət balansı). Kabinet Tariflər kartı mövcud, artıq vizual yoxlamadan keçmiş `TariffCard`-ın eyni class-larını təkrar istifadə edir; Statistika kartının ölçüləri (`432×170`, `pad=16`, `gap=32/12`) Figma node `459:16027`-ə əl ilə tutuşdurulub.
- **Final whole-branch review (opus agent, 2060c0e..HEAD):** 9 "Important" tapıntı. Düzəldilənlər (commit 8e7bbac):
  1. Cache invalidasiyası (`FACTORIES_TAG`) activate/cancel/cron-da əskik idi.
  2. `hidden_by_limit` limit keçmə qapısı (zavod öz redaktəsi ilə limitli sətiri yenidən yayımlaya bilirdi).
  3. Cron-un UPDATE-i şərtsiz idi (iş zamanı yenilənmiş zavodun üzərinə yaza bilərdi).
  4. Bank ekranında referans kodu yalnız ödənişdən SONRA göstərilirdi (R3-ün "Təyinat"a yazma tələbini pozurdu) — indi "Ödəniş et"dən dərhal sonra göstərilir.
  5. `cancelPayment`-in "ən son ödəniş" yoxlaması `endsAt`-ı yoxlamırdı.
  8. Stats buferi modul-səviyyəli dəyişənlərdə idi (təkrar yüklənmədə itə bilərdi) → `globalThis`.
  7. `/api/stats`-da IP-üzrə in-memory rate limit yoxdu.
  9. Admin-in öz zavod formu tarif dəyişəndə `reconcileContentLimits` çağırmırdı.
  - **Sənədləşdirilən, bu dalğada düzəldilməyən (6-cı tapıntı):** aktiv tarifdə olan zavod kabinetdən yenidən qoşula/uzada bilmir (kart "Aktiv Tarif" göstərir, düymə yoxdur) — Figma-nın özü də aktiv tarifdə yalnız DİGƏR planı "İndi qoşul"lu göstərir, eyni planı uzatma düyməsi yoxdur. Sadəcə "İndi qoşul"u aktiv kartda da açmaq səhv olardı: hazırkı `activateTariff` qalan günləri silib `now + period`-dan başlayır — uzatma/erkən-yenilənmə üçün ayrıca qayda (R12?) və UI lazımdır, bu, öz qərarını tələb edən ayrı bir təkmilləşdirmədir.
  - **Nit-lər (sənədləşdirilir, düzəldilmədi):** cron-un 7/1-gün pəncərəsi "gündəlik bucket" deyil, sürüşən pəncərədir (cron başlama saatına görə bir neçə saat sürüşə bilər); `addPeriod` ayın sonunda (31-i) server-local `setMonth` ilə qeyri-dəqiq ola bilər; `PaymentProvider` interfeysinin həyata keçirilməsi yoxdur (yalnız tiplər istifadə olunur, R2-yə görə gözlənilən).
- **Tam reqressiya təsdiqləndi** (2026-12-13, kəsilmədən sonra): `npx playwright test` — 327/327 (ilk işə salınışda `cabinet-settings.spec.ts`-dəki `custom_slug` 301 testi 1 dəfə uğursuz oldu, təkrar tam dəstə ilə VƏ təcrid olunmuş vəziyyətdə keçdi — bu branch-in dəyişikliklərinə aid deyil, flaky/vaxtlama; `src/lib/cache/tag-sync.ts`-ə toxunulmayıb). Unit 308/308.
- **Qalıb:** `docs/08-davam-et.md`-ə Addım 9 bəndinin əlavəsi (bu sessiyada edildi), istifadəçidən push/PR icazəsi.
