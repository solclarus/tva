import { defineConfig } from "cf/config";

// An assets-only Worker: `cf build` runs `vite build` and serves `dist` as is.
// Every screen has a page of its own (vite.config.ts), so there's no SPA
// fallback: an unknown path gets public/404.html. public/_headers sets the
// headers and the caching.
export default defineConfig({
  worker: {
    name: "tva",
    compatibilityDate: "2026-12-01",
    domains: ["tva.solclarus.me"],
    workersDev: false,
    assets: { notFoundHandling: "404-page" },
  },
});
