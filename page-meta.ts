// The page's title, description and share image in each language and on
// each screen. The app is one page; the build writes it out for `/` (in
// both languages), `/ja` and `/en`, and each screen under them (`/ja/works`,
// see vite.config.ts), so a link someone shares carries the card in their
// language and names the screen (the app keeps the address on the viewer's
// language and screen, see use-url-sync.ts).
export const SITE = "https://tva.solclarus.me";

export interface PageMeta {
  lang: string;
  path: string;
  // The same screen in each language, for hreflang.
  alternates?: { ja: string; en: string; root: string };
  // The tab's title.
  title: string;
  // A shared link's card's title, where it says more than the tab; else the
  // tab's.
  shareTitle?: string;
  description: string;
  image: string;
  imageAlt: string;
}

export const PAGES: Record<"root" | "ja" | "en", PageMeta> = {
  root: {
    lang: "en",
    path: "/",
    title: "TVA — Timeline Viewing Assistant",
    description:
      "Marvel watch order · マーベル視聴順マップ — Marvel: where to start? An unofficial, fan-made map of how the MCU, X-Men, every Spider-Man and the Defenders connect. マーベル、どれから観る？ 作品のつながりがひと目でわかる非公式マップ。",
    image: "og.png",
    imageAlt: "TVA's map of how Marvel works connect, with the question: Marvel, where to start?",
  },
  ja: {
    lang: "ja",
    path: "/ja",
    title: "TVA — Timeline Viewing Assistant",
    description:
      "マーベル視聴順マップ — マーベル、どれから観る？ MCU、X-MEN、スパイダーマン、ディフェンダーズまで、作品のつながりを一枚の地図に。観たい作品を選ぶと、その前に観ておきたい作品が順番にわかる、ファンによる非公式マップです。",
    image: "og-ja.png",
    imageAlt: "マーベル作品のつながりを描いた TVA の地図と「マーベル、どれから観る？」の文字",
  },
  en: {
    lang: "en",
    path: "/en",
    title: "TVA — Timeline Viewing Assistant",
    description:
      "Marvel watch order — Marvel: where to start? The MCU, the X-Men, every Spider-Man and the Defenders on one map of how they connect. Pick a work to see what to watch first, in order. An unofficial fan project.",
    image: "og-en.png",
    imageAlt: "TVA's map of how Marvel works connect, with the question: Marvel, where to start?",
  },
};

// The screens with paths of their own, named in each language.
export const SCREENS = {
  works: { ja: "作品", en: "Works" },
  characters: { ja: "キャラクター", en: "Characters" },
  places: { ja: "舞台", en: "Places" },
  watching: { ja: "視聴記録", en: "Your progress" },
  help: { ja: "使い方", en: "How to use" },
  about: { ja: "このサイトについて", en: "About" },
  settings: { ja: "設定", en: "Settings" },
} as const;

// A screen's title is the app's name and then its own, short enough for a
// tab.
export const screenTitle = (lang: "ja" | "en", screen: keyof typeof SCREENS) =>
  `TVA | ${SCREENS[screen][lang]}`;

export function screenPage(lang: "ja" | "en", screen: keyof typeof SCREENS): PageMeta {
  const home = PAGES[lang];
  return {
    ...home,
    path: `/${lang}/${screen}`,
    title: screenTitle(lang, screen),
    shareTitle: screenTitle(lang, screen),
    alternates: { ja: `/ja/${screen}`, en: `/en/${screen}`, root: "/" },
  };
}

const attr = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

// Rewrites the built index.html's head for one page. Each pattern must
// match once; a change to index.html that breaks one fails the build.
export function localize(html: string, page: PageMeta): string {
  const url = `${SITE}${page.path}`;
  const alternates = page.alternates ?? { ja: "/ja", en: "/en", root: "/" };
  const swaps: Array<[RegExp, string]> = [
    [/<html lang="[^"]*">/, `<html lang="${page.lang}">`],
    [/<title>[^<]*<\/title>/, `<title>${page.title}</title>`],
    [/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${attr(page.description)}$2`],
    [
      /(<meta\s+property="og:title"\s+content=")[^"]*(")/,
      `$1${attr(page.shareTitle ?? page.title)}$2`,
    ],
    [/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${attr(page.description)}$2`],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:image" content=")[^"]*(")/, `$1${SITE}/${page.image}$2`],
    [/(<meta\s+property="og:image:alt"\s+content=")[^"]*(")/, `$1${attr(page.imageAlt)}$2`],
    [
      /<link rel="canonical" href="[^"]*" \/>/,
      `<link rel="canonical" href="${url}" />` +
        `<link rel="alternate" hreflang="ja" href="${SITE}${alternates.ja}" />` +
        `<link rel="alternate" hreflang="en" href="${SITE}${alternates.en}" />` +
        `<link rel="alternate" hreflang="x-default" href="${SITE}${alternates.root}" />`,
    ],
  ];
  for (const [pattern, replacement] of swaps) {
    if (!pattern.test(html)) throw new Error(`page-meta: no match for ${pattern}`);
    html = html.replace(pattern, replacement);
  }
  return html;
}

// Screens that show one person's own marks or settings: nothing there for
// a search engine.
const PRIVATE_SCREENS = new Set<keyof typeof SCREENS>(["watching", "settings"]);

// Every public address, for sitemap.xml: home in both languages and each
// screen under them.
export function sitemapPaths(): string[] {
  const screens = (Object.keys(SCREENS) as Array<keyof typeof SCREENS>).filter(
    (screen) => !PRIVATE_SCREENS.has(screen),
  );
  return [
    PAGES.root.path,
    ...(["ja", "en"] as const).flatMap((lang) => [
      PAGES[lang].path,
      ...screens.map((screen) => screenPage(lang, screen).path),
    ]),
  ];
}

export function sitemap(): string {
  const urls = sitemapPaths()
    .map((path) => `  <url><loc>${SITE}${path === "/" ? "/" : path}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
