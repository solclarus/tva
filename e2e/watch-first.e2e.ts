import { expect, test } from "@playwright/test";

const title = (page: import("@playwright/test").Page) =>
  page.locator("[data-slot=detail-title]").first();

test("the card folds out what to watch first, over the map", async ({ page }) => {
  await page.goto("./?view=map&work=avengers");
  await page.getByRole("button", { name: /Show what to watch before The Avengers/ }).click();
  await expect(page).toHaveURL(/list=before%3Aavengers/);
  // Five prerequisites, in an order that keeps each after its own.
  const rows = page.getByRole("list", { name: "Before The Avengers" }).locator("li");
  await expect(rows).toHaveCount(5);
  const ids = await rows.evaluateAll((items) => items.map((li) => li.id));
  expect(ids.indexOf("card-iron-man")).toBeLessThan(ids.indexOf("card-iron-man-2"));
  // The map stays behind it.
  await expect(page.locator('button[aria-label="Iron Man"]')).toBeAttached();

  // Picking from it moves the card to that work; ‹ steps back, list open.
  await page.locator("#card-thor button").click();
  await expect(title(page)).toHaveText("Thor");
  await expect(page).toHaveURL(/work=thor/);
  await expect(page).not.toHaveURL(/list=/);
  await page.getByRole("button", { name: "Back to The Avengers" }).click();
  await expect(title(page)).toHaveText("The Avengers");
  await expect(rows).toHaveCount(5);

  // Escape folds the list, then closes the card.
  await page.keyboard.press("Escape");
  await expect(rows).toHaveCount(0);
  await expect(page).toHaveURL(/work=avengers/);
  await page.keyboard.press("Escape");
  await expect(page).not.toHaveURL(/work=/);
});

test("a work with no prerequisites says you can start there", async ({ page }) => {
  await page.goto("./?work=iron-man");
  await expect(page.getByText("Start here")).toBeVisible();
  await expect(page.getByRole("button", { name: /Show what to watch before/ })).toHaveCount(0);
});

