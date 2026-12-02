# Axtarış sorğularının performansı (Addım 4, Tapşırıq 1)

## Mühit və üsul

- Mühit: Windows 11, Docker-də PostgreSQL 13 (`localhost:5442`), ayrıca `zavod_load` bazası. Dev bazası (`zavod`) toxunulmazdır. `pg_trgm` quraşdırılıb.
- Məlumat: `npm run db:seed-load` (`mulberry32(42)`, deterministik), bu addımda axtarış üçün yenilənib (`scripts/seed/load-words.ts`):
  - 20 000 zavod (16 991 `published`); adlar real söz siyahılarından (Azərbaycan hərfləri daxil): 40% uydurma ad + sektor + tip ("Lənveve kimya təsərrüfatı"), 40% yer adı + sektor + tip, 20% marka adları; yarısında hüquqi ad; "Haqqında" mətni iki cümlədir;
  - zavod mətnlərində sözlər qeyri-bərabər seçilir (siyahının əvvəlindəkilər çox): "çay" 4 526 zavodun öz mətnində var;
  - 253 645 məhsul (228 422 `published`); sektor sözü bərabər paylanır (hər biri ~2%): "çay" 5 800–7 700 məhsulda, 4 500 zavodda, məhsul və öz mətni birlikdə 8 872 zavodda (dərc olunmuşların 52%-i);
  - seed sonunda `vacuum analyze`.
- Ölçmə: `npm run perf:search` (`scripts/perf/search.mts`). Skript tətbiqin real funksiyalarını (`search-sql.ts`) işlədir, drizzle-in göndərdiyi hər `SELECT`/`WITH` sorğusunu tutur və eyni parametrlərlə `EXPLAIN (ANALYZE, BUFFERS)` ilə 5 dəfə işlədir. Sorğu sözləri bazadan seçilir: nadir söz (uydurma ad) və səhv yazılış (adın ilk iki sözü, ikincidən bir hərf düşmüş).
- Qapı: SQL medianı ≤ 50 ms (təkliflər ≤ 20 ms) və `products` üzərində seq scan yoxdur.
- `media` cədvəli yük bazasında boşdur, ona görə planda `media` üzərində seq scan görünür; real məlumatda `media_pkey` istifadə olunur.
- Divar vaxtı tətbiq tərəfdəki ölçüdür (bağlantı gediş-gəlişi daxil); qapı SQL vaxtıdır. Maşın yüklənəndə rəqəmlər ±30% dəyişir.

## Nəticələr (ikinci işə salma, hər ikisi qapıdan keçdi)

| Sorğu | Nəticə | SQL median, ms | Divar ilk / median, ms | Plan |
|---|---|---|---|---|
| geniş söz “çay” (12) | 12 | 33.5 | 38.1 / 33.5 | `products_search_gin`, `factories_search_gin`, `factories_pub_default_idx` |
| geniş söz “çay”, 96 nəticə | 96 | 37.3 | 29.7 / 31.0 | eyni |
| geniş söz, 4+ hərf “meyvə” | 12 | 33.7 | 34.4 / 31.8 | eyni + `factories_name_trgm_idx` (ad budağı) |
| geniş söz + tip filtri | 12 | 20.4 | 23.1 / 24.3 | `factories_pub_type_idx` |
| iki geniş söz “bakı çay” | 12 | 11.3 | 14.9 / 17.9 | |
| qısa prefiks “ba” | 12 | 9.2 | 10.8 / 11.4 | `factories_search_gin` (məhsul budağı 3 hərfdən başlayır) |
| nadir söz | 2 | 0.8 | 7.7 / 7.6 | |
| səhv yazılış (“salyan maaron” kimi) | 1 | 0.7 | 6.2 / 5.8 | trigram `factories_name_trgm_idx` |
| tapılmayan söz | 0 | 0.3 | 5.1 / 4.5 | |
| tip sayları “çay” | 8 872 | 47.9 | 23.2 / 27.6 | `factories_pub_type_idx`, `*_search_gin` |
| tip sayları, nadir söz | 2 | 3.5 | 6.8 / 6.8 | |
| təkliflər “ba”, “çay”, “meyvə”, “şək” | 6 | 0.15–0.8 | 2.3–3.3 | `factories_pub_default_idx` (ad vuruşları standart sıra indeksindən) |
| təkliflər, nadir söz | 6 | 0.1 | 2.3 / 2.9 | `factories_search_gin` |
| təkliflər, səhv yazılış | 1 | 0.6 | 8.0 / 8.6 | `factories_search_gin` + trigram |
| təkliflər “agro tra” | 6 | 0.4 | 4.5 / 4.4 | |

