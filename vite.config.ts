import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

import { localize, PAGES, SCREENS, screenPage, sitemap } from "./page-meta.ts";

// The one page, written out per language: index.html reads in both, ja.html
// and en.html (served at /ja and /en) in one, with the sitemap of them all.
// See page-meta.ts.
function localizedPages(): Plugin {
  return {
    name: "localized-pages",
    // After Vite has written index.html into the bundle.
    enforce: "post",
    apply: "build",
    generateBundle(_, bundle) {
      const index = bundle["index.html"];
      if (index?.type !== "asset") throw new Error("localized-pages: no index.html");
      const html = String(index.source);
      index.source = localize(html, PAGES.root);
      for (const lang of ["ja", "en"] as const) {
        this.emitFile({
          type: "asset",
          fileName: `${lang}.html`,
          source: localize(html, PAGES[lang]),
        });
        for (const screen of Object.keys(SCREENS) as Array<keyof typeof SCREENS>) {
          this.emitFile({
            type: "asset",
            fileName: `${lang}/${screen}.html`,
            source: localize(html, screenPage(lang, screen)),
          });
        }
      }
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap() });
    },
  };
}

export default defineConfig({
  // Absolute: every screen has a path of its own (`/ja/works`), and a
  // relative base would look for its files under it.
  base: "/",
  // One address for the dev server, always: busy, it stops rather than
  // move to another port.
  server: { port: 5799, strictPort: true },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss(), localizedPages()],
  resolve: {
    tsconfigPaths: true,
  },
  build: {
    rolldownOptions: {
      output: {
        // Libraries change far less often than the app and its data, so they
        // ship as separate chunks the browser can keep cached across deploys.
        advancedChunks: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "base-ui", test: /node_modules[\\/]@(base-ui|floating-ui)[\\/]/ },
            // The globe's libraries and its map of the world load only
            // with a card's places.
            {
              name: "globe",
              test: /node_modules[\\/](three|d3-geo|d3-array|internmap|topojson-client|world-atlas)[\\/]/,
            },
            { name: "vendor", test: /node_modules[\\/]/ },
          ],
        },
      },
    },
  },
});
