// Draws the share images (public/og.png, og-ja.png, og-en.png): the app's
// home as it looks a little way in, behind a line asking where to start,
// with the mark and the name and no address (the link shows it already).
// Run against a build being served:
//
//   pnpm build && pnpm preview &
//   node scripts/og.ts [http://localhost:4173/]
//
// It uses the e2e tests' Chromium. Japanese is set in the system's
// Japanese face, so run it where one is installed (macOS has Hiragino).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:4173/";
const PUBLIC = fileURLToPath(new URL("../public/", import.meta.url));

// The Infinity Saga watched up to Endgame, so home shows a journey under way.
const WATCHED = [
  "iron-man",
  "incredible-hulk",
  "iron-man-2",
  "thor",
  "captain-america-first-avenger",
  "avengers",
  "iron-man-3",
  "thor-dark-world",
  "captain-america-winter-soldier",
  "guardians-of-the-galaxy",
  "avengers-age-of-ultron",
  "ant-man",
  "captain-america-civil-war",
  "doctor-strange",
  "guardians-of-the-galaxy-vol-2",
  "spider-man-homecoming",
  "thor-ragnarok",
  "black-panther",
  "avengers-infinity-war",
  "ant-man-and-the-wasp",
  "captain-marvel",
  "avengers-endgame",
];

interface Card {
  file: string;
  // The app's language in the picture.
  locale: "ja" | "en";
  lang: string;
  headline: string[];
  sub: string;
  // What TVA is, over the headline.
  eyebrow: string;
}

const CARDS: Card[] = [
  {
    file: "og-ja.png",
    locale: "ja",
    lang: "ja",
    headline: ["マーベル、", "どれから観る？"],
    sub: "MCU、X-MEN、スパイダーマンまで。作品のつながりがひと目でわかる視聴順マップ。",
    eyebrow: "マーベル視聴順マップ",
  },
  {
    file: "og-en.png",
    locale: "en",
    lang: "en",
    headline: ["Marvel:", "where to start?"],
    sub: "The MCU, the X-Men, every Spider-Man: how it all connects, on one map.",
    eyebrow: "Marvel watch order",
  },
  {
    file: "og.png",
    locale: "en",
    lang: "ja",
    headline: ["マーベル、", "どれから観る？"],
    sub: "Marvel: where to start? How the MCU, the X-Men and every Spider-Man connect.",
    eyebrow: "Marvel watch order · マーベル視聴順マップ",
  },
];

const escape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function template(card: Card, shot: string, mark: string): string {
  return `<!doctype html><html lang="${card.lang}"><head><meta charset="utf-8"><style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; overflow: hidden; background: #060d17; color: #eaf6ff;
    font-family: "Geist", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", system-ui, sans-serif; }
  .shot { position: absolute; top: 40px; left: 430px; width: 1000px; border-radius: 10px;
    box-shadow: 0 0 0 1px rgba(92,214,255,.25), 0 30px 80px rgba(0,0,0,.6), 0 0 120px rgba(92,214,255,.12);
    transform: perspective(1600px) rotateY(-14deg) rotateX(4deg); transform-origin: left center; }
  .fade { position: absolute; inset: 0;
    background: linear-gradient(90deg, #060d17 0%, #060d17 33%, rgba(6,13,23,.85) 45%, rgba(6,13,23,0) 70%),
      linear-gradient(0deg, rgba(6,13,23,.9) 0%, rgba(6,13,23,0) 25%); }
  .grid { position: absolute; inset: 0; opacity: .5;
    background-image: linear-gradient(rgba(92,214,255,.05) 1px, transparent 1px),
      linear-gradient(90deg, rgba(92,214,255,.05) 1px, transparent 1px); background-size: 40px 40px; }
  .copy { position: absolute; left: 72px; top: 0; bottom: 0; width: 560px; display: flex;
    flex-direction: column; justify-content: center; gap: 26px; }
  .brand { display: flex; align-items: center; gap: 14px; font-family: ui-monospace, Menlo, monospace;
    font-size: 26px; font-weight: 700; letter-spacing: .18em; }
  .brand img { width: 48px; height: 48px; border-radius: 11px; }
  .brand small { display: block; margin-top: 4px; font-size: 14px; font-weight: 500; letter-spacing: .08em;
    color: rgba(234,246,255,.62); }
  .eyebrow { font-size: 18px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: #5cd6ff;
    margin-bottom: -14px; }
  h1 { font-size: ${card.lang === "ja" ? 76 : 72}px; line-height: 1.12; font-weight: 800;
    letter-spacing: ${card.lang === "ja" ? "-0.01em" : "-0.02em"}; }
  h1 span { display: block; }
  h1 span:last-child { color: #5cd6ff; text-shadow: 0 0 32px rgba(92,214,255,.45); }
  p { font-size: 24px; line-height: 1.5; color: rgba(234,246,255,.78); max-width: 520px; }
</style></head><body>
  <div class="grid"></div>
  <img class="shot" src="${shot}">
  <div class="fade"></div>
  <div class="copy">
    <div class="brand"><img src="${mark}"><span>TVA<small>Timeline Viewing Assistant</small></span></div>
    <div class="eyebrow">${escape(card.eyebrow)}</div>
    <h1>${card.headline.map((line) => `<span>${escape(line)}</span>`).join("")}</h1>
    <p>${escape(card.sub)}</p>
  </div>
</body></html>`;
}

const browser = await chromium.launch();
const mark = `data:image/svg+xml;base64,${readFileSync(`${PUBLIC}favicon-dark.svg`).toString("base64")}`;
const shots = new Map<string, string>();
for (const card of CARDS) {
  if (!shots.has(card.locale)) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.addInitScript(
      ({ locale, watched }) => {
        localStorage.setItem("marvel-timeline:locale", locale);
        localStorage.setItem("marvel-timeline:watched", JSON.stringify(watched));
        sessionStorage.setItem("marvel-timeline:booted", "1");
      },
      { locale: card.locale, watched: WATCHED },
    );
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(4000);
    const png = await page.screenshot();
    shots.set(card.locale, `data:image/png;base64,${png.toString("base64")}`);
    await page.close();
  }
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(template(card, shots.get(card.locale)!, mark), { waitUntil: "load" });
  writeFileSync(`${PUBLIC}${card.file}`, await page.screenshot());
  await page.close();
  console.log(`public/${card.file}`);
}
await browser.close();
