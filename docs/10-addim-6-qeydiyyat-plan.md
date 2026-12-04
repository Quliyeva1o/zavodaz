# Addım 6 — Qeydiyyat, giriş, şifrə bərpası: icra planı

> **Yüngül proses** (istifadəçi qərarı, 3-cü addımdan bəri): hər tapşırığa bir review (sonnet); Critical/Important bir dövrədə düzəlir, controller testlə yoxlayır; minor-lar addımın sonunda toplu; addım sonunda bütöv-branch final review (opus) + bir düzəliş dalğası + `visual:check`.

**Məqsəd:** zavod sahibi/nümayəndəsi öz hesabını yarada bilsin (qeydiyyat müraciəti → **dərhal** hesab + müvəqqəti şifrə email-ə), daxil ola bilsin (ilk girişdə məcburi şifrə dəyişmə), şifrəsini unudanda bərpa edə bilsin (email → 4 rəqəmli kod → yeni şifrə). Profilin özünün doldurulması (anket) **7-ci addımdır** — bu addım yalnız hesabın yaranmasına və girişə qədərdir; uğurlu girişdən sonra minimal, mühafizəli `/kabinet` skeleti (7-ci addımda dolacaq) ilə bitir.

**Spec:** [02-spec.md](02-spec.md) §9.1 (Qeydiyyat və giriş), §4 (data modeli: `users`, `sessions`, `auth_codes`, `registration_requests`, `factories.user_id`), §7 (təhlükəsizlik: bcrypt, rate limit), §8 (çoxdillilik), §9.9 (email-lər), §13 (açıq suallar) · Figma inventarı: [01-figma-analiz.md](01-figma-analiz.md) §4.8, §6 · Vəziyyət: [08-davam-et.md](08-davam-et.md) §7–8.

**Branch:** `main`-dən `addim-6-qeydiyyat`.

---

## Açıq sualların cavabları (istifadəçi, bu planın hazırlanması zamanı)