"tip sayları" ən ağır haldır (50 ms-ə yaxın): nəticənin 52%-ni sayır. Say yalnız default tab və "Daha çox" düyməsi üçündür və `use cache` ilə keşlənir (`getSearchCounts`), yəni hər sorğu sözü üçün bir dəfə işləyir.

## Qərarlar və brief-dən fərqlər (hamısı ölçü ilə əsaslandırılıb)

1. **`ts_rank`, `ts_rank_cd` yox.** Prefiks sorğusunda (`çay:*`) `ts_rank_cd` 4 526 sətir üçün 87 ms çəkir (sətir başına ~19 µs), `ts_rank` 9 ms. Çəkilər eynidir (ad 1.0, hüquqi ad 0.4, haqqında 0.2). Geniş sözün sıralanması yalnız `ts_rank` ilə 50 ms-ə sığır.
2. **Trigram sıralamaya əlavə edilmir, yalnız səhv yazılış toru kimi işləyir.** Hər sətir üçün `word_similarity` əlavə etmək geniş sözdə +40 ms idi. İndi: tsquery uyğunluğu `ts_rank` ilə, yalnız trigram ilə tapılan sətir `0.5 × word_similarity` ilə qiymətləndirilir (fuzzyGate-in 0.3 həddi ilə ən az 0.15) — bu, zəif həqiqi vuruşu (yalnız "haqqında"da, ts_rank ~0.1) keçə bilər; bilinən, qəbul edilmiş sıralama nüansıdır (R2), bug deyil. Məhsul uyğunluğu bonusu 0.1-dir.
3. **Səhv yazılış toru (trigram) yalnız şərtlərlə işləyir:**
   - sorğu ≥ 4 hərfdir (qısa sorğuda trigram prefiks axtarışının bahalı təkrarıdır, indeks cədvəlin çoxunu oxuyur);
   - dəqiq uyğunluqların (zavodun öz mətni + məhsul) sayı `SEARCH_MAX`-dan (96) azdır. Say tip filtrindən asılı deyil, ona görə tablar, say və nəticələr üst-üstə düşür. Geniş sorğuya tor lazım deyil, onsuz trigram indeksi ~14 ms əlavə edirdi.
4. **Məhsul uyğunluğu ≥ 3 hərfli sorğuda işləyir.** İki hərfli prefiks bütün məhsulların yarısına uyğun gəlir (22 500 sətir, ~30 ms) və məna daşımır.
5. **Təkliflər iki mərhələlidir.** Əvvəl adı vuran zavodlar standart sıra indeksindən `LIMIT 6` ilə götürülür (geniş prefiksdə 0.2 ms); 6-dan azdırsa, qalanı indeksli namizəd çoxluğundan tamamlanır. Brief-dəki "rank, sonra standart sıra"dan fərq: ad vuran zavodlar əvvəl, qalanlar sonra gəlir, hər qrupda standart sıra.
6. **Nəticə sorğusu iki mərhələlidir.** Əvvəl dar sətirlərdə (id, bal, sıralama sütunları) `LIMIT n` qazananlar seçilir, sonra yalnız onların kartları çəkilir. Geniş "haqqında" mətnini sıralamadan keçirmək `work_mem` limitini aşıb diskə yazırdı (+40 ms).
7. **`LIMIT n`, OFFSET yox.** Relevantlıq sırasında keyset cursor mənasızdır (spec §6.2-dən istisna).

## Ölçü zamanı tapılan və düzəldilənlər

- `OR` ilə birləşmiş şərtlər seq scan-a gətirirdi: hər budaq ayrıca indeksli `SELECT`-dir, nəticə birləşdirilir.
- Budaqlarda `NOT (digər budaq)` süzgəci hər sətirdə trigram və tsquery yoxlamasını təkrarlayırdı (103 ms). İndi hər budaq öz vuruşlarını bal ilə qaytarır, təkrarlar `max(bal)` ilə birləşdirilir.
- Trigram `<%` eşiyi (0.6) qısa sözdə bir hərf düşməsini qaçırır ("lənveve" → "ləveve" = 0.56). İki sözlü və uzun adlarda ("agro trde") tapılır. Eşik hostinqdə dəyişdirilə bilməz (`ALTER DATABASE` yoxdur), buna görə olduğu kimi saxlanıb.
