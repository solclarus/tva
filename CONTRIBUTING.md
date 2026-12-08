# Contributing

Thanks for looking. The most useful help is with the data: a work that's missing, something to watch first that's wrong, a character or a place.

[日本語の案内は下にあります。](#日本語)

## Reporting

[Open an issue](https://github.com/solclarus/tva/issues/new/choose) with the form for a data correction or a bug. A link from the site helps most: the address keeps the screen you were looking at.

## Changing the data yourself

Everything the map draws is in `src/data/`, edited by hand:

| To change                                | Edit                              |
| ---------------------------------------- | --------------------------------- |
| A work, its date, what it builds on      | `src/data/works.ts` (`dependsOn`) |
| A work left off the map, and why         | `src/data/not-on-the-map.ts`      |
| A route (a short themed path)            | `src/data/routes.ts`              |
| A character, their Earth, who plays them | `src/data/characters.ts`          |
| Who crossed to another Earth             | `src/data/crossings.ts`           |
| Where a story takes place                | `src/data/locations.ts`           |

Files that say they're generated (runtimes, logos, streaming, appearances) come from TMDB by the `pnpm fetch:*` scripts; don't edit them by hand. [docs/data.md](docs/data.md) has the rules: what goes on the map, and what to do when a work comes out.

```sh
pnpm install
pnpm dev     # see it
pnpm test    # the data rules are checked here (src/data/*.test.ts)
pnpm lint && pnpm format
```

The TMDB scripts need a TMDB API read token: with `TMDB_TOKEN` in your environment, run them with `node scripts/<script>.ts` (the `pnpm` scripts read it from the maintainer's 1Password).

What each screen does is in [docs/guide.md](docs/guide.md); a change in behavior updates its paragraph there. Commit messages start with a conventional prefix, then say what a person sees: `fix: the globe arrives drawn, with no square where it will be`.

## 日本語

いちばん助かるのはデータの修正です。作品の抜け、「先に観る作品」の誤り、キャラクターや舞台の間違いなど。

- **報告するだけなら**：[Issue](https://github.com/solclarus/tva/issues/new/choose) の「データの修正」フォームからどうぞ。サイトのリンクを貼ってもらえると確実です（アドレスに見ていた画面の状態が残ります）。
- **自分で直すなら**：データはすべて `src/data/` にあり、上の表のファイルを手で編集します。`pnpm test` でデータのルール（地図に載せる基準など）を確認できます。ルールの詳細は [docs/data.md](docs/data.md)（英語）にあります。
