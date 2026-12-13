# CLAUDE.md

TVA — a static Vite + React 19 SPA mapping Marvel viewing order. `docs/principles.md` holds the decisions every change keeps, `docs/guide.md` maps what every screen does to the specs that pin it, and `docs/data.md` covers how the data is kept. Read the part for what you're changing. README.md stays a short front page for developers.

## Commands

- `pnpm dev` — dev server.
- `pnpm exec tsc` — typecheck (`pnpm build` runs it before `vite build`).
- `pnpm test` — vitest (unit tests sit next to the code, `*.test.ts`; data rules are checked in `src/data/*.test.ts`).
- `pnpm lint` / `pnpm format` — oxlint / oxfmt. The pre-commit hook runs both on staged files; `pnpm fix` fixes what it can.
- `pnpm test:e2e e2e/<spec>.e2e.ts` — Playwright against a fresh production build.
- `pnpm run deploy` — build and deploy with `cf` (Cloudflare's CLI, not wrangler) to tva.solclarus.me; CI does this from main.
- `node scripts/screenshots.ts [url]` — retakes the README's picture (`docs/images/home-en.jpg`) from a served app, in the dark theme.
- `node scripts/og.ts` — redraws the share pictures (`public/og*.png`) from a served build (`pnpm build && pnpm preview`). Each language's title, description and picture are in `page-meta.ts`; the build writes `index.html`, `ja.html`, `en.html` and each screen under them (`ja/works.html`…) from them.
- TMDB scripts (`check:*`, `fetch:*`) get `TMDB_TOKEN` from the environment (CI), else from 1Password via `op run --env-file .env.tpl` (`op://Dev/TMDB API/credential`); generated files in `src/data/` are never edited by hand (see `docs/data.md`).

## Checking a change

Per change: `pnpm exec tsc` and `pnpm test`. E2E only for the screen touched, one spec at a time:

| Touched                                                       | Spec                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------- |
| home (`components/graph/home/`)                               | `e2e/home.e2e.ts`                                                         |
| map, filters, zoom, view controls                             | `e2e/map.e2e.ts`                                                          |
| the card (`detail-panel.tsx`, `use-card.ts`), watched, routes | `e2e/watch-first.e2e.ts`, `e2e/card-list.e2e.ts`, `e2e/card.phone.e2e.ts` |
| list view                                                     | `e2e/list.phone.e2e.ts`, `e2e/watch-first.e2e.ts -g several`              |
| characters, places, globe, space                              | `e2e/characters.e2e.ts`                                                   |
| language switch                                               | `e2e/i18n.e2e.ts`                                                         |
| Your watching, share image                                    | `e2e/share.e2e.ts`                                                        |
| keyboard focus, phone fit, menus over the card                | `e2e/a11y.e2e.ts`, `e2e/focus.phone.e2e.ts`                               |
| colors, contrast, roles, labels                               | `e2e/axe.e2e.ts`                                                          |

Nothing matching: skip e2e. Never run the whole suite locally: it rebuilds the app and draws WebGL in software, and pins the machine. CI's `e2e` job runs all of it on every pull request. A hook (`.claude/hooks/guard-e2e.sh`) blocks a run that names no spec; `E2E_ALL=1` gets past it only when the user asks for a full run.

E2E runs with reduced motion (the globes' animation loops off) and two workers locally. A test about motion opts back in with `test.use({ reducedMotion: "no-preference" })`. Each working copy gets its own e2e port from its path (`playwright.config.ts`), so worktrees never collide; a second run in the same copy stops on the port, as it should (it would build over the first's `dist`).

## Code

- `src/data/` — works, characters, places and TMDB-generated tables. `src/lib/` — pure logic (layouts in `lib/graph/`), unit-tested. `src/components/graph/` — the app's screens; `home/` is the home dashboard. `src/components/ui/` — base-ui wrappers.
- `@/` is `src/`. React Compiler is on: no manual `useMemo`/`useCallback` for speed.
- Strings shown to people go through `src/lib/i18n.tsx`, in English and Japanese both.
- Animation durations go through `motionMs` (`src/lib/motion.ts`) so reduced motion gets 0.
- three.js (globe, space) loads only when its view is first shown; keep it out of the main chunk.
- A behavior change lands with a test that fails without it, and updates its promise in `docs/guide.md` with the test's name (`docs/guide.test.ts` fails on a name that matches no test). A promise marked **No check** is a gap: closing one is welcome. README.md changes only when a whole screen comes or goes.

## Comments

Few, and only for what the code can't say: why it's done this way, a constraint, a unit, an approach that took finding. Not what the next line does, not what a name already says, and not the feature description (that's `docs/guide.md`'s). Write them, and commit messages, in plain English prose.

## Git

- Conventional prefixes, then a plain sentence about what the person sees: `fix: the globe arrives drawn, with no square where it will be`.
- One task, one worktree, one branch: start each piece of work (and each agent session) with `git worktree add ../tva-<topic> -b <type>/<topic> origin/main`, then `pnpm install` there. Never work in a copy another session is using: check `git status` first, and if it holds changes you didn't make, stop and ask.
- A branch holds one theme. Stack commits on it; push and open a pull request when the theme is done, not per request. A request on another theme starts another worktree.
