# Addım 10 — SEO yekun, Lighthouse, yük testi, deploy hazırlığı: icra planı

> **Yüngül proses** (istifadəçi qərarı, 3-cü addımdan bəri): hər tapşırığa bir review (sonnet); Critical/Important bir dövrədə düzəlir; minor-lar addımın sonunda toplu; addım sonunda bütöv-branch final review (opus) + bir düzəliş dalğası.
>
> **Bu addım əvvəlkilərdən fərqlidir:** yeni UI/funksionallıq yoxdur — mövcud kodun SEO/performans auditi, lazım olan boşluqların tamamlanması və canlıya keçid hazırlığıdır. Real infrastruktura (cPanel, DNS, domen) toxunan hissə bu sənədin **"Bu sessiyaya DAXİL DEYİL"** bölməsində ayrıca göstərilir.

**Məqsəd:** bütün açıq səhifə tiplərində SEO düzgün işləsin (title/description, canonical, hreflang, JSON-LD, sitemap/robots), mobil 4G Lighthouse hədəflərinə (LCP/CLS/INP/TTFB/JS ölçüsü) uyğunluq real ölçü ilə təsdiqlənsin, yük bazası (`zavod_load`) ilə son dəfə bütün əsas sorğular yoxlansın, və cPanel deploy skriptləri (artıq əvvəlki addımlardan tədricən yazılıb) canlıya hazır vəziyyətdə nəzərdən keçirilsin.

**Spec:** [02-spec.md](02-spec.md) §6 (Performans), §7 (SEO), §11 (Deploy), §13 (açıq suallar — Cloudflare) · Vəziyyət: [08-davam-et.md](08-davam-et.md) §5, §10.

**Branch:** `main`-dən `addim-10-seo-deploy` (kod dəyişiklikləri üçün; faktiki deploy/DNS əməliyyatları bu branch-ə aid deyil, ayrıca aparılır).

---

## Açıq sualların cavabları (istifadəçi, bu sessiyada)

- **Cloudflare:** qərar **canlıya keçməzdən əvvəl** veriləcək (indi qərar yoxdur, DNS/go-live mərhələsində yenidən soruşulacaq).
- **Bu sessiyanın həcmi:** yalnız kod/sənəd hazırlığı — SEO audit, Lighthouse, yük testi, deploy skriptlərinin nəzərdən keçirilməsi. **Real cPanel girişi və test deploy BU SESSİYADA EDİLMİR**, sonrakı sessiyaya saxlanılır.
- **Domen/DNS:** zavod.az artıq hosting.com/A2 hesabındadır (marketinq.az/podcast.az ilə eyni) — xarici qeydiyyatçıdan köçürmə lazım deyil, yalnız eyni hesab daxilində addon domain + nameserver/A-record addımları olacaq (DNS propaqasiyası yenə də saatlarla çəkə bilər, amma registrar dəyişikliyi riski yoxdur).
- **Production sirlər (.env):** istifadəçi özü cPanel File Manager-də dolduracaq. Mən heç bir real dəyər (parol, API açarı, DB bağlantısı) görməyəcəyəm, göstərməyəcəyəm, commit etməyəcəyəm — yalnız `env.example`-ın tam və düzgün olduğunu yoxlayıram.

---

## Mövcud vəziyyət (araşdırma, bu sessiyada)

Əvvəlki addımlar boyunca deploy infrastrukturu artıq tədricən yazılıb və sənədləşib (`deploy/cpanel/`: `deploy.sh`, `rollback.sh`, `backup.sh`, `check-server.sh`, `app.js`, `env.example`, `.htaccess` şablonları, ətraflı `README.md` — PDF body limiti, `CLIENT_IP_FROM`, brotli, DB locale, `pg_trgm` qeydləri daxil). Bu, sıfırdan yazılmır — **nəzərdən keçirilir, boşluqlar tamamlanır**.

SEO tərəfində tapılan konkret boşluqlar (Tapşırıq 1-də düzəldiləcək):
- **`src/app/sitemap.ts`-in öz şərhi:** "a vacancy sitemap follows in a later step" — vakansiya sitemap-ı hələ yoxdur, spec §7.5 tələb edir (`vacancies.xml`).
- **Landing sitemap filtri `count >= 1`** — spec §7.4 "ən azı 3 zavod" deyir (`/fabrikler/baki` kimi); bu uyğunsuzluğun səbəbli olub-olmadığı (məs. başqa yerdə əlavə filtr) Tapşırıq 1-də dəqiqləşdirilir.
- **`npm run lighthouse` skripti yoxdur** — Tapşırıq 2-də əlavə olunur (Lighthouse CI, spec §6.6-nın tələb etdiyi).
- JSON-LD: `Organization`/`Product`/`JobPosting`/`NewsArticle`/`FAQPage`/`WebSite`/`BreadcrumbList` artıq var (`src/lib/structured-data.tsx`, `src/features/factory/view.ts`); `aggregateRating` **qəsdən yoxdur** (kod şərhi: "Google-un özünəxidmət rəy qaydası" — düzgün qərar, dəyişmir). `LocalBusiness` əvəzinə `Organization` işlədilib — bu da ağlabatan (factory həmişə fiziki mağaza deyil); Tapşırıq 1-də yenidən gözdən keçirilir, amma əvvəlcədən problem kimi görünmür.