- **R1 — SİMA İmza:** hələ API/token yoxdur ("hələ yoxdur / gözlənilir"). Bu addımda **standart email+şifrə axını** qurulur. İstifadəçinin istəyi — SİMA ilə 1 şəxs 1 dəfə qeydiyyatdan keçsin, sonra birbaşa login/şifrə ilə daxil olsun, admin təsdiqinə ehtiyac olmasın — **R2**-də artıq tətbiq olunur (admin təsdiqi götürülür), SİMA-nın özü isə gələcək bir addım kimi qalır (API/token alınanda): o zaman bu addımın qeydiyyat formasının yerini SİMA-dan qayıdış (OAuth-abənzər) əvəz edəcək, hesab yaratma/giriş/şifrə hissələri **dəyişmədən** qalacaq (bax Arxitektura, "SİMA üçün hazırlıq").
- **R2 — Admin təsdiqi götürülür:** "admine muraciet gelmesin umumiyyetle register haqda" — qeydiyyat forması göndəriləndə hesab (users + factories draft) **dərhal** yaranır, giriş məlumatları **dərhal** email-ə gedir. Admin təsdiq/rədd düyməsi **yoxdur**. Amma: "hər ikisi, həm avtomatik mail getsin, həm admin paneldə siyahı qalsın" → `registration_requests` cədvəli spec-dəki kimi saxlanılır (tam uyğunluq üçün), hər müraciətdə **dərhal** `status="approved"` və `user_id` yazılır (bu addımda `"new"`/`"rejected"` halına keçid yoxdur, sxemdə sahə spec uyğunluğu üçün qalır). Admin panelində **"Qeydiyyat müraciətləri"** informativ siyahı (görmə üçün) + yaranan hesabı **dayandırma/aktivləşdirmə** imkanı (fake/səhv hesabla mübarizə, spec §9.1 bənd 5-in "admin hesabı dayandıra bilər" hissəsi). Rədd email-i sualı buna görə mövzudan düşür (rədd əməliyyatı yoxdur).
- **R3 — "Məni xatırla" yoxdur:** Figma-da bu checkbox yoxdur, standart 7 günlük sessiya (mövcud `createSession`, dəyişmir).
- **R4 — İstifadəçi adı avtomatik:** zavodun adından (`slugify` + `uniqueSlug`, kataloq slug-u ilə eyni alqoritm, amma ayrıca `users.username` sahəsində unikal) avtomatik yaranır, admin bunu görür (siyahıda), dəyişdirmə imkanı yoxdur (sadəlik, admin-in bu addımda fəal rolu olmadığı üçün).
- **R5 — Qeydiyyatda tip sayı artıq 6-dır (köhnə sual həll olundu):** `08-davam-et.md`/spec §13-dəki "niyə yalnız 3 tip" sualı canlı Figma-da artıq **aktual deyil** — dizayner addım 1-ci mərhələyə bütün 6 tipi (Zavod, Fabrik, Sex, Emalatxana, Kombinatlar, Aqroparklar) əlavə edib (brauzerdə `420:13592` canlı yoxlanıldı, 56% zoom-da bütün 6 kart görünür). Sual və onun köhnə qeydi bağlanır.
- **R6 — Figma şərhləri yoxlanıldı (bu addımdan əvvəl, qayda üzrə):** `405:10983` bölməsində 2 şərh var (daxili brauzerlə hover, giriş tələb olunmadan oxundu): (a) "qeydiyyat ucun muraciet eti biraz yuxari qaldiraq tam olaraq gorsenmir" — `08-davam-et.md`-dəki məlum qeyd, dəyişməyib, dizayn fayında pozisiya artıq düzəlib (frame görünür), əlavə iş lazım deyil; (b) "muracietden sona tesekkur gelsin gun erzinde qeydiyyata alinacaq" — bu, Figma-nın özündəki "Müraciətiniz qəbul edildi" (`1146:49409`) kadrının linki, R2 ilə **ziddiyyətlidir** (o kadrın mətni "adminlər nəzərdən keçirəcək, gün ərzində cavablandırılacaq" deyir — köhnə admin-təsdiqli axının mətni). R2 qərarına görə bu mətn **dəyişdirilir** (bax Tapşırıq 2, "Figma uyğunsuzluğu" qeydi) — bu, Figma-nın öz səhvi deyil, istifadəçinin bilərəkdən gördüyü iş prosesi dəyişikliyidir, sadəcə köhnəlmiş mətn yenilənir.
- **R7 — Header/Footer route-qrupu refaktoru (Tapşırıq 2 başlamazdan əvvəl, istifadəçi qərarı):** Figma-da giriş/qeydiyyat/şifrə-bərpa ekranlarının header/footer-i yoxdur (tam ayrıca ekran), amma saytın tək kök layout-u (`src/app/[lang]/layout.tsx`) Header+Footer-i bir dəfə yazıb hər səhifəni avtomatik əhatə edirdi. İstifadəçiyə iki variant təklif olundu (header/footer qalsın, yoxsa tam Figma-ya uyğun header/footer-siz), "tam Figma-ya uyğun" seçildi. Bütün adi səhifələr (`catalog`, `news`, `factory`, `contact`, `help`, `privacy`, `search`, `tariffs`, `terms`, ana səhifə, `not-found`, `[...rest]`) `src/app/[lang]/(site)/` qrupuna köçürüldü (URL-lər dəyişmir, route group görünməzdir), Header/Footer `(site)/layout.tsx`-ə keçdi; kök layout indi yalnız html/body açır. Auth səhifələri (`register`, `login`, `reset`, `cabinet`) bu qrupdan kənarda, header/footer-siz qurulur. Tam reqressiya (313/313) və mövcud `visual:check` (1–5-ci addımlar) bu refaktordan sonra da yaşıldır.
- **R8 — Dekorativ marka paneli sadələşdirilib:** Figma hər auth ekranında eyni mini-homepage mockup-ını sağ sütunda dekorasiya kimi təkrarlayır (məs. `780:43710`, 725×837) — heç bir unikal məlumat daşımır. Bunu pixel-pixel yenidən qurmaq (və ya hər ekran üçün ayrıca PNG export etmək, 9 desktop + 9 mobil) əhəmiyyətinə görə çox vaxt aparardı; əvəzinə sadə marka paneli (loqo + tagline, `src/components/auth/auth-promo-panel.tsx`) qoyuldu. Bax Tapşırıq 6, "vizual hədəf" qərarı.

## Arxitektura

