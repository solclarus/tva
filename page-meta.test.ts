import { describe, expect, it } from "vitest";

import { SCREENS, sitemap, sitemapPaths } from "./page-meta.ts";

describe("sitemap", () => {
  it("lists home and each public screen in both languages, once each", () => {
    const paths = sitemapPaths();
    expect(paths).toContain("/");
    expect(paths).toContain("/ja");
    expect(paths).toContain("/en/works");
    expect(paths).toContain("/ja/about");
    expect(new Set(paths).size).toBe(paths.length);
    // Home, then home and five screens per language.
    expect(paths).toHaveLength(1 + 2 * (1 + Object.keys(SCREENS).length - 2));
  });

  it("leaves out the screens that are one person's own", () => {
    const paths = sitemapPaths();
    expect(paths.some((path) => /watching|settings/.test(path))).toBe(false);
  });

  it("gives whole addresses on the site", () => {
    expect(sitemap()).toContain("<loc>https://tva.solclarus.me/ja/works</loc>");
    expect(sitemap()).toMatch(/^<\?xml/);
  });
});
