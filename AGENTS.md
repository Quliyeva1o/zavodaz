# Zavod.az — agent qaydaları

- **Yeni sessiyada əvvəlcə [docs/08-davam-et.md](docs/08-davam-et.md)-ni oxu**: istifadəçinin qaydaları, nə edilib, nə qalıb, necə davam etmək.

- Bütün istifadəçi mətnləri, sənədlər, commit təsvirləri Azərbaycan dilində.
- UI Figma ilə 1:1 pikselə-piksel (docs/02-spec.md, bölmə 1.1). Ölçüləri `npm run figma:inspect -- <node-id>` ilə götür, gözlə ölçmə.
- Yoxlama iki pillədir: `npm run visual:check` (prod server 3100-də) — həndəsə: ölçü eyni, hər Figma mətninin x/y/hündürlüyü ±1px (`visual:geometry`); vizual: pixelmatch fərqi ≤ 2.5% (`visual:compare`).
- Rəng və text style yalnız `src/styles/tokens.css`-dən (generasiya: `npm run figma:tokens`).
- Next.js 16: API-lər dəyişib, şübhə olanda `node_modules/next/dist/docs/`-a bax.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