**Artıq mövcud olan infrastruktur (Addım 0-dan, bu addımda YALNIZ təkrar istifadə olunur, dəyişmir):**
- `src/db/schema.ts`: `users` (`role`, `email`/`username`, `passwordHash`, `mustChangePassword`, `status(active|blocked)`), `sessions`, `factories.userId` (artıq `// step 6` şərhi ilə hazır saxlanılıb), `rateLimits`.
- `src/lib/auth/session.ts`: `createSession`, `deleteSession`, `getSessionUser()`.
- `src/lib/client-ip.ts` → `clientIpHash()`, `src/lib/rate-limit.ts` → `consumeAttempt`/`clearAttempts`.
- `src/lib/mail.ts` → `sendMail()` (nodemailer, heç vaxt throw etmir).
- `src/features/catalog/slug.ts` → `slugify`, `uniqueSlug`.
- `src/app/admin/actions.ts` → `login`/`logout` naxışı (bcrypt + dummy-hash timing-safe müqayisə, IP-based rate limit) — factory girişi üçün **eyni naxış təkrarlanır**, admin-in özü toxunulmur.

**Yeni cədvəllər (`drizzle/00NN_auth.sql` + `schema.ts`):**
```
registration_requests  id, factory_type(factoryType enum), factory_name, first_name, last_name, phone, email,
                        status(new|approved|rejected) default 'approved', user_id → users (set null),
                        created_at
auth_codes              id, user_id → users (cascade), code_hash(text, sha256), purpose(reset) enum-a hazırlıq üçün text,
                        expires_at, attempts(smallint, default 0), created_at
```
- `registration_requests.status` sxemdə spec uyğunluğu üçün saxlanılır (R2); bu addımda yazılan hər sətir dərhal `"approved"` + `user_id` ilə yaranır, `"new"`/`"rejected"`-ə keçid yoxdur (gələcəkdə admin-təsdiqi qaytarılsa, asan əlavədir).
- `auth_codes.code_hash`: `sessions.id`-nin sha256 naxışı ilə eyni (`createHash("sha256")`), **xam kod heç vaxt saxlanmır**. `expires_at` = indi+10 dəq, `attempts` hər yanlış cəhddə artır, 5-ə çatanda kod etibarsız sayılır (yeni kod tələb olunur).
- **Dublikat qoruması:** eyni email-lə ikinci qeydiyyat müraciəti gələndə (artıq `registration_requests.email`-də varsa) — yeni hesab yaradılmır, "Bu email ilə artıq hesabınız var, daxil olun" mesajı göstərilir (server action, `registration_requests.email`-ə unikal indeks YOXDUR — sadəcə sorğu ilə yoxlanılır, çünki eyni email fərqli zavod üçün də istifadə oluna bilər, yalnız XƏBƏRDARLIQ məqsədi daşıyır, bloklamır — istifadəçi "bilirəm, davam et" deyə bilmir, sadəcə yönləndirici mesajdır).
- **Müvəqqəti şifrə:** `randomBytes`-based, 10 simvol, qarışdırılan hərf+rəqəm çoxluğundan (`0/O/1/l/I` çıxarılıb), bcrypt ilə hashlanır (admin login-dəki `bcrypt.hash(..., 12)` naxışı).
- **İstifadəçi adı:** `uniqueSlug(slugify(zavodAdı), async (s) => mövcudluq yoxla users.username)`.

**SİMA üçün hazırlıq (gələcək addım, bu addımda İNŞA EDİLMİR):** qeydiyyat server action-u (`applyForRegistration`) hesab yaratma məntiqini (`createFactoryAccount(type, name, firstName, lastName, phone, email)`) ayrıca funksiyaya çıxarır — SİMA inteqrasiyası gələndə callback bu funksiyanı birbaşa çağıracaq (eyni email göndərmə, eyni username/şifrə generasiyası), yalnız formanın özü SİMA-dan gələn məlumatla əvəzlənəcək. Admin-təsdiqi artıq yoxdur (R2), ona görə SİMA gələndə əlavə söküntü lazım deyil.

**Routing (spec-in 3 auth URL-i, artıq dəyişmir):**
- `/qeydiyyat`: tək səhifə, client-state wizard (2 addım + "qəbul edildi" halı — vakansiya müraciəti modalının "boş/yüklənib/uğurlu" naxışı ilə eyni, URL dəyişmir).
- `/daxil-ol`: tək forma (adi və "ilk dəfə" eyni formadır, Figma-da yalnız alt mətn fərqlidir — bax Tapşırıq 3).
- `/sifre-berpa`: **iki fərqli giriş nöqtəsi, eyni URL:**
  - sessiyalı + `mustChangePassword=true` → birbaşa "Yeni şifrə təyin edin" (kod yoxdur, məcburi ilk dəyişmə).
  - sessiyasız → "unutdum" vizardı: email → kod (4 rəqəm) → yeni şifrə.
