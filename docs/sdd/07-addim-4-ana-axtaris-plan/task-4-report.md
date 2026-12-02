# Tapşırıq 4 hesabatı — Figma yoxlaması, fixture, tam yoxlama

Status: DONE.

## Nə edilib
- Açıq sual #1 (Əlaqə bölməsinin 159px sürüşməsi, 1-ci addımdan bəri): **həll edildi**. Figma-ya yenidən baxanda tapıldı ki, bu, real dizayn dəyişikliyi deyilmiş — Figma-nın `/files/:key/nodes` endpoint-i bir çərçivənin (153:4374) öz qutusunu köhnəlmiş saxlayırmış (uşaqların mövqeyi düzgün idi, yalnız valideynin öz qutusu 159px səhv idi). `/files/:key` (bütöv fayl) ilə müqayisə edib təsdiqlədim. `scripts/figma/api.mts`-də `getNodes()`-u bütöv fayldan (`getFile`) oxuyacaq şəkildə dəyişdim — bu, bu bütün sinif xətanı bütün gələcək yoxlamalar üçün aradan qaldırır.
- Axtarış səhifəsinin 4 hədəfi (`search-results`, `search-empty` × desktop/mobil) `tests/visual/targets.json`-a əlavə olundu.
- Ana səhifənin 5 bölməsinin 10 hədəfi (`home-hero`, `home-recommended`, `home-zavodlar`, `home-tariffs`, `home-contact` × desktop/mobil) əlavə olundu.
- `tariffs-section.tsx`-ə `data-figma="home-tariffs-cards"` əlavə edildi (başlığın tam-en Figma qutusu kartlar qutusu ilə eyni kökdə müqayisə oluna bilmədiyi üçün).
- Yük test bazası (`zavod_load`) bu kompüterdə ilk dəfə yaradıldı (`db:seed-load --count 20000`).

## Tapılan və həll olunan məsələlər (hamısı sənədləşib, `targets.json`-dakı `*Reason` sahələrində)
- Ev səhifəsinin hər bölməsinin Figma çərçivəsi Figma-nın öz kənar boşluğu ilə **tam səhifə enindədir** (1440/320), saytda isə seçilən element artıq `<main>`-in boşluğunun içindədir (kataloq/axtarış fərqli olaraq, orada seçilən elementin özü boşluqlu idi) — hər bölmənin öz daxili uşaqlarının `union`u ilə düzəldildi (10/10).
- Mobil "hero": öz alt-çərçivəsinin 24px yuxarı padding-i var (digər bölmələrdən fərqli) — `crop` + `ignore` ilə (geometry), referens şəkli əl ilə düzgün başlanğıcdan kəsilərək (pixel compare).
- "Tövsiyə edilənlər": Figma-nın ev səhifəsi mockup-ı kartları kataloqun öz "recommended" mockup-ından **fərqli sırada** düzüb (Figma-nın öz uyğunsuzluğu) — tip etiketləri `ignore`, piksel müqayisəsi yalnız başlıq+düymə sırasına `crop`landı (kartların özü artıq kataloqun hədəfində yoxlanılır).
- Mobil kartlarda "ZAVOD"/"VIP" kimi Figma-nın özünün uyğunsuz böyük-hərf/simvol yazılışları — alias (R2/R17-nin davamı).
- Bir neçə yerdə kəsrli hündürlüyün yuvarlaqlaşması saytı 1px uzatdı — `crop` ilə bərabərləşdirildi.
- **Real xəta tapıldı və düzəldildi (kodda deyil, mühitdə):** ~2 saat əvvəl başlamış köhnə `next-server` prosesi 3100 portunu tutmuşdu, `npm run start` onu əvəz etmirdi (`pkill` ona toxunmur) — nəticədə `tariffs-cards` atributu tətbiq olunana qədər bütün testlər köhnə build-ə qarşı işləyirdi. PID ilə dayandırılıb təmiz başladıldı.

## Nəticələr
- typecheck, lint təmiz; unit 251/251.
- Tam e2e: 276/276.
- `perf:js`: 141 987 B (limit 150 000).
- `perf:catalog`, `perf:factory`, `perf:search`: hamısı hədəf daxilində (yeni yaradılan yük bazasında).
- `visual:check` (78 hədəf): geometry 75/78 OK, compare 76/78 OK. Qalan 3 — `desktop/footer`, `mobile/footer`, `desktop+mobile/product` — Tapşırıq 3-dən əvvəl artıq sənədləşmiş, bu tapşırığa aid olmayan tapıntılardır (footer: bu kompüterin render fərqi; product: 8-ci addımın "Müraciət et" əlavəsi, hələ qurulmayıb).

## Addımın "bitdi" siyahısı (plandan)
- [x] Ana səhifə 3 dildə açılır, bütün bölmələr, linklər düzgün.
- [x] Axtarış ad/hüquqi ad/haqqında/məhsul adı üzrə tapır, Azərbaycan hərflərinə dözümlü.
- [x] Canlı təkliflər (≤6, 250ms), klaviatura, JS-siz işləyir.
- [x] Axtarış səhifəsi noindex,follow; WebSite+SearchAction, Organization JSON-LD var.
- [x] perf:search ≤50ms, perf:js ≤150 000 B (ana səhifə daxil).
- [x] typecheck, lint, unit, e2e, visual:check (1–4-cü addımlar) yaşıl.

## Açıq qalan (addımın özünə aid deyil, qeyd olunur)
- Mobil məhsul kartında ad kəsilməsi — dizayn qərarı lazımdır (sənəddə əvvəldən qeyd olunub, final hesabatda istifadəçiyə sual kimi veriləcək).
