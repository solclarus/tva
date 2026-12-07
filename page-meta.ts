// The page's title, description and share image in each language. The app
// is one page; the build writes it out three times (see vite.config.ts):
// `/` reads in both languages, `/ja` and `/en` in one, so a link someone
// shares carries the card in their language (the app keeps the address
// on the viewer's language, see use-url-sync.ts).
export const SITE = "https://tva.solclarus.me";

export interface PageMeta {
  lang: string;
  path: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
}

export const PAGES: Record<"root" | "ja" | "en", PageMeta> = {
  root: {
    lang: "en",
    path: "/",
    title: "TVA — Unofficial Marvel watch order · マーベル作品の視聴順マップ",
    description:
      "Marvel: where to start? An unofficial, fan-made map of how the MCU, X-Men, every Spider-Man and the Defenders connect. マーベル、どれから観る？ 作品のつながりがひと目でわかる非公式マップ。",
    image: "og.png",
    imageAlt: "TVA's map of how Marvel works connect, with the question: Marvel, where to start?",
  },
  ja: {
    lang: "ja",
    path: "/ja",
    title: "TVA — マーベル作品の視聴順マップ（非公式）",
    description:
      "マーベル、どれから観る？ MCU、X-MEN、スパイダーマン、ディフェンダーズまで、作品のつながりを一枚の地図に。観たい作品を選ぶと、その前に観ておきたい作品が順番にわかる、ファンによる非公式マップです。",
    image: "og-ja.png",
    imageAlt: "マーベル作品のつながりを描いた TVA の地図と「マーベル、どれから観る？」の文字",
  },
  en: {
    lang: "en",
    path: "/en",
    title: "TVA — Unofficial Marvel watch order map",
    description:
      "Marvel: where to start? The MCU, the X-Men, every Spider-Man and the Defenders on one map of how they connect. Pick a work to see what to watch first, in order. An unofficial fan project.",
    image: "og-en.png",
    imageAlt: "TVA's map of how Marvel works connect, with the question: Marvel, where to start?",
  },
};

const attr = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

// Rewrites the built index.html's head for one page. Each pattern must
// match once; a change to index.html that breaks one fails the build.
export function localize(html: string, page: PageMeta): string {
  const url = `${SITE}${page.path}`;
  const swaps: Array<[RegExp, string]> = [
    [/<html lang="[^"]*">/, `<html lang="${page.lang}">`],
    [/<title>[^<]*<\/title>/, `<title>${page.title}</title>`],
    [/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${attr(page.description)}$2`],
    [/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${attr(page.title)}$2`],
    [/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${attr(page.description)}$2`],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:image" content=")[^"]*(")/, `$1${SITE}/${page.image}$2`],
    [/(<meta\s+property="og:image:alt"\s+content=")[^"]*(")/, `$1${attr(page.imageAlt)}$2`],
    [
      /<link rel="canonical" href="[^"]*" \/>/,
      `<link rel="canonical" href="${url}" />` +
        `<link rel="alternate" hreflang="ja" href="${SITE}/ja" />` +
        `<link rel="alternate" hreflang="en" href="${SITE}/en" />` +
        `<link rel="alternate" hreflang="x-default" href="${SITE}/" />`,
    ],
  ];
  for (const [pattern, replacement] of swaps) {
    if (!pattern.test(html)) throw new Error(`page-meta: no match for ${pattern}`);
    html = html.replace(pattern, replacement);
  }
  return html;
}