- `/kabinet`: bu addımda yalnız mühafizəli **skeleton** (layout + "Xoş gəldiniz" + Çıxış) — tam məzmun 7-ci addımdır.

---

## Ümumi qaydalar

- **UI Figma-dan:** ölçülər `npm run figma:inspect -- <node-id>` ilə (node cədvəli aşağıda), gözlə ölçülmür. Figma API hazırda ~82 saat 429 verir (bu planın yazıldığı gün) — skript `design/.cache/file.json`-a (2026-11-26) keçir; canlı Figma-da (daxili brauzer, token olmadan, hover ilə) `420:13592` və şərhlər bir dəfə yoxlanıldı (R5, R6) — qalan node-lar tapşırıq icra olunarkən, token sərbəst olarsa, təsdiqlənsin.
- **Prioritet funksionallıq və sürətdir.** Auth səhifələri `use cache` DEYİL (SSR, sessiya/CSRF), `perf:js` bu səhifələrə aid deyil (statik karkas + Server Action, spec §3 cədvəli), amma yeni client island-lar (OTP input və s.) yüngül saxlanılır.
- **Təhlükəsizlik (spec §7):** bcrypt (12 round, mövcud naxış), sessiya httpOnly+Secure+SameSite, CSRF Server Actions ilə (Next.js daxili), rate limit IP hash + DB (`consumeAttempt`, mövcud). Şifrə/kod heç vaxt log-a və ya commit-ə düşmür.
- **Token qaydası:** rəng/text style yalnız `tokens.css`-dən.
- **Linklər:** `next/link` yox, adi `<a>` (JS büdcəsi).
- **Testlər:** TDD, `typecheck && lint && test:unit`, `build` + `playwright test` (3100 — əvvəlcə `lsof -ti:3100` yoxla/bağla).
- **Commit:** Azərbaycanca, sonda `Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>`.
- **Mühit:** Docker DB `localhost:5442`, Mailpit `localhost:1027`/UI `:8027` — bütün email-lər Mailpit-də vizual yoxlanılır (real SMTP yoxdur, dev-də).

## Controller qərarları (plan anında)

- **Qeydiyyat forması tək səhifə, client-state wizard:** `/qeydiyyat` bir React komponenti, addım 1 (tip seçimi) → addım 2 (ad/soyad/email/telefon, "Geriyə qayıt" addım 1-ə qaytarır) → submit → "Müraciətiniz qəbul edildi" halı (eyni komponent daxilində, URL dəyişmir) — vakansiya müraciəti modalının 3-hallı naxışı (addım 3).
- **"Müraciətiniz qəbul edildi" mətni yenilənir (R6):** Figma-nın "adminlər nəzərdən keçirəcək, gün ərzində cavablandırılacaq" mətni R2-yə görə köhnəlib; yeni mətn: *"Müraciətiniz qeydə alındı! Giriş məlumatlarınız (istifadəçi adı və müvəqqəti şifrə) e-poçt ünvanınıza göndərildi."* Təsdiq edilmiş email göstərilir, "Ana səhifəyə qayıt" düyməsi və dəstək telefonu (mövcud `site_settings`/header telefonu, Figma-dakı "+994 000 00 00" placeholder əvəzinə) qalır.
- **Giriş/"ilk dəfə giriş" eyni formadır:** `/daxil-ol` bir formadır (İstifadəçi adı + Şifrə), server action uğurlu girişdən sonra `mustChangePassword` yoxlayır → `true`-dursa `/sifre-berpa`-ya, yoxsa `/kabinet`-ə yönləndirir. Figma-dakı "İlk dəfə daxil ol" (434:11251) ayrıca marşrut DEYİL, sadəcə eyni formanın altındakı köməkçi mətn fərqlidir — plan bunu birləşdirir (iki ayrı route sxemin 3 auth URL-i ilə ziddiyyət təşkil edərdi).
- **Şifrə tələbi:** ≥ 8 simvol (spec + Figma mətni, əlavə mürəkkəblik tələbi yoxdur).
- **4 rəqəmli kod:** 10 dəqiqə etibarlı, maks. 5 səhv cəhd (spec §9.1 bənd 4), hər "yeni kod göndər" əvvəlki kodu etibarsız edir.
- **Admin "Qeydiyyat müraciətləri" siyahısı:** `/admin/registrations` (yeni), sütunlar: tarix, tip, zavod adı, müraciət edən, email/telefon, yaranan istifadəçi adı (link → `/admin/factories/{id}` redaktəyə, mövcud addım 2 admin səhifəsi), hesabın statusu (aktiv/dayandırılıb) + dəyişmə düyməsi. Admin dashboard-a (mövcuddursa) "bu gün N yeni qeydiyyat" sayğacı.
- **Hesabı dayandırma:** `users.status` → `"blocked"`; `/daxil-ol` bu zaman "Hesabınız dayandırılıb, dəstəklə əlaqə saxlayın" mesajı verir (sessiya yaradılmır), mövcud aktiv sessiyalar `getSessionUser()`-in `status="active"` şərtinə görə artıq keçərsiz olur (dəyişiklik lazım deyil, mövcud sorğuda var).

