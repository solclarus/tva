import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import { chooseLocale, LOCALE_KEY } from "./i18n";
import { chooseTheme, THEME_KEY } from "./theme";

describe("the language", () => {
  it("is the one picked in Settings, whatever the link says", () => {
    expect(chooseLocale("en", "/ja/works", "ja-JP")).toBe("en");
    expect(chooseLocale("ja", "/en", "en-US")).toBe("ja");
  });

  it("else the link's /ja or /en", () => {
    expect(chooseLocale(null, "/ja/works", "en-US")).toBe("ja");
    expect(chooseLocale(null, "/en.html", "ja-JP")).toBe("en");
  });

  it("else the browser's: Japanese for any ja, English otherwise", () => {
    expect(chooseLocale(null, "/", "ja-JP")).toBe("ja");
    expect(chooseLocale(null, "/", "JA")).toBe("ja");
    expect(chooseLocale(null, "/", "fr-FR")).toBe("en");
    expect(chooseLocale("de", "/javelin", "en")).toBe("en");
  });
});

describe("the theme", () => {
  it("is the one picked, else the system's", () => {
    expect(chooseTheme("dark", true)).toBe("dark");
    expect(chooseTheme("light", false)).toBe("light");
    expect(chooseTheme(null, true)).toBe("light");
    expect(chooseTheme("sepia", false)).toBe("dark");
  });
});

// index.html and public/404.html pick the theme (and the 404 the language)
// in an inline script, before any of the app loads. Run each against every
// case and hold it to the app's own rule.
function runInline(
  file: string,
  env: { saved: Record<string, string>; path: string; browser: string; systemLight: boolean },
) {
  const html = readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)![1];
  const classes = new Set<string>();
  const root = { lang: "", classList: { add: (c: string) => classes.add(c) } };
  const document = {
    documentElement: root,
    title: "",
    querySelector: () => ({ content: "" }),
  };
  runInNewContext(script, {
    document,
    localStorage: { getItem: (key: string) => env.saved[key] ?? null },
    location: { pathname: env.path },
    navigator: { language: env.browser },
    matchMedia: () => ({ matches: env.systemLight }),
  });
  return { theme: classes.has("light") ? "light" : "dark", lang: root.lang };
}

const cases = [null, "en", "ja"].flatMap((locale) =>
  [null, "dark", "light"].flatMap((theme) =>
    ["/", "/ja/nope", "/en/nope", "/nope"].flatMap((path) =>
      ["ja-JP", "en-US"].flatMap((browser) =>
        [true, false].map((systemLight) => ({ locale, theme, path, browser, systemLight })),
      ),
    ),
  ),
);

const savedOf = (locale: string | null, theme: string | null) => ({
  ...(locale ? { [LOCALE_KEY]: locale } : {}),
  ...(theme ? { [THEME_KEY]: theme } : {}),
});

describe.each(["index.html", "public/404.html"])("%s's inline script", (file) => {
  it.each(cases)("follows the app's theme: %o", ({ locale, theme, path, browser, systemLight }) => {
    const result = runInline(file, { saved: savedOf(locale, theme), path, browser, systemLight });
    expect(result.theme).toBe(chooseTheme(theme, systemLight));
  });
});

describe("public/404.html's inline script", () => {
  it.each(cases)(
    "follows the app's language: %o",
    ({ locale, theme, path, browser, systemLight }) => {
      const result = runInline("public/404.html", {
        saved: savedOf(locale, theme),
        path,
        browser,
        systemLight,
      });
      expect(result.lang).toBe(chooseLocale(locale, path, browser));
    },
  );
});
