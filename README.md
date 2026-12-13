<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/favicon-dark.svg" />
    <img src="public/favicon.svg" alt="" width="40" height="40" align="center" />
  </picture>
  TVA — Timeline Viewing Assistant
</h1>

_For all titles. Always._ · [日本語](README.ja.md)

An unofficial map of Marvel watch order: the MCU and everything that ties into it, from the X-Men to every Spider-Man. Pick a work to see what to watch before it.

**https://tva.solclarus.me**

![TVA's home: what to watch next, how far through you are, the map of how the works connect and the places' globe](docs/images/home-en.jpg)

| What to watch first                                                                                          | Who lives on which Earth                                                                             | Where the stories happen                                                        |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ![The connections map with Avengers: Endgame's card and its 21 works to watch first](docs/images/map-en.jpg) | ![Every Earth as a circle of its characters, the MCU's in the middle](docs/images/characters-en.jpg) | ![The places on a holographic globe, each pin named](docs/images/places-en.jpg) |

| On a phone                                                                           | A work's card                                                                       |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| ![Home on a phone: up next, then the connections map](docs/images/phone-home-en.jpg) | ![The list on a phone with Avengers: Endgame's card open](docs/images/phone-en.jpg) |

Something wrong or missing? [Open an issue](https://github.com/solclarus/tva/issues/new/choose). [CONTRIBUTING.md](CONTRIBUTING.md) shows where the data lives, [docs/guide.md](docs/guide.md) covers every screen, and [docs/data.md](docs/data.md) how the data is kept.

## Development

Node 24 and pnpm (`corepack enable`):

```sh
pnpm install
pnpm dev      # http://localhost:5799
pnpm test     # unit tests and the data rules
```

[CONTRIBUTING.md](CONTRIBUTING.md) covers the checks, the end-to-end tests and pull requests. CI checks every pull request and deploys `main` to Cloudflare.

## License

Code: [MIT](LICENSE). Titles, characters, logos and posters belong to their owners; this is an unofficial fan project, not affiliated with Marvel, Disney, Sony Pictures, Netflix or 20th Century Studios.

Release dates and posters come from [TMDB](https://www.themoviedb.org/). This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.