---

### Tapşırıq 1: DB sxemi + auth util-ləri + email şablonları

**Fayllar:**
- `drizzle/00NN_auth.sql` (`registration_requests`, `auth_codes`);
- `src/db/schema.ts` (yuxarıdakı tərif, `factories.userId` artıq var — FK əlaqəsi aktivləşir);
- `src/lib/auth/password.ts` (`generateTempPassword()`, mövcud bcrypt naxışı ilə hash);
- `src/lib/auth/reset-code.ts` (`generateResetCode()` → 4 rəqəm, `hashCode()` sha256, `auth_codes` CRUD: yarat/yoxla/cəhd artır/etibarsız et);
- `src/features/registration/username.ts` (`generateUsername(factoryName)` → `uniqueSlug`);
- `src/lib/mail-templates/auth.ts` (3 dil: giriş məlumatları, şifrə bərpa kodu — admin-ə info email tək dildə, mövcud contact naxışı kimi);
- testlər: `tests/unit/auth-password.test.ts` (temp şifrə uzunluğu/əlifbası), `tests/unit/auth-reset-code.test.ts` (kod generasiyası, hash, cəhd limiti), `tests/unit/registration-username.test.ts` (unikallıq, Azərbaycan hərfləri).

**Davranış:** sırf util/sxem, UI yoxdur. `auth_codes` və `registration_requests` üçün Drizzle relation-lar (`users` ilə).

**Testlər:** sxem miqrasiyası tətbiq olunur (`db:migrate`), util-lərin unit testləri yaşıl.

### Tapşırıq 2: Qeydiyyat axını (`/qeydiyyat`)

**Figma:**
- desktop: addım 1 `420:13592`, addım 2 `430:11198`, qəbul edildi `1146:49409`;
- mobil: `786:52950`, `790:37344`, `1149:52963`.

**Fayllar:**
- `src/app/[lang]/qeydiyyat/page.tsx` (statik karkas) + `src/components/auth/registration-wizard.tsx` (client, 3 hal);
- `src/features/registration/actions.ts` (`applyForRegistration` Server Action: validasiya (zod) → dublikat yoxlaması → tranzaksiya: `users`(`role:"factory"`, username, temp şifrə hash, `mustChangePassword:true`) + `factories`(`status:"draft"`, slug `uniqueSlug`) + `registration_requests`(`status:"approved"`, `user_id`) → email-lər (`after()` ilə, cavabı gözlətmədən): istifadəçiyə giriş məlumatları, admin-ə info);
- `src/features/registration/create-account.ts` (`createFactoryAccount(...)` — SİMA hazırlığı, yuxarı bax);
- lüğətlər (`auth.register.*`);
- testlər: `tests/unit/registration-validation.test.ts`, `tests/e2e/registration.spec.ts`.

**Davranış:** addım 1 — 6 tip kartından biri seçilir (`Zavod/Fabrik/Sex/Emalatxana/Kombinatlar/Aqroparklar`, radio-bənzər seçim), "Davam et". Addım 2 — zavodun adı, müraciət edən şəxsin adı, soyadı, e-mail, telefon (hamısı vacib), "Geriyə qayıt" / "Müraciət et". Submit uğurlu olanda: hesab dərhal yaranır, email göndərilir, "Müraciətiniz qəbul edildi" halı göstərilir (yenilənmiş mətnlə, bax Controller qərarları).

