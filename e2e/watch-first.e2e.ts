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
  await page.goto("./en/help?list=route%3Amcu-spider-man");
  await expect(title(page)).toHaveText("The MCU's Spider-Man");
  await expect(page).toHaveURL(/list=route%3Amcu-spider-man/);
  const rows = page.getByRole("list", { name: "The MCU's Spider-Man" }).locator("li");
  await expect(rows.first()).toBeVisible();

  await page.locator("#card-spider-man-homecoming button").click();
  await expect(page).toHaveURL(/work=spider-man-homecoming/);
  await page.getByRole("button", { name: "Back to The MCU's Spider-Man" }).click();
  await expect(title(page)).toHaveText("The MCU's Spider-Man");

  // ✕ closes it all, leaving the page as it was.
  await page.getByRole("button", { name: "Clear selection" }).click();
  await expect(page).not.toHaveURL(/list=|work=/);
  await expect(page.getByRole("main", { name: "How to use" })).toBeVisible();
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

test("a whole list is marked at once, and home counts it", async ({ page }) => {
  // Five works, picked in the list and marked together.
  await page.goto("./?view=list");
  await page.getByRole("button", { name: "Mark several", exact: true }).click();
  for (const id of [
    "iron-man",
    "incredible-hulk",
    "iron-man-2",
    "thor",
    "captain-america-first-avenger",
  ])
    await page.locator(`#list-${id} button`).click();
  // Each is kept as it's tapped; Done ends the marking, keeping them.
  await expect(page.locator("#list-thor button")).toContainText("(watched)");
  await page
    .getByRole("toolbar", { name: "5 changed" })
    .getByRole("button", { name: "Done" })
    .click();
  await expect(page.getByRole("toolbar", { name: /changed$/ })).toHaveCount(0);
  await expect(page.locator("#list-thor button")).toContainText("(watched)");

  // Home is where your watching shows: five works watched.
  await page.getByRole("button", { name: "TVA: home" }).click();
  await expect(page.getByRole("main", { name: "Home" }).getByText(/^5 of \d+$/)).toBeVisible();

  // In the list, a section's "Select all" marks the franchise at once, and
  // again unmarks it; saved, nothing is watched.
  await page.goto("./?view=list");
  await expect(page.getByRole("button", { name: /: MCU$/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Mark several", exact: true }).click();
  await page.getByRole("button", { name: "Select all: MCU" }).click();
  await page.getByRole("button", { name: "Deselect all: MCU" }).click();
  await page
    .getByRole("toolbar", { name: "5 changed" })
    .getByRole("button", { name: "Done" })
    .click();
  // An old link to Your watching opens home.
  await page.goto("./?list=progress");
  await expect(page.getByRole("main", { name: "Home" }).getByText(/^0 of \d+$/)).toBeVisible();
});

test("marking several works in the list keeps each as it's tapped", async ({ page }) => {
  await page.goto("./?view=list");
  const row = (id: string) => page.locator(`#list-${id} button`);
  // Starting to mark moves nothing: the posters, the sections, the page's
  // length all stay as they were.
  const layout = () =>
    page.evaluate(() => {
      const poster = document
        .querySelector("#list-iron-man button > span")!
        .getBoundingClientRect();
      const second = document.querySelectorAll("main section")[1].getBoundingClientRect();
      return {
        poster: [poster.x, poster.y, poster.width, poster.height],
        section: second.y,
        length: document.querySelector("main")!.scrollHeight,
      };
    });
  const before = await layout();
  await page.getByRole("button", { name: "Mark several", exact: true }).click();
  expect(await layout()).toEqual(before);
  // A tap flips a row instead of opening it; shift-click sets the run.
  await row("iron-man").click();
  await row("thor").click({ modifiers: ["Shift"] });
  await expect(row("incredible-hulk")).toHaveAttribute("aria-pressed", "true");
  await row("avengers").click();
  await expect(page.locator("[data-slot=detail-title]")).toHaveCount(0);
  const bar = page.getByRole("toolbar", { name: /changed$/ });
  await expect(bar).toContainText("5 changed");
  // Kept at once; a slip, tapped again, is undone and drops from the count.
  await expect(row("avengers")).toContainText("(watched)");
  await row("avengers").click();
  await expect(bar).toContainText("4 changed");
  await expect(row("avengers")).not.toContainText("(watched)");
  // Done leaves them as they are.
  await bar.getByRole("button", { name: "Done" }).click();
  await expect(bar).toHaveCount(0);
  await expect(row("iron-man-2")).toContainText("(watched)");
  await expect(row("captain-america-first-avenger")).not.toContainText("(watched)");
});

test("the card says where a work streams in Japan; About credits JustWatch", async ({ page }) => {
  await page.goto("./?work=wandavision");
  const link = page.getByRole("link", { name: /Disney Plus/ });
  await expect(link).toHaveAttribute("href", /themoviedb\.org\/tv\/85271.*watch\?locale=JP/);
  await page.goto("./en/about");
  await expect(page.getByRole("main", { name: "About" })).toContainText("JustWatch");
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
  await expect(page.getByRole("toolbar", { name: "1 changed" })).toBeVisible();
  await expect(page).not.toHaveURL(/work=/);
});

test("Everything before switches to only what a work builds on directly, and stays so", async ({
  page,
}) => {
  await page.goto("./?view=map&work=avengers-endgame");
  await page.getByRole("button", { name: /Show what to watch before Avengers: Endgame/ }).click();
  const rows = page.getByRole("list", { name: "Before Avengers: Endgame" }).locator("li");
  const scope = page.getByRole("switch", { name: "Everything before" });
  await expect(scope).toHaveAttribute("aria-checked", "true");
  const everything = await rows.count();
  await scope.click();
  await expect(scope).toHaveAttribute("aria-checked", "false");
  await expect.poll(() => rows.count()).toBeLessThan(everything);
  // The direct ones are among everything, and Infinity War is one of them.
  await expect(page.locator("#card-avengers-infinity-war")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("switch", { name: "Everything before" })).toHaveAttribute(
    "aria-checked",
    "false",
  );
});

test("a series' card lists its episodes, in Japanese over the original titles", async ({
  page,
}) => {
  await page.goto("./en/works?layout=map&work=wandavision");
  await page.getByRole("button", { name: /Show the episodes of WandaVision/ }).click();
  const episodes = page.getByRole("list", { name: "Episodes of WandaVision" }).locator("li");
  await expect(episodes).toHaveCount(9);
  await expect(episodes.first()).toContainText("Filmed Before a Live Studio Audience");

  await page.goto("./ja/works?layout=map&work=wandavision");
  await page.getByRole("button", { name: /のエピソードを表示/ }).click();
  const first = page
    .getByRole("list", { name: /のエピソード/ })
    .locator("li")
    .first();
  await expect(first).toContainText("公開収録でお送りします");
  await expect(first.locator('[lang="en"]')).toHaveText("Filmed Before a Live Studio Audience");
});

test("a click on the ground outside the card closes it", async ({ page }) => {
  await page.goto("./?view=map&work=iron-man");
  await expect(title(page)).toHaveText("Iron Man");
  // A point on the map's ground: nothing there to press, and not the card.
  const point = await page.evaluate(() => {
    for (let y = window.innerHeight - 40; y > window.innerHeight / 2; y -= 37) {
      for (let x = window.innerWidth - 40; x > window.innerWidth / 2; x -= 41) {
        const el = document.elementFromPoint(x, y);
        if (
          el &&
          !el.closest(
            'button, a, input, [role=dialog], [role=toolbar], nav, aside, [data-slot^="detail"], [data-slot="command-bar"], [data-slot="popover-content"]',
          )
        )
          return { x, y };
      }
    }
    return null;
  });
  expect(point).not.toBeNull();
  await page.mouse.click(point!.x, point!.y);
  await expect(page).not.toHaveURL(/work=/);
  await expect(title(page)).toHaveCount(0);
});

test("once anything is watched, what isn't is drawn darker on the map", async ({ page }) => {
  const dimmed = (name: string) =>
    page.locator(`button[aria-label^="${name}"] [class*="saturate-"]`);
  await page.goto("./?view=map");
  await expect(page.locator('button[aria-label="Iron Man"]')).toBeVisible();
  // Nothing watched: nothing dimmed.
  await expect(dimmed("The Incredible Hulk")).toHaveCount(0);

  await page.evaluate(() =>
    localStorage.setItem("marvel-timeline:watched", JSON.stringify(["iron-man"])),
  );
  await page.reload();
  await expect(dimmed("The Incredible Hulk")).toHaveCount(1);
  await expect(dimmed("Iron Man (watched)")).toHaveCount(0);
});
