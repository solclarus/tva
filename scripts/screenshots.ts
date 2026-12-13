// Takes the README's picture (docs/images/home-en.jpg) in the dark theme,
// partway through the Infinity Saga. Run against the app being served:
//
//   pnpm dev &   (or pnpm build && pnpm preview &)
//   node scripts/screenshots.ts [http://localhost:5799/]
//
// It uses the e2e tests' Chromium.
import { fileURLToPath } from "node:url";

import { chromium, devices, type Page } from "@playwright/test";

const BASE = new URL(process.argv[2] ?? "http://localhost:5799/");
const OUT = fileURLToPath(new URL("../docs/images/", import.meta.url));

// Up to Endgame watched, the One-Shots too, so home shows a journey under
// way with a film up next.
const WATCHED = [
  "one-shot-the-consultant",
  "one-shot-thors-hammer",
  "one-shot-item-47",
  "one-shot-agent-carter",
  "one-shot-all-hail-the-king",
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

interface Shot {
  name: string;
  path: string;
  phone?: boolean;
  // How long the view takes to settle (globes turning, the map fitting).
  wait?: number;
}

const SHOTS: Shot[] = [{ name: "home", path: "" }];

const browser = await chromium.launch();
for (const locale of ["en"] as const) {
  for (const shot of SHOTS) {
    const context = await browser.newContext(
      shot.phone
        ? { ...devices["iPhone 15"], colorScheme: "dark" }
        : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: "dark" },
    );
    const page: Page = await context.newPage();
    await page.addInitScript(
      ({ locale, watched }) => {
        localStorage.setItem("marvel-timeline:locale", locale);
        localStorage.setItem("marvel-timeline:theme", "dark");
        localStorage.setItem("marvel-timeline:watched", JSON.stringify(watched));
      },
      { locale, watched: WATCHED },
    );
    await page.goto(new URL(`/${locale}${shot.path}`, BASE).href, { waitUntil: "networkidle" });
    await page.waitForTimeout(shot.wait ?? 4000);
    const file = `${OUT}${shot.name}-${locale}.jpg`;
    await page.screenshot({ path: file, type: "jpeg", quality: 82 });
    console.log(file);
    await context.close();
  }
}
await browser.close();
