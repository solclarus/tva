import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { seenBlade } from "./helpers";

// Home opens on Up next: with nothing marked it asks first
// (first-steps.e2e.ts).
test.beforeEach(({ page }) => seenBlade(page));

// Checks each main screen with axe (WCAG 2 A and AA).
async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    // Works faded on purpose while another's line is lit: their contrast
    // is low by design, and the card names what's lit.
    .exclude("[data-dimmed]")
    .analyze();
  return violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
  }));
}

test("the map with a work's card and its watch-first list", async ({ page }) => {
  await page.goto("./?work=avengers&list=before:avengers");
  await expect(page.locator("[data-slot=detail-title]").first()).toBeVisible();
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
});

test("the list view", async ({ page }) => {
  await page.goto("./?view=list");
  await expect(page.locator("#list-iron-man")).toBeVisible();
  // Once the bars have faded in: mid-fade, their text reads too faint.
  await page.waitForTimeout(600);
  expect(await violations(page)).toEqual([]);
});

test("the characters view, with a character's card", async ({ page }) => {
  await page.goto("./?view=characters&list=character:peter-parker");
  await expect(page.locator("[data-slot=detail-title]").first()).toBeVisible();
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
});

test("a work's card with its characters", async ({ page }) => {
  await page.goto("./?work=avengers");
  await page.getByRole("button", { name: /Show the characters in The Avengers/ }).click();
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
});

test("a city close up, one Earth shown, with a place's card", async ({ page }) => {
  await page.goto("./en/places?scale=new-york");
  await page
    .getByRole("navigation", { name: "Earths to show" })
    .getByRole("button", { name: "Earth-616" })
    .click();
  await page.locator("[data-place-pin][aria-label=Midtown]").press("Enter");
  await expect(page.getByRole("list", { name: /^Works set in Midtown/ })).toBeVisible();
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
});

test("the View panel, with its filters", async ({ page }) => {
  // Narrower than the top bar's 1280px: the View panel.
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("./?view=map");
  await page.getByRole("button", { name: /^View:/ }).click();
  await page.waitForTimeout(400);
  expect(await violations(page)).toEqual([]);
});

test("the command palette", async ({ page }) => {
  await page.goto("./?view=map");
  await expect(page.locator('button[aria-label="Iron Man"]')).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("thor");
  await page.waitForTimeout(300);
  expect(await violations(page)).toEqual([]);
});

test("home, and home with a work's card", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("main", { name: "Home" })).toContainText("Up next");
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
  // The next work, the MCU's first: its title opens its card.
  await page
    .getByRole("main", { name: "Home" })
    .getByRole("button", { name: "Iron Man", exact: true })
    .first()
    .click();
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("Iron Man");
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
});

test("home's first question, and picking what's been seen", async ({ page }) => {
  // Nothing marked: it asks.
  await page.addInitScript(() => localStorage.removeItem("marvel-timeline:watched"));
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await expect(home).toContainText("How much Marvel have you seen?");
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
  await home.getByRole("button", { name: /^Some/ }).click();
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
});

test.describe("in the dark theme", () => {
  test.use({ colorScheme: "dark" });

  test("a work's card on the list, and home", async ({ page }) => {
    await page.goto("./?view=list&work=avengers");
    await expect(page.locator("[data-slot=detail-title]").first()).toBeVisible();
    await page.waitForTimeout(800);
    expect(await violations(page)).toEqual([]);
    await page.goto("./en");
    await expect(page.getByRole("main", { name: "Home" })).toBeVisible();
    await page.waitForTimeout(800);
    expect(await violations(page)).toEqual([]);
  });
});
