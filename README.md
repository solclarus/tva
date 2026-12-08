<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/favicon-dark.svg" />
    <img src="public/favicon.svg" alt="" width="40" height="40" align="center" />
  </picture>
  TVA — Timeline Viewing Assistant
</h1>

_For all titles. Always._ · [日本語](README.ja.md)

![TVA's home: what to watch next, how far through you are, the map of how the works connect and the places' globe](docs/images/home-en.jpg)

An unofficial, fan-made map of Marvel viewing order: the MCU, Netflix's Defenders Saga, Fox X-Men, legacy Spider-Man, the SSU, the Spider-Verse films, and the earlier films Deadpool & Wolverine brings back. Pick a work to see what to watch before it. A work outside the MCU is on the map only when it ties into it.

**Live at https://tva.solclarus.me**

| Pick a work: what to watch first                                                                             | Who lives on which Earth                                                                             | On a phone                                                               |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ![The connections map with Avengers: Endgame's card and its 21 works to watch first](docs/images/map-en.jpg) | ![Every Earth as a circle of its characters, the MCU's in the middle](docs/images/characters-en.jpg) | ![The list on a phone with a work's card open](docs/images/phone-en.jpg) |

- **Home**: what to watch next, how far through you are, and what's coming, around the connections map.
- **Works**: every work as a map of how they connect or as a list, in recommended, release or story order.
- **The card**: a work's facts, what to watch first, who's in it, and where it streams in Japan.
- **Characters**: who lives on which Earth, and who crossed to another.
- **Places**: where the stories happen, on a globe and out in space.
- **Your watching**: what you've watched, remembered on the device, shareable as a picture.

English and Japanese. Every view is kept in the URL, so any state can be shared as a link, and a work's card shares its watch-first list straight to X.

Something wrong or missing — a work, its order, a character, a place? [Open an issue](https://github.com/solclarus/tva/issues/new/choose); corrections to the data are the most welcome kind, and [CONTRIBUTING.md](CONTRIBUTING.md) shows where each piece of it lives.

[docs/guide.md](docs/guide.md) covers every screen in full, and [docs/data.md](docs/data.md) covers how the data is kept, including what goes on the map and what to do when a work comes out.

## Development

```sh
pnpm install
pnpm dev                       # dev server
pnpm test                      # unit tests
pnpm test:e2e e2e/home.e2e.ts  # browser tests for one screen (Playwright)
pnpm lint && pnpm format       # oxlint / oxfmt
```

A pre-commit hook fixes and formats staged files. CI runs every check, including an axe check of each main screen in both themes, on every push and pull request.

The site is an assets-only Cloudflare Worker (`cloudflare.config.ts`) deployed with Cloudflare's `cf` CLI. CI deploys `main` once its checks pass, and again every Monday so streaming stays current; `pnpm run deploy` does it by hand after `cf auth login`. The old GitHub Pages address forwards here.

## License & credits

Source code: [MIT](LICENSE). The license doesn't extend to film and series titles, characters, logos, or posters, which belong to their owners; this is an unofficial fan project, not affiliated with Marvel, Disney, Sony Pictures, Netflix, or 20th Century Studios.

Release dates and posters come from [TMDB](https://www.themoviedb.org/). This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB. The same notices are shown in the app's About dialog.
