import { expect, test } from "@playwright/test";

import { seenBlade } from "./helpers";

// Home opens on Up next: with nothing marked it asks first
// (first-steps.e2e.ts).
test.beforeEach(({ page }) => seenBlade(page));

test("the bare address opens home, and a work opens its card right there", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await expect(home).toContainText("Up next");
  // The next work, the MCU's first: its title opens it.
  await home.getByRole("button", { name: "Iron Man", exact: true }).first().click();
  await expect(page).toHaveURL(/work=iron-man(&|$)/);
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("Iron Man");
  // Still home: going elsewhere is the bar's.
  await expect(home).toBeVisible();
  await expect(page).toHaveURL(/view=home/);
});

test("home's map and globe are pictures: they name what they show, and each opens its screen", async ({
  page,
}) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  // Nothing on them to press: the map's posters and the globe's pins are marks.
  await expect(home.locator('[aria-hidden="true"] button:not([disabled])')).toHaveCount(0);
  await expect(home.getByText(/^What .+ builds on and leads into$/)).toBeVisible();
  // The globe follows the map's work to its places (or, for a work with
  // none, shows one busy place after another).
  await expect(
    home.getByText(/^Where .+ takes place: \d+ places?$|: where \d+ works? (is|are) set$/),
  ).toBeVisible();
  // Each is a way into its screen: the map opens at the work it was showing.
  const shown = (await home.getByText(/builds on and leads into$/).textContent())!;
  await home.getByRole("button", { name: "Open the connections map" }).click();
  await expect(page).toHaveURL(/\/works\?.*layout=map/);
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText(
    shown.replace(/^What (.+) builds on and leads into$/, "$1"),
  );
  await page.goto("./");
  await page.getByRole("button", { name: "Open the places globe" }).click();
  await expect(page).toHaveURL(/\/places(\?|$)/);
  await page.goto("./");
  await page.getByRole("button", { name: "Open the characters' map" }).click();
  await expect(page).toHaveURL(/\/characters(\?|$)/);
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("home's map moves on to another work by itself", async ({ page }) => {
    await page.goto("./");
    const shown = page.getByRole("main", { name: "Home" }).getByText(/builds on and leads into$/);
    const first = await shown.textContent();
    await expect.poll(() => shown.textContent(), { timeout: 10_000 }).not.toBe(first);
  });
});

test("on a computer, home fits the screen without scrolling", async ({ page }) => {
  for (const size of [
    { width: 1366, height: 768 },
    { width: 1920, height: 1080 },
    { width: 1100, height: 760 },
  ]) {
    await page.setViewportSize(size);
    await page.goto("./");
    const home = page.getByRole("main", { name: "Home" });
    await expect(home).toContainText("Up next");
    const overflow = await home.evaluate((el) => el.scrollHeight - el.clientHeight);
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

test("marking the next work watched moves on to the one after", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: "Mark Iron Man as watched" }).click();
  await expect(
    home.getByRole("button", { name: "Mark The Incredible Hulk as watched" }),
  ).toBeVisible();
  await expect(home).toContainText("2 of");
});

test("the next work's tabs open its card with that list out", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: "Show the characters in Iron Man" }).click();
  await expect(page).toHaveURL(/work=iron-man/);
  await expect(page.getByRole("list", { name: "The characters in Iron Man" })).toBeVisible();
});

test("search opens from its button or /, and a pick from home opens its card there", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByPlaceholder("Type a command or a title")).toBeFocused();
  await page.keyboard.press("Escape");
  // Closed for good, not still fading out, before it opens again.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("/");
  // Typed once the input has focus, so no key is lost while it opens.
  await expect(page.getByPlaceholder("Type a command or a title")).toBeFocused();
  await page.keyboard.type("logan");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/work=logan/);
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("Logan");
  await expect(page.getByRole("main", { name: "Home" })).toBeVisible();
});

test("a slip marking the next work watched can be undone", async ({ page }) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home.getByRole("button", { name: "Mark Iron Man as watched" }).click();
  await expect(home).toContainText("Marked Iron Man as watched");
  await home.getByRole("button", { name: "Undo" }).click();
  await expect(home.getByRole("button", { name: "Mark Iron Man as watched" })).toBeVisible();
  await expect(home).toContainText("1 of");
});

test("home leads into the views: the story calendar, and the list to mark several", async ({
  page,
}) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await home
    .getByRole("region", { name: "Works", exact: true })
    .getByRole("button", { name: "Timeline" })
    .click();
  // The map, this device's way to show the works, on its story calendar.
  await expect(page).toHaveURL(/mode=chronology/);
  await expect(page.locator('button[aria-label="Iron Man"][data-work-id]')).toBeVisible();

  await page.getByRole("button", { name: "TVA: home" }).click();
  await home.getByRole("button", { name: "Mark several" }).click();
  await expect(page).toHaveURL(/\/works\?.*layout=list/);
  // Already marking: its bar is up.
  await expect(page.getByRole("toolbar", { name: /Tap a work/ })).toBeVisible();
});

