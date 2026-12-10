import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Checks each main screen with axe (WCAG 2 A and AA).
async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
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

test("your watching", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("marvel-timeline:watched", JSON.stringify(["iron-man", "thor"])),
  );
  await page.goto("./?view=records");
  await expect(page.getByRole("main", { name: "Your watching" })).toBeVisible();
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
});

test("home, and home with a work's card", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("main", { name: "Home" })).toContainText("Up next");
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
  await page
    .getByRole("main", { name: "Home" })
    .getByRole("button", { name: "Open", exact: true })
    .first()
    .click();
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("Iron Man");
  await page.waitForTimeout(800);
  expect(await violations(page)).toEqual([]);
});

test.describe("in the dark theme", () => {
  test.use({ colorScheme: "dark" });

  test("a work's card on the list, and Your watching", async ({ page }) => {
    await page.goto("./?view=list&work=avengers");
    await expect(page.locator("[data-slot=detail-title]").first()).toBeVisible();
    await page.waitForTimeout(800);
    expect(await violations(page)).toEqual([]);
    await page.goto("./en/watching");
    await expect(page.getByRole("main", { name: "Your watching" })).toBeVisible();
    await page.waitForTimeout(800);
    expect(await violations(page)).toEqual([]);
  });
});
