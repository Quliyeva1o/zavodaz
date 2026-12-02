# Tapşırıq 1 review — axtarış mühərriki (74e3979..82d3f95)

## Verdiktlər

- Spec uyğunluğu: ✅
- Tapşırıq keyfiyyəti: Approved (Critical yoxdur, Important yoxdur, 8 Minor)

Yoxlanılanlar: brief, hesabat, `search-sql.ts`, `normalize.ts`, `queries.ts`, miqrasiyalar, `schema.ts`, `catalog-sql.ts`, seed, perf skripti, hər iki test faylı. Test dəstlərini yenidən işə salmadım. Dev bazasında iki sorğu ilə yoxladım: `word_similarity('agro trde','agro trade supply') = 0.7` (`<%` true), baza `en_US.utf8`.

## Məcburi məhdudiyyətlər üzrə yoxlama

| Tələb | Nəticə |
|---|---|
| Yalnız `published` zavod; draft/hidden və draft məhsul çıxmır | OK. Hər üç budaqda `f.status='published'`; `pm` CTE-si `products.status='published'` ilə süzür və sonra `factories`-ə `status='published'` ilə qoşulur. Say sorğusunda da `cand` yenidən published zavodla birləşir. Test: hidden/draft zavod, hidden zavodun dərc olunmuş məhsulu, draft məhsul (aqro zavodu say 0). |
| İstifadəçi mətni tsquery-yə düşmür | OK. `searchTokens` yalnız `\p{L}\p{N}+`, ≤6 söz, hər söz `azNormalize`; tsquery və LIKE dəyəri bu sözlərdən qurulur (`search-sql.ts:51-53,81`), hamısı bound parametrdir. `q.trim().slice(0,100)` var. |
| JS `azNormalize` = SQL `az_norm` | OK. Eyni 15→15 xəritə (mapping, sonra `toLowerCase`). Test SQL funksiyasından keçirib müqayisə edir, Kiril də daxil. |
| Miqrasiya pg_trgm ilə və onsuz | OK dizaynca (`DO` + `EXCEPTION WHEN OTHERS`, ikinci `DO` extension-a görə gin/btree seçir). "yoxdur" yolu real quraşdırmasız sınanmayıb (hesabat bunu özü deyir); məntiq sadədir, qəbul edilir. |
| Tie-break sırası | OK. `top` CTE-də və son `ORDER BY`-da `tariff_rank desc, verified desc, created_at desc, id desc`; təkliflərdə `defaultOrder`. |
| `use cache` + `cacheLife("minutes")` + `cacheTag(FACTORIES_TAG)`, sabitlər, interfeys adları | OK. Sabitlər 2/100/12/96/6; `getSearchResults/Counts/Suggestions`, `searchFactories`, `countFactoriesByType`, `suggestFactories`, `hasTrigram`, `Suggestion` brief-dəki kimi. `trigram?` yalnız testdə fallback üçündür (brief icazə verir). |
| Perf qapısı | Hesabat və `docs/perf` rəqəmləri: nəticələr ≤ 37.3 ms, say 47.9 ms, təkliflər ≤ 0.8 ms, `products` üzərində seq scan yox. `scripts/perf/search.mts` real funksiyaları çağırıb `EXPLAIN ANALYZE` ilə ölçür və qapıları avtomatik yoxlayır (median, seq scan on products). Mən yenidən ölçmədim. |

## Brief-dən sapmaların qiyməti

1. **`ts_rank` (`ts_rank_cd` əvəzinə)**: əsaslıdır (87 ms vs 9 ms ölçülüb). Çəkilər eynidir. Heç bir tələbi pozmur.
2. **`word_similarity` yalnız tor kimi (0.5×bal), sıralamaya əlavə deyil**: əsaslıdır. Brief-in "relevantlıq + trigram" məqsədi saxlanılır. Yan təsir üçün Minor 2.
3. **Trigram yalnız ≥4 simvol və dəqiq uyğunluq < 96 olanda**: təhlükəsizdir. "agro trde" (9 simvol, sıfır dəqiq vuruş) torun içindədir, bal 0.7 ≥ 0.6. Say, nəticə və tab eyni qapını işlədir (qapı tip filtrindən asılı deyil), ona görə uyğunsuzluq yoxdur. Qüsur: 4-simvoldan qısa səhv yazılış tapılmır, amma bu hallarda prefiks tsquery işləyir.
4. **Məhsul ≥3 simvol**: əsaslıdır (iki hərfli prefiks məna daşımır). Saymaq üsulu üçün Minor 3.
5. **İki mərhələli təkliflər (əvvəl ad vuruşları)**: sadələşdirmə qəbul olunandır. Brief-in "rank, sonra standart sıra" ifadəsindən fərqlidir, amma təkliflər üçün test yazılmış davranışı (relevantlıq qrupu, sonra standart sıra) təsdiqləyir. Məhdudiyyətlərdən heç birini pozmur.
6. **İki mərhələli nəticə sorğusu (dar `top` + kartlar)**: əsaslıdır (`work_mem` spill ölçülüb), davranışı dəyişmir.

Nəticə: heç bir sapma məcburi məhdudiyyəti və ya brief-dəki test hallarını pozmur.

## Tapıntılar

Critical: yoxdur.

Important: yoxdur.

Minor:

