import { expect, test } from "@playwright/test";

test("with nothing marked, home asks every time how much has been seen", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  const upNext = home.getByRole("region", { name: "Up next" });
  await expect(home).toContainText("How much Marvel have you seen?");
  await expect(upNext).toHaveCount(0);
  // What's coming shows all the same.
  await expect(home.getByRole("region", { name: "Coming up" })).toBeVisible();
  await page.reload();
  await expect(home).toContainText("How much Marvel have you seen?");
  // Done needs something marked: there's no next work to go on to before.
  await home.getByRole("button", { name: /^Some/ }).click();
  await expect(home.getByRole("button", { name: "Done" })).toBeDisabled();
  await home.getByRole("button", { name: "Iron Man", exact: true }).click();
  await home.getByRole("button", { name: "Done" }).click();
  await expect(upNext).toBeVisible();
  await page.reload();
  await expect(upNext).toBeVisible();
});

test("most of the MCU marks it all, and Up next goes on past it, not back to 1998", async ({
  page,
}) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: /Most of the MCU/ }).click();
  // Every phase marked, each ready to be taken off again.
  await expect(home.getByRole("button", { name: "None: Phase 1" })).toBeVisible();
  await expect(home.getByRole("button", { name: "None: One-Shots" })).toBeVisible();
  // A missed film taken off.
  await home.getByRole("button", { name: "Eternals", exact: true }).click();
  await home.getByRole("button", { name: "Done" }).click();
  await expect(home.getByRole("button", { name: "Mark Eternals as watched" })).toBeVisible();
  await expect(home.getByRole("button", { name: "Mark Blade as watched" })).toHaveCount(0);
});

test("some: a tap marks one work, a phase's or franchise's button all of it", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: /^Some/ }).click();
  const ironMan = home.getByRole("button", { name: "Iron Man", exact: true });
  await expect(ironMan).toHaveAttribute("aria-pressed", "false");
  await ironMan.click();
  await expect(ironMan).toHaveAttribute("aria-pressed", "true");
  await expect(home).toContainText("1 picked");
  await home.getByRole("button", { name: "All: Phase 2" }).click();
  await expect(home.getByRole("button", { name: "None: Phase 2" })).toBeVisible();
  // Beyond the MCU too.
  await home.getByRole("button", { name: "All: X-Men (Fox)" }).click();
  await expect(home.getByRole("button", { name: "None: X-Men (Fox)" })).toBeVisible();
  // Marks made while answering don't end it: it waits for Done.
  await expect(home).toContainText("Tap what you've seen");
});

test("nearly everything marks every work out, to take off what was missed", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: /Nearly everything/ }).click();
  await expect(home.getByRole("button", { name: "None: Legacy Marvel" })).toBeVisible();
  await home.getByRole("button", { name: "Done" }).click();
  await expect(home.getByRole("region", { name: "Up next" })).toBeVisible();
});

test("picking opens its tile out over the map; Back closes it, marking nothing", async ({
  page,
}) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  const map = home.getByRole("region", { name: "Works", exact: true });
  await expect(map).toBeVisible();
  await home.getByRole("button", { name: /^Some/ }).click();
  await expect(map).toBeHidden();
  await home.getByRole("button", { name: "Iron Man", exact: true }).click();
  await home.getByRole("button", { name: "Back" }).click();
  // The question again, its tile its own size, nothing marked.
  await expect(home).toContainText("How much Marvel have you seen?");
  await expect(map).toBeVisible();
  await expect(home).toContainText("0 of");
});

test("what's picked is marked only with Done: leaving marks nothing", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: /Most of the MCU/ }).click();
  await expect(home.getByRole("button", { name: "None: Phase 1" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("marvel-timeline:watched"))).toBeNull();
  await page.reload();
  await expect(home).toContainText("How much Marvel have you seen?");
});

test("with everything out watched, Up next shows what comes out next", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: /Nearly everything/ }).click();
  await home.getByRole("button", { name: "Done" }).click();
  const upNext = home.getByRole("region", { name: "Up next" });
  await expect(upNext).toContainText("You've seen everything that's out");
  // Not out yet: no switch to mark it, how long until it is instead.
  await expect(upNext.getByRole("button", { name: /^Mark .+ as watched$/ })).toHaveCount(0);
  await expect(upNext).toContainText(/in \d+ days|tomorrow|out today/);
  // Under it, what comes out after it, soonest first.
  await expect(upNext.getByRole("list", { name: "Coming up" })).toBeVisible();
});

test("hardly any leads to the routes; picking one opens it", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: /Hardly any/ }).click();
  await home
    .getByRole("region", { name: "Getting started" })
    .getByRole("button", { name: /^The Avengers/ })
    .click();
  await expect(page).toHaveURL(/list=route/);
});

test("clearing every mark in Settings asks again", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: /^Some/ }).click();
  await home.getByRole("button", { name: "Iron Man", exact: true }).click();
  await home.getByRole("button", { name: "Done" }).click();
  await expect(home.getByRole("region", { name: "Up next" })).toBeVisible();
  await page.goto("./en/settings");
  await page.getByRole("button", { name: "Clear all watched marks" }).click();
  await page.getByRole("button", { name: "Clear them all?" }).click();
  await page.goto("./");
  await expect(page.getByRole("main", { name: "Home" })).toContainText(
    "How much Marvel have you seen?",
  );
});