**E2e:** tam axın (tip seç → form doldur → göndər → qəbul mesajı → Mailpit-də 2 email: istifadəçiyə+admin-ə) → yaranan `users`/`factories`/`registration_requests` sətirləri doğrudur; eyni email ikinci dəfə göndərəndə xəbərdarlıq mesajı; boş/yanlış sahələrdə validasiya mesajları (3 dildə).

### Tapşırıq 3: Giriş axını (`/daxil-ol`)

**Figma:** desktop `414:13372` (forma eyni, "İlk dəfə daxil ol" `434:11251`-in alt mətni ilə müqayisə olunur), mobil `781:52634`.

**Fayllar:**
- `src/app/[lang]/daxil-ol/page.tsx` + `src/components/auth/login-form.tsx` (admin `login-form.tsx` ilə eyni struktur, "İstifadəçi adı" sahəsi);
- `src/features/auth/actions.ts` (`factoryLogin` — admin `actions.ts`-dəki `login`-un factory versiyası: `username`+`role:"factory"` ilə axtarır, bcrypt+dummy-hash, rate limit `factory-login:{ip}`, uğurlu olanda `mustChangePassword` yoxlanır → müvafiq redirect, `status:"blocked"`-da xüsusi mesaj);
- `src/middleware.ts` və ya `/kabinet/layout.tsx`-də mühafizə (sessiya yoxdursa `/daxil-ol`-a, `mustChangePassword=true`-dursa `/sifre-berpa`-ya redirect);
- testlər: `tests/e2e/login.spec.ts` (uğurlu giriş → kabinet, yanlış şifrə, dayandırılmış hesab, rate limit, ilk-giriş → şifrə-bərpa yönləndirməsi).

**Davranış:** İstifadəçi adı + Şifrə, "Şifrəni unutmuşam" (417:13390-a link) , "Saytda şəxsi kabinetiniz yoxdur? Qeydiyyat üçün müraciət et" (`/qeydiyyat`-a link).

**E2e:** addım 2-də yaranan test hesabı ilə uğurlu/uğursuz giriş ssenariləri, mustChangePassword axını.

### Tapşırıq 4: Şifrə bərpası + məcburi ilk dəyişmə (`/sifre-berpa`)

**Figma:**
- desktop: "Şifrəni yenilə" (email) `417:13390`, "Kodu daxil edin" `417:13453`, "Şifrəni yenilə" (yeni şifrə) `417:13518`, "Yeni şifrə təyin edin" (məcburi) `436:11315`;
- mobil: `781:52761`/`782:52823`/`782:52870`/`790:37642` (dəqiq uyğunluq tapşırıq icrasında `figma:inspect` ilə yoxlanılır, mövqeyə görə ehtimal olunur).

**Fayllar:**
- `src/app/[lang]/sifre-berpa/page.tsx` (server: sessiya+`mustChangePassword` yoxlayır, uyğun client komponentini seçir) + `src/components/auth/{forgot-password-wizard.tsx,force-new-password-form.tsx}`;
- `src/features/auth/actions.ts`-ə əlavə: `requestResetCode(email)`, `verifyResetCode(code)`, `setNewPassword(password)` (forgot), `setForcedNewPassword(password)` (məcburi, sessiyadan `userId` oxuyur);
- testlər: `tests/e2e/password-reset.spec.ts` (email→kod→yeni şifrə, yanlış kod, 5 cəhddən sonra blok, kodun 10 dəq bitməsi — saat mock), `tests/e2e/forced-password-change.spec.ts`.

**Davranış:**
- Unutdum vizardı: email daxil et → "Təsdiq et" → Mailpit-ə kod → "Kodu daxil edin" (4 qutu) → "Təsdiq et" → "Yeni şifrəni daxil edin" → "Yadda saxla" → avtomatik giriş (sessiya yaradılır) → `/kabinet`.
- Məcburi: sessiyalı+`mustChangePassword` → birbaşa "Yeni şifrə təyin edin" → "Yadda saxla və daxil ol" → `mustChangePassword=false`, `/kabinet`.
- Email mövcud olmayanda da eyni "kod göndərildi" mesajı göstərilir (enumeration qorunması, admin login-dəki dummy-hash fəlsəfəsi ilə eyni) — DB-də əslində kod yaradılmır, sadəcə UI eyni davranır.

**E2e:** hər iki axın başdan sona, yanlış kod/bitmiş kod/5 cəhd, enumeration qoruması (mövcud olmayan email).