test("a route opens as a card, and its works lead on from it", async ({ page }) => {
  await page.goto("./?view=map");
  await page.getByRole("button", { name: /^Menu( \(filtered\))?$/ }).click();
  await page.getByRole("button", { name: "How to use" }).click();
  await page.getByRole("button", { name: /The MCU's Spider-Man/ }).click();
  await expect(title(page)).toHaveText("The MCU's Spider-Man");
  await expect(page).toHaveURL(/list=route%3Amcu-spider-man/);
  const rows = page.getByRole("list", { name: "The MCU's Spider-Man" }).locator("li");
  await expect(rows.first()).toBeVisible();

  await page.locator("#card-spider-man-homecoming button").click();
  await expect(page).toHaveURL(/work=spider-man-homecoming/);
  await page.getByRole("button", { name: "Back to The MCU's Spider-Man" }).click();
  await expect(title(page)).toHaveText("The MCU's Spider-Man");

  // ✕ closes it all, leaving the map as it was.
  await page.getByRole("button", { name: "Clear selection" }).click();
  await expect(page).not.toHaveURL(/list=|work=/);
  await expect(page.locator('button[aria-label="Iron Man"]')).toBeAttached();
});

test("watched works are marked, leave time left, and are remembered", async ({ page }) => {
  await page.goto("./?work=iron-man");
  const mark = page.getByRole("button", { name: "Mark Iron Man as watched" });
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('button[aria-label="Iron Man (watched)"]')).toBeAttached();

  // The Avengers' watch-first list counts what's left.
  await page.goto("./?work=avengers&list=before:avengers");
  await expect(page.getByText(/in all · .+ left$/)).toBeVisible();
  await expect(page.locator("#card-iron-man")).toContainText("(watched)");

  // Unmarked from its own card: nothing is left to count.
  await page.goto("./?work=iron-man");
  await mark.click();
  await expect(mark).toHaveAttribute("aria-pressed", "false");
  await page.goto("./?work=avengers&list=before:avengers");
  await expect(page.getByText(/ left$/)).toHaveCount(0);
});

test("a whole list is marked at once, and Your watching counts it", async ({ page }) => {
  // The Avengers' five prerequisites, marked together.
  await page.goto("./?work=avengers&list=before:avengers");
  await page.getByRole("button", { name: "Mark all watched" }).click();
  await expect(page.getByRole("button", { name: "Unmark all" })).toBeVisible();
  await expect(page.locator("#card-thor")).toContainText("(watched)");

  // Your watching, from the menu, is a page of its own: five works,
  // Phase 1 five in, and the five among the works watched.
  await page.getByRole("button", { name: /^Menu( \(filtered\))?$/ }).click();
  await page.getByRole("button", { name: "Your watching" }).click();
  await expect(page).toHaveURL(/\/watching(\?|$)/);
  const records = page.getByRole("main", { name: "Your watching" });
  await expect(records.getByText(/^5 \/ \d+$/)).toBeVisible();
  const phases = records.locator("section", {
    has: page.getByRole("heading", { name: "The MCU by phase" }),
  });
  await expect(phases.locator("li").first()).toContainText("Phase 15 of 6");
  await expect(
    records.getByRole("heading", { name: /^Every work · 5 of \d+ watched$/ }),
  ).toBeVisible();

  // In the list, a section's "Select all" picks the franchise to unmark at once.
  await page.goto("./?view=list");
  await expect(page.getByRole("button", { name: /: MCU$/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Pick works to mark" }).click();
  await page.getByRole("button", { name: "Select all: MCU" }).click();
  // Some are watched, so the bar's one mark first marks them all; then,
  // all watched, it unmarks them.
  await page.getByRole("toolbar").getByRole("button", { name: "Watched", exact: true }).click();
  await page.getByRole("toolbar").getByRole("button", { name: "Unwatched" }).click();
  // An old link to the progress card opens the page.
  await page.goto("./?list=progress");
  await expect(
    page.getByRole("main", { name: "Your watching" }).getByText(/^0 \/ \d+$/),
  ).toBeVisible();
});

test("picking several works in the list marks them together", async ({ page }) => {
  await page.goto("./?view=list");
  await page.getByRole("button", { name: "Pick works to mark" }).click();
  const row = (id: string) => page.locator(`#list-${id} button`);
  // A tap checks a row instead of opening it; shift-click takes the run.
  await row("iron-man").click();
  await row("thor").click({ modifiers: ["Shift"] });
  await expect(row("incredible-hulk")).toHaveAttribute("aria-pressed", "true");
  await row("avengers").click();
  await expect(page.locator("[data-slot=detail-title]")).toHaveCount(0);
  const bar = page.getByRole("toolbar");
  await expect(bar).toContainText("5 selected");

  await bar.getByRole("button", { name: "Watched", exact: true }).click();
  await expect(bar.getByRole("button", { name: "Unwatched" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bar).toHaveCount(0);
  await expect(row("iron-man-2")).toContainText("(watched)");
  await expect(row("captain-america-first-avenger")).not.toContainText("(watched)");
});

test("the card says where a work streams in Japan; About credits JustWatch", async ({ page }) => {
  await page.goto("./?work=wandavision");
  const link = page.getByRole("link", { name: /Disney Plus/ });
  await expect(link).toHaveAttribute("href", /themoviedb\.org\/tv\/85271.*watch\?locale=JP/);
  await page.getByRole("button", { name: /^Menu( \(filtered\))?$/ }).click();
  await page.getByRole("button", { name: "About" }).click();
  await expect(page.getByRole("dialog")).toContainText("JustWatch");
});

test("a long press on a work in the list starts picking, with it checked", async ({ page }) => {
  await page.goto("./?view=list");
  const avengers = page.locator("#list-avengers button");
  await avengers.evaluate((e) => e.scrollIntoView({ block: "center" }));
  const box = (await avengers.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + 30);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  // The release doesn't open the card or undo the check.
  await expect(avengers).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("toolbar", { name: "1 selected" })).toBeVisible();
  await expect(page).not.toHaveURL(/work=/);
});