---

## Tapşırıqlar

1. **SEO yekun yoxlaması.** Bütün səhifə tiplərində (ana, kataloq, tip, tip×şəhər/sahə landing, zavod, məhsul, vakansiya, xəbər, statik, axtarış) real brauzerdə/kod oxuma ilə `title`/`description`/`canonical`/`hreflang`/JSON-LD yoxlanılır. Vakansiya sitemap-ı yazılır (`src/app/sitemaps/vacancies/`, mövcud factories/products naxışı ilə, `generateSitemaps()`). Landing count filtri (≥1 vs ≥3) aydınlaşdırılır və spec-ə uyğunlaşdırılır (və ya fərq sənədləşdirilir). `robots.txt` test/prod davranışı (`SITE_NOINDEX`) təsdiqlənir.
2. **Lighthouse.** `npm run lighthouse` skripti yazılır (yerli production server, 3100-də, mobil 4G throttling simulyasiyası ilə `lighthouse` CLI/`lighthouse-ci`). Ən ağır 4 səhifədə (ana, kataloq, zavod, axtarış) real run keçirilir, nəticələr (LCP/CLS/INP/TTFB/JS ölçüsü) bu sənədə yazılır. Hədəfdən kənara çıxan varsa, səbəb araşdırılır və ya düzəldilir, ya da sənədləşdirilir.
3. **Yük testi.** Mövcud `zavod_load` bazası (10 000 zavod, 300 000 məhsul, 50 000 vakansiya, 5 000 xəbər) ilə bütün `perf:*` skriptləri (`perf:catalog`, `perf:factory`, `perf:search`, `perf:news`, `perf:js`) təkrar işlədilir, 50 ms/150 KB qapılarına uyğunluq təsdiqlənir. Lazım olsa `autocannon` ilə əlavə yük testi (spec §6.2-nin tələb etdiyi).
4. **Deploy hazırlığının son baxışı.** `deploy/cpanel/` skriptləri (`deploy.sh`, `rollback.sh`, `backup.sh`, `check-server.sh`) və `README.md` tam oxunur, `env.example`-ın bütün lazımi dəyişənləri (DATABASE_URL, IP_HASH_SALT, ADMIN_EMAIL/PASSWORD, SMTP, UPLOAD_DIR, SITE_URL, SITE_NOINDEX, CLIENT_IP_FROM, NODE_OPTIONS) əhatə etdiyi yoxlanılır. README-dəki "Buraxılışdan əvvəl" siyahısı (lorem mətnlər, `contact_messages` saxlama müddəti, `rate_limits` təmizləmə cron-u, DB locale/`pg_trgm` yoxlaması) nəzərdən keçirilir, əskik ola biləcək skriptlər (məs. `rate_limits`/`contact_messages` təmizləmə cron-u yoxdursa yazılır).
5. **Tam reqressiya + final review.** `typecheck && lint && test:unit`, tam `npx playwright test`, final whole-branch review (opus) + düzəliş dalğası. **`visual:check` bu addımda tətbiq olunmur** (yeni UI yoxdur).

---

## Bu sessiyaya DAXİL DEYİL (ayrıca təsdiq tələb edir, "əməliyyat" kimi aparılır, kod review-a aid deyil)

İstifadəçinin qərarına görə (yuxarı bax) bu addımlar **bu sessiyada edilmir**, yalnız Tapşırıq 1-5 bitəndə, ayrıca açıq-aydın təsdiqdən sonra sonrakı sessiyada başlanacaq:

6. **cPanel-ə real giriş + ilk quraşdırma.** `deploy/cpanel/README.md`-nin "A. İlk quraşdırma" addımları: Setup Node.js App (Node 22) + PostgreSQL, `new.zavod.az` addon domain, `.env` istifadəçi tərəfindən doldurulur, resurs yoxlaması (`check-server.sh`), ilk `deploy.sh` icrası.
7. **Test domeninə (`new.zavod.az`, `SITE_NOINDEX=1`) deploy və yoxlama.** Geri dönməz deyil (başqa saytlara toxunmur, noindex-dir), amma real production mühitinə ilk toxunuşdur — hər addım istifadəçiyə izah edilərək aparılır.
8. **Cloudflare qərarı və (qərar müsbətdirsə) quraşdırılması.**
9. **DNS/domen köçürülməsi, real `zavod.az`-ın canlı açılması, test domenin noindex-dən çıxarılması.** **GERİ DÖNMƏZ/İCTİMAİ TƏSİRLİ** — hər biri üçün ayrıca, konkret təsdiq alınır, susulmur.

---

## Qeyd — gizli məlumat

`.env` (production sirlər) bu sessiyada heç vaxt çap olunmur, commit edilmir, chat-da göstərilmir. İstifadəçinin qərarına görə bu sirlər özü tərəfindən cPanel File Manager-də doldurulacaq.
