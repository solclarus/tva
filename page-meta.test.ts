import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { localize, PAGES, SCREENS, screenPage, SITE, sitemap, sitemapPaths } from "./page-meta.ts";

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

describe("each page's head", () => {
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const pages = [
    PAGES.root,
    PAGES.ja,
    PAGES.en,
    ...(["ja", "en"] as const).flatMap((lang) =>
      (Object.keys(SCREENS) as Array<keyof typeof SCREENS>).map((screen) =>
        screenPage(lang, screen),
      ),
    ),
  ];

  it.each(pages.map((page) => [page.path, page]))(
    "%s has its own title, description and picture",
    (_, page) => {
      const head = localize(html, page);
      expect(head).toContain(`<html lang="${page.lang}"`);
      expect(head).toContain(`<title>${page.title}</title>`);
      expect(head).toContain(`content="${SITE}${page.path === "/" ? "/" : page.path}"`);
      expect(head).toContain(`content="${SITE}/${page.image}"`);
      expect(head).toContain(
        `<link rel="canonical" href="${SITE}${page.path === "/" ? "/" : page.path}" />`,
      );
      expect(head).toMatch(/hreflang="ja"[^>]*\/ja/);
      expect(head).toMatch(/hreflang="en"[^>]*\/en/);
    },
  );

  it("names each screen in its tab, short", () => {
    expect(screenPage("ja", "works").title).toBe("TVA | 作品");
    expect(screenPage("en", "about").title).toBe("TVA | About");
  });
});

describe("the name", () => {
  it("spells out what TVA stands for in home's tab and link title, in both languages", () => {
    for (const page of [PAGES.root, PAGES.ja, PAGES.en]) {
      expect(page.title).toBe("TVA — Timeline Viewing Assistant");
      expect(page.shareTitle).toBeUndefined();
    }
  });

  it("says what TVA is apart from the title, at the description's start", () => {
    expect(PAGES.en.description.startsWith("Marvel watch order")).toBe(true);
    expect(PAGES.ja.description.startsWith("マーベル視聴順マップ")).toBe(true);
    expect(PAGES.root.description.startsWith("Marvel watch order · マーベル視聴順マップ")).toBe(
      true,
    );
  });
});
