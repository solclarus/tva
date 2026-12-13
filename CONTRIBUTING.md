# Contributing

Thanks for looking. The most useful help is with the data: a work that's missing, something to watch first that's wrong, a character or a place. Code is welcome too.

[日本語の案内は下にあります。](#日本語)

## Reporting

[Open an issue](https://github.com/solclarus/tva/issues/new/choose) with the form for a data correction or a bug. A link from the site helps most: the address keeps the screen you were looking at. Issues labelled [good first issue](https://github.com/solclarus/tva/labels/good%20first%20issue) are a good place to start.

## Setup

You need Node 24 or later (`.node-version` names it) and pnpm, whose version `package.json` pins: `corepack enable` sets it up.

```sh
pnpm install   # also installs the pre-commit hook (oxlint and oxfmt on staged files)
pnpm dev       # http://localhost:5799
```

## Changing the data

Everything the map draws is in `src/data/`, edited by hand:

| To change                                | Edit                              |
| ---------------------------------------- | --------------------------------- |
| A work, its date, what it builds on      | `src/data/works.ts` (`dependsOn`) |
| A work left off the map, and why         | `src/data/not-on-the-map.ts`      |
| A route (a short themed path)            | `src/data/routes.ts`              |
| A character, their Earth, who plays them | `src/data/characters.ts`          |
| Who crossed to another Earth             | `src/data/crossings.ts`           |
| Where a story takes place                | `src/data/locations.ts`           |

Files that say they're generated (runtimes, logos, streaming, episodes, appearances) come from TMDB by the `pnpm fetch:*` scripts; don't edit them by hand. [docs/data.md](docs/data.md) has the rules: what goes on the map, and what to do when a work comes out. `pnpm test` checks them (`src/data/*.test.ts`).

The TMDB scripts need an API read access token, free from [TMDB's API settings](https://www.themoviedb.org/settings/api):

```sh
TMDB_TOKEN=<token> pnpm fetch:runtimes
```

## Changing the code

Read [docs/principles.md](docs/principles.md) first: the decisions every change keeps (picking opens in place, the address is the state, nothing leaves the browser, every word in both languages).

| Where                  | What                                                                 |
| ---------------------- | -------------------------------------------------------------------- |
| `src/components/graph` | The screens; `home/` is the home dashboard                           |
| `src/components/ui`    | Small wrappers round [Base UI](https://base-ui.com)                  |
| `src/lib`              | Pure logic, unit-tested beside it (`*.test.ts`); layouts in `graph/` |
| `src/lib/i18n.tsx`     | Every string people see, in English and Japanese both                |
| `e2e`                  | Playwright specs, one per screen                                     |
| `docs/guide.md`        | What every screen does: a change in behavior updates its paragraph   |

`@/` is `src/`. The React Compiler is on, so there's no `useMemo` or `useCallback` for speed. Animation durations go through `motionMs` (`src/lib/motion.ts`) so reduced motion gets none, and three.js (the globe, space) loads only when its view is first shown.

## Checking a change

```sh
pnpm exec tsc   # types
pnpm test       # unit tests and the data rules
pnpm lint       # oxlint (pnpm fix fixes what it can)
pnpm format     # oxfmt
```

For a change to a screen, run its end-to-end spec, one at a time: it builds the app and draws WebGL in software, so the whole suite is slow on a laptop, and CI runs all of it on every pull request.

```sh
pnpm exec playwright install chromium   # once
pnpm test:e2e e2e/map.e2e.ts
```

The specs are named for the screen they cover (`home`, `map`, `characters`, `list.phone`, `share`, `i18n`, `axe` for contrast and labels…).

## Pull requests

Work in a worktree of its own, on a branch of its own, one theme each:

```sh
git worktree add ../tva-<topic> -b fix/<topic> origin/main
cd ../tva-<topic> && pnpm install
```

Each worktree gets its own e2e port, so two can run their specs at once. Open the pull request against `main` when the theme is done; the template lists what to check. Commit messages start with a conventional prefix (`feat:`, `fix:`, `docs:`, `chore:`), then say in a plain sentence what a person sees: `fix: the globe arrives drawn, with no square where it will be`. CI checks the format, lint, unit tests, build and every e2e spec; once merged, `main` deploys to https://tva.solclarus.me.

## 日本語

いちばん助かるのはデータの修正です。作品の抜け、「先に観る作品」の誤り、キャラクターや舞台の間違いなど。コードの修正も歓迎します。

- **報告するだけなら**：[Issue](https://github.com/solclarus/tva/issues/new/choose) の「データの修正」フォームからどうぞ。サイトのリンクを貼ってもらえると確実です（アドレスに見ていた画面の状態が残ります）。
- **手元で動かすには**：Node 24 以上と pnpm（`corepack enable` で `package.json` の版が入ります）を用意し、`pnpm install` → `pnpm dev`（http://localhost:5799）。
- **データを直すなら**：データはすべて `src/data/` にあり、上の表のファイルを手で編集します。`pnpm test` でデータのルール（地図に載せる基準など）を確認できます。ルールの詳細は [docs/data.md](docs/data.md)（英語）にあります。TMDB から取る生成ファイルは手で編集せず、`TMDB_TOKEN=<トークン> pnpm fetch:…` で作り直します（トークンは TMDB の API 設定で無料で取れます）。
- **確認**：`pnpm exec tsc`、`pnpm test`、`pnpm lint`。画面を変えたときは、その画面の e2e だけを `pnpm test:e2e e2e/<spec>.e2e.ts` で一つずつ。全部は PR の CI が流します。
- **プルリクエスト**：`main` から枝を切り、`main` に向けて出します。コミットメッセージは `feat:` などの接頭辞のあとに、見た人に何が起きるかを英語の一文で。