### Tapşırıq 5: Minimal `/kabinet` skeleti + Admin "Qeydiyyat müraciətləri"

**Fayllar:**
- `src/app/[lang]/kabinet/layout.tsx` (sessiya mühafizəsi, sol menyu placeholder — Figma `405:12083` bölməsindən yalnız karkas, tam məzmun addım 7) + `page.tsx` ("Xoş gəldiniz, {ad}" + Çıxış düyməsi, `logout` Server Action);
- `src/app/admin/(panel)/registrations/page.tsx` (siyahı, axtarış/filtr yoxdur — sadə cədvəl, `factories`/`faq` admin siyahı naxışı);
- `src/features/admin/registrations.ts` (`listRegistrations()`, `setUserStatus(userId, status)`);
- admin dashboard-a (əgər mövcuddursa, `/admin` səhifəsi) "bu gün N yeni qeydiyyat" sətri;
- testlər: `tests/e2e/kabinet-access.spec.ts` (sessiyasız `/kabinet` → `/daxil-ol` redirect, sessiyalı giriş işləyir, çıxış), `tests/e2e/admin-registrations.spec.ts` (siyahıda görünür, dayandır/aktivləşdir işləyir və `/daxil-ol`-u bloklayır).

**Davranış:** `/kabinet` tam sadədir (7-ci addımda dolacaq) — bunun **yeganə** məqsədi giriş axınının uc-dan-uca test olunmasıdır. Admin siyahısı read-only + status düyməsi.

### Tapşırıq 6: Figma yoxlaması, tam reqressiya, final review

**Controller qərarı: avtomatlaşdırılmış vizual hədəf (`tests/visual/targets.json`) bu addıma əlavə olunmadı** (addım 5-dəki eyni R-naxışı: "vaxt/əhəmiyyət balansı"). Səbəb: hər auth ekranı üçün Figma-dan həqiqi reference şəkil lazımdır (lokal keş yalnız JSON/ölçü saxlayır, bu node-lar üçün şəkil yoxdur), API isə rate-limitdədir — yeganə yol daxili brauzerdən 9 desktop + 9 mobil ekranı əl ilə export etməkdir. Əvəzinə: hər ekranın ölçüləri tətbiq zamanı `figma:inspect` ilə yoxlanıldı (bax Tapşırıq 2–4-ün Figma node cədvəlləri), sağ paneldəki dekorativ marka paneli isə bilərəkdən sadələşdirilib (R8). İstəsəniz sonra tam pixel-diff hədəfləri əlavə oluna bilər.

**Tam yoxlama:** typecheck, lint, unit (274/274), tam e2e (313/313, bu addımın 16 yeni testi daxil), `perf:js` (ana səhifə 141 919 B, ≤150 000 B — dəyişməyib), mövcud `visual:check` (1–5-ci addımların 78 hədəfi) R7-dən sonra da yaşıl.

**Final whole-branch review (opus), `e230802..HEAD`:** 3 Critical, 5 Important, 9 Minor tapıldı.

- **Critical (hamısı düzəldildi):**
  - **R9 — Şifrə bərpa kodunun cəhd sayğacı atomik deyildi:** `auth_codes.attempts` əvvəl oxunur, sonra +1 yazılırdı — paralel sorğularla (4 rəqəmli kodun bütün 10 000 variantını eyni anda yoxlamaqla) 5 cəhd limiti keçilə bilərdi. `checkResetCode` indi tək atomik `UPDATE ... WHERE attempts < 5 RETURNING` ilə cəhdi ƏVVƏLCƏ iddia edir, yalnız bundan sonra hash müqayisə olunur — Postgres sıra kilidinə görə heç vaxt 5-dən çox müqayisə baş tutmur. Kodun yeni şifrəyə keçməsi (`consumeResetCode`) də atomik `DELETE ... WHERE code_hash = $hash RETURNING`-ə keçdi (paralel iki düzgün göndərişdən yalnız biri uğurlu olur).
  - **R10 — Məcburi ilk-şifrə-dəyişmə sessiyanın rolunu/bayrağını yoxlamırdı:** istənilən daxil olmuş istifadəçi (admin daxil) köhnə şifrəni bilmədən `/sifre-berpa`-dan şifrə dəyişə bilirdi. `setForcedNewPassword` indi `role==="factory" && mustChangePassword` şərtini yoxlayır.
  - **R11 — Şifrə bərpası sorğularında rate limit yox idi:** `requestResetCode`/`verifyResetCode`/`setNewPassword`-a IP+email üzrə limit əlavə olundu (limit aşılanda da eyni "ok" cavabı — enumeration qorunması pozulmur).
