# SDD ledger — plan: docs/07-addim-4-ana-axtaris-plan.md

Spec: docs/02-spec.md. Branch addim-4-ana-axtaris from main 1d905b9; plan 97cb00b, spec note (designer additions → step 8) 74e3979.
Process: light (one review per task, controller verifies fixes with tests, minors batched, final opus review + one fix wave).

## Pre-flight scan

| Pair / task | Produces → consumes | Finding |
|---|---|---|
| T1 → T2 | getSearchResults / getSearchCounts / getSuggestions, SEARCH_* constants → search page + suggest route | consistent (12–96, step 12) |
| T2 → T3 | searchHref, GET /api/search/suggest {items:{name,typeLabel,href}} → HeroSearch / SearchSuggestions | consistent |
| T0 → T2, T3 | empty-state illustration 182:8177 (T2); 6 type SVGs, MagnifyingGlass 28, hero photos (T3) | T0 must land before T2 → R1 |
| T2 ↔ T3 | both edit dictionaries; T2 routes.ts; T3 factory-card, structured-data, contact page | sequential, no conflict |
| T3 → T4 | home/search DOM + data-figma hooks → targets + fixture | T4 fixture must keep steps 1–3 targets green (plan says so) |
| T1 self | tests (normalize parity, trigram, fallback) vs code (az_norm, DO-block, hasTrigram) | agrees; translate map fixed to 15→15 in plan |
| T2 self | spec note for counts / ?n exception | agrees with Controller decisions |
| T3 self | contact-section extraction + home; mid-width overflow e2e incl. factory page (step-3 minor) | agrees |
| T4 self | targets list vs Figma nodes | agrees |

- Ruling: R1 Task 0 exports (SVGs + hero photos) are done by the controller while Task 1 runs and must be committed before Task 2 is dispatched; reference PNGs before Task 4 — cost if wrong: Task 2/3 wait on the user's download approval.
Task 1: dispatched implementer (sonnet), BASE 74e3979.
Task 0: hero photo via /files/:key/images → design/manual-export/home/7e3139595967a4c9127f35b4d23ec99c41c971d7 (JPEG 3.5 MB, Figma filter saturation −0.4, same image desktop+mobile; gradient 90%: #1A1C29@0.2 → #1A1C29 at 0.83). 8 SVGs via Figma UI export (user approved): public/home/type-{zavod,fabrik,sex,emalatxana,kombinat,aqropark}.svg, public/home/search-empty.svg (292), public/icons/magnifying-glass.svg (component 98:2027, 24). Export settings removed. Commit 3a664ce. Reference PNGs still pending (before Task 4).
Task 1: implementer DONE_WITH_CONCERNS — 82d3f95; unit 242, e2e 246, perf:search gates pass (broad word median 33–37 ms, suggest <1 ms, type counts ~48 ms cached). Deviations (perf-driven, documented in docs/perf/addim-4-axtaris.md): ts_rank instead of ts_rank_cd; trigram only for ≥4 chars and when <96 exact matches; product match ≥3 chars; suggest two-phase. User's own server (PID 29656, port 3000) locks .next/standalone → implementer built in a temp worktree; not ours to stop.
Task 1: review dispatched.
Task 1: review (sonnet) — spec ✅, Approved, no Critical/Important; "agro trde" verified (word_similarity 0.7).
- Ruling: R2 accept Task 1's perf-driven deviations (ts_rank, conditional trigram net, product match ≥3 chars, two-phase suggest) — they keep the ≤50 ms gate; cost if wrong: slightly different ranking than ts_rank_cd/always-on trigram.
Task 1: minor (deferred → final wave): (1) tsquery-syntax unit test masked by 6-word limit / `g\h`; (2) comment+doc claim trigram-only hits rank below real hits is false (0.5×ws ≥0.3 > ts_rank 0.12) — fix text or scale; (3) length gates count spaces ("a b" triggers product scan); (4) test gaps: ≥96 gate, product-only + type filter, typo counts; (5) queries.ts limit not clamped to SEARCH_MAX (Task 2 clamps at call site); (6) 0008 STORED column rewrite under ACCESS EXCLUSIVE → deploy note; hasTrigram schema/search_path; (7) type counts 47.9 ms near gate, 0.6 threshold misses dropped letter in short words; (8) spec §6.2 note belongs to Task 2.
Task 1: complete (commits 74e3979..82d3f95, review clean).
Controller: stopped stray `nohup node .next/standalone/server.js` on port 3000 (PID 29656, started 11:28 by an earlier agent) with the user's OK — builds in the main checkout work again.
Task 2: dispatched implementer (sonnet), BASE 3a664ce.
Task 2: implementer DONE_WITH_CONCERNS — cf483af; unit 247, new e2e 12/12, full e2e 257 + 1 fail (factory-rating limit; two playwright runs overlapped by accident; passes alone); perf:js max 141,387 B. Controller re-runs the full e2e cleanly before Task 3.
Task 2: review dispatched.
Task 2: review (sonnet) — spec ✅, Approved, no Critical/Important.
Task 2: minor (deferred → final wave / Task 4 geometry): unrelated whitespace in az.ts; mobile "Daha çox" full width 288 vs Figma 244; grid 2/3/4 cols by breakpoint (fine at 1440/320, check mid widths); hostile-query e2e script assertion weak; e2e RED not run; card/button geometry not measured live (Task 4 visual closes it); suggest API returns trigram extras after exact hits (by design of Task 1 two-phase).
Task 2: complete (commits 3a664ce..cf483af, review clean; full e2e re-run by controller pending).
Controller verified Task 2 (cf483af): build OK, full e2e 258/258 (clean single run).
Task 0: 14 reference PNGs (1x, Figma UI export, user approved; settings removed) → design/.cache/figma-frames/<node>.png (gitignored; Task 4 copies to design/reference/<bp>/<name>.png with refOffset/crop where needed): 38-1043 1440×320, 449-13537 1440×1461 (frame 1405 + shadow), 29-720 1440×1461, 38-1216 1440×655, 560-15614 1440×551, 178-2587 1440×1603, 182-7988 1440×540, 669-18835 320×668, 682-19619 320×425 (frame 411 + shadow), 682-19721 320×425, 680-19955 320×1428, 682-18924 320×1186, 714-21241 320×3107, 715-22113 320×539. Task 0 complete.
Task 3: dispatched implementer (sonnet), BASE cf483af.
Task 3: implementer hit the 5-hour limit, resumed; then BLOCKED — Docker Desktop stopped (reboot), DB down. Status per its hand-back: home page, home queries/components, ContactSection, FactoryCard variant="carousel", websiteJsonLd/siteOrganizationJsonLd, hero-image.mts + public/home/hero-{640,960,1520}.webp (saturation 0.6), tokens hero-search/mob-type-card via EXTRA_TEXT, Button variant soft, catalog-sql exports cardColumns/DEFAULT_ORDER/PUBLISHED; typecheck+lint clean, unit 251; earlier build + home.spec 16/16 green; last edit (grid 4 cols at 1440: `min-[85rem]:` instead of being overridden by lg:grid-cols-3, also fixed in search-results.tsx from Task 2) NOT rebuilt/verified. No task-3-report.md yet.
2026-11-30: user moves to the home computer. Controller committed the Task 3 work as WIP (unverified) and wrote the handoff doc docs/08-davam-et.md; ledger copied to docs/sdd/07-addim-4-ana-axtaris-plan/ (restore to .superpowers/sdd/ at home).
