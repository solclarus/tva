<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/favicon-dark.svg" />
    <img src="public/favicon.svg" alt="" width="40" height="40" align="center" />
  </picture>
  TVA
</h1>

An unofficial map of Marvel watch order: pick a work to see what to watch before it. A static Vite + React 19 app, deployed to Cloudflare at **https://tva.solclarus.me**.

![TVA's home: what to watch next, how far through you are, the map of how the works connect and the places' globe](docs/images/home-en.jpg)

## Start

Node 24 and pnpm (`corepack enable`):

```sh
pnpm install
pnpm dev        # http://localhost:5799
pnpm test       # unit tests and the data rules
pnpm exec tsc   # types
```

## Where things are

| Path                   | What                                                  |
| ---------------------- | ----------------------------------------------------- |
| `src/data`             | Works, characters, places; TMDB-generated tables      |
| `src/lib`              | Pure logic and layouts, unit-tested beside it         |
| `src/components/graph` | The screens (`home/` is the home dashboard)           |
| `e2e`                  | Playwright, one spec per screen                       |
| `scripts`              | TMDB fetchers and checks, screenshots, share pictures |

- [CONTRIBUTING.md](CONTRIBUTING.md): setup, checks, e2e, pull requests ([日本語](CONTRIBUTING.md#日本語))
- [docs/principles.md](docs/principles.md): the decisions every change keeps
- [docs/guide.md](docs/guide.md): what every screen does, and the spec behind it
- [docs/data.md](docs/data.md): how the data is kept, and what goes on the map

## License

Code under [MIT](LICENSE). Titles, characters, logos and posters belong to their owners; this is a fan project, not affiliated with Marvel, Disney, Sony Pictures, Netflix or 20th Century Studios ([NOTICE](NOTICE)). This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.