- **Important (hamısı düzəldildi):** şifrə dəyişəndə/bərpa olunanda köhnə sessiyalar silinir (`deleteUserSessions`); email böyük/kiçik hərf normallaşdırıldı (qeydiyyat + bərpa); dublikat email-in paralel-sorğu yarışı (race) artıq "server xətası" yox, düzgün "duplicate" mesajı verir (`DuplicateEmailError`), istifadəçi adı/slug toqquşması avtomatik yenidən cəhd edir; "kodu yenidən göndər" düyməsində `lang` sahəsi əskik idi (EN/RU istifadəçiyə kod həmişə AZ gedirdi) — düzəldildi; `/kabinet` səhifəsi öz mühafizəsini özü də yoxlayır (7-ci addımda alt-səhifələr gələndə layout-un təkrar render olunmaması riskinə qarşı), `getSessionUser()` sorğu-səviyyəsində (`react cache()`) keşləndi ki, bu əlavə yoxlama ikiqat DB sorğusuna çevrilməsin.
- **Minor (tətbiq olunanlar):** email-in sistemdə olub-olmamasını vaxt fərqi ilə sızdırmamaq üçün kodun yaradılması `after()`-ə köçürüldü; şifrəyə 72 simvol yuxarı hədd (bcrypt bundan sonrasını səssizcə kəsir); dashboard sayğacı bütün sətirləri çəkmək əvəzinə `COUNT(*)`; dublikat email yoxlaması `role="factory"` ilə məhdudlaşdırıldı.
- **Minor (qəbul edilib, dəyişdirilməyib):** eyni IP-dən istifadəçi adı üzrə ayrıca limit yoxdur (admin login-i ilə eyni, ardıcıllıq üçün saxlanıldı); "locked" cavabı email-in mövcudluğunu nəzəri cəhətdən bir qədər aça bilər (qəbul edilən kiçik sızma, IP+email limiti ilə praktiki risk azdır).

Düzəliş dalğasından sonra tam reqressiya təkrar yaşıl (16/16 auth testi, 313/313 ümumi).

**Bilinən, bloklayıcı olmayan qeyd:** `routing.spec.ts`-in 404 testləri zamanı dev konsolunda ara-sıra `Cannot read properties of undefined (reading 'nav'/'recommended')` xətası görünür (Next 16-nın minifikasiya olunmuş bundle-ında, Cache Components ilə əlaqəli) — bu, bu addımdan ƏVVƏL də mövcud idi (addım 5-in `main` branch-ində eyni şəkildə yoxlanıldı), heç bir testi pozmur, istifadəçiyə görünmür.

---

## Addım 6 bitdi sayılır, əgər:

- [x] `/qeydiyyat`: 6 tip + 2-mərhələli forma → göndərəndə dərhal hesab+zavod(draft) yaranır, email-lər (istifadəçi+admin) Mailpit-də görünür, "qəbul edildi" halı yenilənmiş mətnlə.
- [x] `/daxil-ol`: uğurlu/uğursuz giriş, rate limit, dayandırılmış hesab mesajı, ilk-giriş məcburi şifrə dəyişməyə yönləndirir.
- [x] `/sifre-berpa`: email→kod→yeni şifrə (unutdum) və birbaşa yeni-şifrə (məcburi) hər ikisi işləyir, 10 dəq/atomik 5 cəhd limiti.
- [x] Mühafizəli minimal `/kabinet` giriş-çıxışla işləyir.
- [x] Admin "Qeydiyyat müraciətləri" siyahısı görünür, hesab dayandırma/aktivləşdirmə `/daxil-ol`-a təsir edir.
- [x] typecheck, lint, unit (274/274), tam e2e (313/313) və mövcud `visual:check` (1–5-ci addımlar) yaşıldır; yeni auth ekranları üçün avtomatlaşdırılmış vizual hədəf əlavə olunmayıb (R-qərarı yuxarıda).
- [x] İstifadəçiyə SİMA-nın gələcək addım olaraq qaldığı və bu addımın SİMA inteqrasiyasına hazır (dəyişdirmədən) qurulduğu bildirilir.