1. `tests/unit/search-normalize.test.ts:43-47`: "tsquery sintaksisi keçmir" testi öz iddiasını sübut etmir. Girişdə `g\h` JS sətrində `gh` olur və 6 söz limiti `a b c d e f`-dən sonrakıları (`'`, `\`, `<->` olan hissə daxil) kəsir. Yəni təhlükəli simvollar assert-ə çatmır. Ssenari: kimsə `searchTokens`-ı `[^\s]+`-a dəyişsə, bu test yenə yaşıl qalır. DB testi (`search-query.spec.ts:182`) tək söz və xüsusi simvolla yoxlayır, onu qismən örtür. Düzəliş: simvolları ilk 6 söz daxilinə yerləşdirmək (`"a&b |!c (d) e:* f'"`) və ayrıca `\` və `<->` halı.
2. `src/features/search/search-sql.ts:98-99` və `docs/perf/addim-4-axtaris.md:73` iddia edir ki, yalnız trigram ilə tapılan sətir "hər hansı həqiqi vuruşdan aşağı" bal alır. Bu yanlışdır: `0.5 × word_similarity ≥ 0.3`, tək-söz `ts_rank` isə çəkiyə görə təxminən 0.61 (ad), 0.24 (hüquqi ad), 0.12 (haqqında). Ssenari: "zqxalpa" kimi səhv yazılışla adı yaxın olan zavod (0.3+), mətnində dəqiq söz olan zavoddan yuxarı çıxır. Dizayn qəbul oluna bilər (səhv yazılış adı məhsul mətnindən güclüdür), amma şərh və sənəd düzəldilməlidir.
3. `search-sql.ts:49,57`: `TRIGRAM_MIN_LEN` və `PRODUCT_MIN_LEN` `norm.length`-ə (boşluqlar daxil) görə yoxlanır. "a b" (3 simvol, iki bir hərfli söz) məhsul axtarışına düşür: `a:* & e:*` yük bazasında 13 663 məhsul, 27 ms isti / 150 ms soyuq. Keşlənir və təkliflərə təsir etmir, amma mənasızdır. Düzəliş: ən uzun sözün uzunluğuna baxmaq.
4. Test boşluqları (`tests/e2e/search-query.spec.ts`): (a) "dəqiq vuruş ≥ 96 olanda trigram toru işləmir" qapısı heç bir testdə yoxdur; (b) `pm` budağı tip filtri ilə (yalnız məhsulla tapılan zavod, tip fərqli) yoxlanmayıb; (c) `countFactoriesByType` səhv yazılışla yoxlanmayıb (say/nəticə uyğunluğunun əsas sübutu); (d) "agro trde" hərfi nümunəsi əvəzinə "zqxalpha trde" var (səbəb yaxşıdır, izolasiya, amma real misal perf/manual yoxlamada olmalıdır).
5. `src/features/search/queries.ts:37-40`: `limit` `SEARCH_MAX`-a sıxılmır. `getSearchResults(q, type, 5000)` hər fərqli `limit` üçün ayrı keş girişi və böyük sorğu yaradır. Sıxma Tapşırıq 2/3-dəki çağırışçının işidir, amma burada bir sətirlik `Math.min(limit, SEARCH_MAX)` ən ucuz yerdir.
6. `drizzle/0008_search_vectors.sql:1-2`: `ADD COLUMN … GENERATED … STORED` iki cədvəli yenidən yazır və bu müddətdə `ACCESS EXCLUSIVE` kilid tutur (253 min məhsulda saniyələr). İstehsal deploy-unda bir dəfəlik, qəbuledilən, amma deploy qeydinə düşməlidir. Əlavə: `hasTrigram` extension-ı istənilən sxemdə tapır, `<%` isə `search_path`-dədir; pg_trgm başqa sxemdə quraşdırılarsa axtarış xəta verər (hostinqdə az ehtimal).
7. Mühit və risk (hesabatda var, burada təsdiq): "tip sayları" geniş sözdə 47.9 ms, yəni qapıya yaxındır və keşə söykənir; "lənveve → ləveve" kimi qısa sözdə bir hərf düşməsi 0.5 < 0.6 olduğu üçün tapılmır (eşik dəyişdirilə bilmir). Bunlar məlum məhdudiyyətdir, düzəliş tələb etmir.
8. `docs/02-spec.md` §6.2 üçün "relevantlıq sırasında keyset yoxdur" istisna qeydi (brief: "spec-ə qeyd yazılır") bu commit-də yoxdur, yalnız `docs/perf`-də və kodda qeyd olunub. Əgər qeyd sonrakı tapşırığa aiddirsə, controller izləməlidir.

## Təsdiqlənən yaxşı tərəflər

- `search_vector` heç yerdə tam sətir `select()` ilə çəkilmir (grep boşdur), generated sütun yeni sütunlar əlavə etmir.
- `toCardData` kataloqla paylaşılıb, təkrar kod yoxdur; ölü kod tapılmadı (`second: "none"`, `tsqA` istifadə olunur).
- Say, nəticə və təkliflər eyni uyğunluq qaydasından (`ownIds`/`branches`, eyni qapı) gəlir, tab sayı ilə siyahı ayrılmır.
- Test RED→GREEN sübutu hesabatdadır; DB testləri transaksiya+rollback ilə izolə olunub, unikal `zqx` sözləri fixture-ları qarışdırmır.
- Commit mətni Azərbaycan dilindədir, `Co-Authored-By` brief-dəki formadadır.