test("a route shows how far through it the viewer is", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "marvel-timeline:watched",
      JSON.stringify(["captain-america-civil-war", "spider-man-homecoming"]),
    ),
  );
  // Routes give way on a short screen.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  await expect(
    home.getByRole("button", { name: "The MCU's Spider-Man (2 of 7 watched)" }),
  ).toBeVisible();
});

test("home and the works keep links of their own", async ({ page }) => {
  await page.goto("./?view=map&mode=release");
  await page.getByRole("button", { name: "TVA: home" }).click();
  // The works' order isn't home's: home's address leaves it out, bare.
  await expect(page).toHaveURL(/\/en$/);
  await page.reload();
  await expect(page.getByRole("main", { name: "Home" })).toBeVisible();
  // Back on the works, their order comes back into the address.
  await page.getByRole("group", { name: "Show" }).getByRole("button", { name: "Works" }).click();
  await expect(page).toHaveURL(/\/works\?.*layout=map/);
  await page.reload();
  await expect(page.getByRole("main", { name: "Home" })).toHaveCount(0);
});

test("only the works' screens carry the works' order and filters in the address", async ({
  page,
}) => {
  await page.goto("./?view=map&mode=release&media=movie");
  await expect(page).toHaveURL(/mode=release/);
  for (const view of ["Characters", "Places"]) {
    await page.getByRole("group", { name: "Show" }).getByRole("button", { name: view }).click();
    await expect(page).not.toHaveURL(/mode=|media=/);
  }
});

test("every screen but home names itself in the link", async ({ page }) => {
  await page.goto("./");
  // The address is the viewer's language; home adds nothing to it.
  await expect(page).toHaveURL(/\/en$/);
  const views = page.getByRole("group", { name: "Show" });
  await views.getByRole("button", { name: "Works" }).click();
  await expect(page).toHaveURL(/\/works\?.*layout=map/);
  await views.getByRole("button", { name: "Characters" }).click();
  await expect(page).toHaveURL(/\/characters(\?|$)/);
  // Home is the TVA mark, which says so while home is shown.
  const mark = page.getByRole("button", { name: "TVA: home" });
  await expect(mark).not.toHaveAttribute("aria-current", "page");
  await mark.click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(mark).toHaveAttribute("aria-current", "page");
  await expect(views.getByRole("button", { name: "Home" })).toHaveAttribute("aria-pressed", "true");
});

test("moving to another screen closes the card; the map and the list keep it", async ({ page }) => {
  await page.goto("./?view=map&work=iron-man");
  const title = page.locator("[data-slot=detail-title]").first();
  await expect(title).toHaveText("Iron Man");
  const views = page.getByRole("group", { name: "Show" });
  await page.getByRole("group", { name: "Layout" }).getByRole("button", { name: "List" }).click();
  await expect(title).toHaveText("Iron Man");
  await views.getByRole("button", { name: "Characters" }).click();
  await expect(page.locator("[data-slot=detail-title]")).toHaveCount(0);
});

test("each screen has a path of its own, and a link from before still opens", async ({ page }) => {
  await page.goto("./en/characters");
  await expect(page.getByRole("main", { name: "Characters" })).toBeVisible();
  await page.goto("./?view=places");
  await expect(page).toHaveURL(/\/en\/places$/);
  await expect(page.getByRole("main", { name: "Places" })).toBeVisible();
});

test("Back returns to the screen before, not through each selection or layout", async ({
  page,
}) => {
  await page.goto("./");
  const views = page.getByRole("group", { name: "Show" });
  await views.getByRole("button", { name: "Works" }).click();
  await expect(page).toHaveURL(/\/works\?/);
  // A layout and a selection on the same screen are no steps of their own.
  await page.getByRole("group", { name: "Layout" }).getByRole("button", { name: "List" }).click();
  await page.locator("#list-iron-man button").click();
  await expect(page).toHaveURL(/work=iron-man/);
  await views.getByRole("button", { name: "Characters" }).click();
  await expect(page.getByRole("main", { name: "Characters" })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/works\?.*layout=list/);
  await expect(page.locator("#list-iron-man")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("main", { name: "Home" })).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/\/works\?/);
});

test("the tab spells out TVA on home, and names each screen short", async ({ page }) => {
  await page.goto("./en");
  await expect(page).toHaveTitle("TVA — Timeline Viewing Assistant");
  await page.getByRole("complementary").getByRole("button", { name: "Works", exact: true }).click();
  await expect(page).toHaveTitle("TVA | Works");
});
