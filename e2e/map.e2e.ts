import { expect, test } from "@playwright/test";

import { opacityOf, pinch, trackErrors, zoomLabel } from "./helpers";

test("loads every work without errors", async ({ page }) => {
  const noErrors = trackErrors(page);
  // The MCU shows alone by default; this asks for every franchise.
  await page.goto(
    "./?show=legacy,x-men,mcu,defenders,marvel-tv,spider-man-legacy,ssu,spider-verse",
  );
  await expect(page.locator('button[aria-label="Iron Man"]')).toBeVisible();
  expect(await page.locator("[data-work-id]").count()).toBeGreaterThan(100);
  noErrors();
});

test("one tooltip names the poster under the pointer", async ({ page }) => {
  await page.goto("./?view=map");
  const ironMan = page.locator('button[aria-label="Iron Man"]');
  await expect(ironMan).toBeVisible();
  await ironMan.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Iron Man");
  await page.mouse.move(5, 5);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("restores a shared link", async ({ page }) => {
  await page.goto("./?work=logan&group=earth");
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("Logan");
  await expect(page).toHaveURL(/work=logan/);
  await expect(page).toHaveURL(/group=earth/);
});

test("search selects a work and puts it in the URL", async ({ page }) => {
  await page.goto("./?view=map");
  await page.keyboard.press("/");
  await page.keyboard.type("ragnarok");
  await page.getByRole("option", { name: /Thor: Ragnarok/ }).click();
  await expect(page).toHaveURL(/work=thor-ragnarok/);
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("Thor: Ragnarok");
});

test("manual zoom sticks after the selection fit", async ({ page }) => {
  await page.goto("./?work=thor-ragnarok");
  await expect(zoomLabel(page)).not.toHaveText("60%");
  const fitted = await zoomLabel(page).textContent();
  await pinch(page, -10, 5);
  await page.waitForTimeout(800);
  await expect(zoomLabel(page)).not.toHaveText(fitted!);
});

test("media filter hides series and brings back a searched one", async ({ page }) => {
  // Narrower than the top bar's 1280px: the View panel.
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("./?view=map");
  await expect(page.locator('[id="wandavision"]')).toHaveCount(1);
  await page.getByRole("button", { name: /^View:/ }).click();
  const panel = page.locator("[data-slot=popover-content]");
  await panel.getByRole("button", { name: "Series", exact: true }).click();
  await panel.getByRole("button", { name: "Animation", exact: true }).click();
  await expect(page).toHaveURL(/media=movie(&|$)/);
  await page.keyboard.press("Escape");
  await expect(page.locator('[id="wandavision"]')).toHaveCount(0);
  await page.keyboard.press("/");
  await page.keyboard.type("wandavision");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/work=wandavision/);
  await expect(page).toHaveURL(/media=movie%2Cseries/);
});

test("hovering a franchise card focuses it", async ({ page }) => {
  // Select X-Men to bring its card into view, then clear the selection.
  await page.goto("./?work=x-men");
  await page.waitForTimeout(600);
  await page.keyboard.press("Escape");
  const xMen = await page.locator('[id="x-men"]').boundingBox();
  // Just below the poster, in the card's padding, at whatever zoom the fit chose.
  await page.mouse.move(xMen!.x + xMen!.width / 2, xMen!.y + xMen!.height * 1.15);
  await expect.poll(() => opacityOf(page, "iron-man")).toBeLessThan(0.5);
  expect(await opacityOf(page, "x-men")).toBe(1);
});

test("hovering a poster focuses its relatives, not its phase", async ({ page }) => {
  await page.goto("./?work=hawkeye");
  await page.waitForTimeout(600);
  await page.keyboard.press("Escape");
  // The closing card would cover the poster.
  await expect(page.locator("[data-slot=detail-title]")).toHaveCount(0);
  const poster = page.locator('[id="hawkeye"]');
  await poster.hover();
  // Moon Knight shares Hawkeye's phase band but no line.
  await expect.poll(() => opacityOf(page, "moon-knight")).toBeLessThan(0.5);
  for (const id of ["hawkeye", "black-widow", "echo"]) {
    expect(await opacityOf(page, id)).toBe(1);
  }
  // Hovering doesn't select.
  await expect(poster).toHaveAttribute("aria-pressed", "false");
  // Zooming moves the poster from under the pointer, which ends the hover.
  await pinch(page, -40, 3);
  await expect.poll(() => opacityOf(page, "moon-knight")).toBe(1);
});

test("About is a page of its own, with the TMDB notice", async ({ page }) => {
  await page.goto("./?view=map");
  await page
    .getByRole("navigation", { name: "Menu" })
    .getByRole("button", { name: "About" })
    .click();
  await expect(page).toHaveURL(/\/about(\?|$)/);
  const about = page.getByRole("main", { name: "About" });
  await expect(about).toContainText("not endorsed, certified, or otherwise approved by TMDB");
  await expect(about.getByRole("img", { name: "TMDB" })).toBeVisible();
});

test("About lists the works left off the map", async ({ page }) => {
  await page.goto("./?view=map");
  await page.goto("./en/about");
  const about = page.getByRole("main", { name: "About" });
  await about.getByRole("button", { name: /Show the \d+ not on the map/ }).click();
  await expect(about).toContainText("X-Men '97");
  await expect(about).toContainText("Was on the map");
});

test("/about#privacy opens About at its privacy notes, apart from the terms", async ({ page }) => {
  await page.goto("./en/about#privacy");
  const about = page.getByRole("main", { name: "About" });
  const privacy = about.locator("#privacy");
  await expect(privacy.getByRole("heading", { name: "Privacy" })).toBeInViewport();
  await expect(privacy).toContainText("never sent to TVA");
  await expect(
    about.locator("#terms").getByRole("heading", { name: "Terms of use" }),
  ).toBeVisible();
  await expect(about.locator("#terms")).not.toContainText("browser's storage");
});

test("a poster TMDB can't serve falls back to stand-in art", async ({ page }) => {
  await page.route("https://image.tmdb.org/**", (route) => route.fulfill({ status: 404 }));
  await page.goto("./?work=iron-man");
  const ironMan = page.locator('[id="iron-man"] [data-poster-fallback]');
  await expect(ironMan).toContainText("Iron Man");
  await expect(ironMan).toContainText("2008");
});

test("switching works keeps the detail panel in place", async ({ page }) => {
  await page.goto("./?work=iron-man");
  const panel = page.locator("[data-slot=detail-title]").first();
  await expect(panel).toHaveText("Iron Man");
  const corner = () =>
    panel.evaluate((el) => {
      const { left, top } = el.closest("[class*=pointer-events-auto]")!.getBoundingClientRect();
      return [Math.round(left * 10) / 10, Math.round(top * 10) / 10];
    });
  // Let the panel's entrance settle: the same place four times running,
  // 50ms apart (two equal samples can be the turn of a spring's overshoot).
  let before = await corner();
  let still = 0;
  while (still < 4) {
    await page.waitForTimeout(50);
    const now = await corner();
    still = now[0] === before[0] && now[1] === before[1] ? still + 1 : 0;
    before = now;
  }
  await page.locator('button[aria-label="Iron Man 2"]').click();
  // The same card takes the new work: never a second one coming in (a replay
  // would add one, 24px to the left as the sidebar or 16px up as the
  // floating card, while the first leaves).
  await expect(panel).toHaveText("Iron Man 2");
  expect(await page.locator("[data-slot=detail-title]").count()).toBe(1);
  const after = await corner();
  expect(Math.abs(after[0] - before[0])).toBeLessThan(1);
  expect(Math.abs(after[1] - before[1])).toBeLessThan(1);
});

test("release order runs left to right, a lane per franchise, years along the top", async ({
  page,
}) => {
  await page.goto("./?view=map&mode=release");
  const ironMan = page.locator('[id="iron-man"]');
  const avengers = page.locator('[id="avengers"]');
  const xMen = page.locator('[id="x-men"]');
  await expect(ironMan).toBeInViewport();
  // The MCU's lane first, the others under it.
  await expect(page.getByText("MCU", { exact: true })).toBeVisible();
  // Iron Man before The Avengers, along one lane (the MCU's), above Fox's
  // X-Men, though X-Men came out first.
  const a = (await ironMan.boundingBox())!;
  const b = (await avengers.boundingBox())!;
  const c = (await xMen.boundingBox())!;
  expect(b.x).toBeGreaterThan(a.x);
  expect(c.x).toBeLessThan(a.x);
  expect(c.y).toBeGreaterThan(a.y);
});

test("timelines light only the selection, with no lines", async ({ page }) => {
  await page.goto("./?mode=release&work=iron-man-2");
  await expect(page.locator('button[aria-label="Iron Man 2"]')).toBeAttached();
  const lines = page.locator("[data-slot=graph-edges] path[stroke-linecap=round]");
  await expect(lines).toHaveCount(0);
  // Iron Man 2 builds on Iron Man, yet only the selection stays lit.
  await expect.poll(() => opacityOf(page, "iron-man")).toBeLessThan(1);
  await expect.poll(() => opacityOf(page, "iron-man-2")).toBe(1);
  await page.goto("./?work=iron-man-2");
  // Recommended mode keeps every line.
  await expect.poll(() => lines.count()).toBeGreaterThan(100);
});

test("settings switch with buttons and filter groups with chips", async ({ page }) => {
  // Narrower than the top bar's 1280px: the View panel.
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("./?view=map");
  await page.getByRole("button", { name: /^View:/ }).click();
  const panel = page.locator("[data-slot=popover-content]");
  await panel.getByRole("button", { name: "Earth", exact: true }).click();
  await expect(page).toHaveURL(/group=earth/);

  // Right-click shows only that group; "All" brings the rest back.
  await panel.getByRole("button", { name: "Earth-1610", exact: true }).click({ button: "right" });
  await expect(page).toHaveURL(/show=1610(&|$)/);
  await expect(panel.getByRole("button", { name: "Earth-1610", exact: true })).toBeDisabled();
  await panel.getByRole("button", { name: "Earth-616", exact: true }).click();
  await expect(panel.getByRole("button", { name: "Earth-616", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await panel.getByRole("button", { name: "Show all", exact: true }).click();
  await expect(panel.getByRole("button", { name: "Show all", exact: true })).toBeDisabled();
  // Every group shown is how the works open: the address leaves it out.
  await expect(page).not.toHaveURL(/show=/);

  await panel.getByRole("button", { name: "Animation", exact: true }).click();
  await expect(page).toHaveURL(/media=movie%2Cseries(&|$)/);
  await expect(page.getByRole("button", { name: /^View: .* \(filtered\)$/ })).toBeVisible();
});

test("a route's card lists its works, and picking one shows it", async ({ page }) => {
  // On the map with films alone, a route's card opens from its link.
  await page.goto("./?view=map&media=movie&list=route%3Adefenders");
  await expect(page.getByRole("list", { name: "The Defenders Saga" }).locator("li")).toHaveCount(
    14,
  );
  await page.locator("#card-the-defenders button").click();
  // A series picked while films only are shown brings series back.
  await expect(page).toHaveURL(/work=the-defenders/);
  await expect(page).toHaveURL(/media=movie%2Cseries/);
});

test("the map can show title logos on wide tiles, remembered on reload", async ({ page }) => {
  await page.goto("./?work=avengers-endgame");
  const node = page.locator('[id="avengers-endgame"]');
  const size = () =>
    node.evaluate((el) => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight]);
  expect(await size()).toEqual([80, 120]);

  // Among the screen's own controls, at the top right; remembered.
  await page.getByRole("button", { name: "Titles", exact: true }).click();
  await expect.poll(size).toEqual([128, 72]);
  await expect(node.locator("img")).toHaveAttribute("src", /image\.tmdb\.org\/t\/p\/w300\//);

  await page.reload();
  await expect.poll(size).toEqual([128, 72]);
});

test("the app can be installed: its manifest loads without errors", async ({ page }) => {
  await page.goto("./?view=map");
  const cdp = await page.context().newCDPSession(page);
  const { errors, url } = await cdp.send("Page.getAppManifest");
  expect(url).toMatch(/manifest\.webmanifest$/);
  expect(errors).toEqual([]);
  const icon = await page.request.get("./icon-512.png");
  expect(icon.headers()["content-type"]).toBe("image/png");
});

test("the bar keeps moving between screens apart from laying out the works", async ({ page }) => {
  // Narrower than the top bar's 1280px: the bar's buttons.
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("./?view=map");
  const panel = page.locator("[data-slot=popover-content]");
  // View lays out and filters the works.
  await page.getByRole("button", { name: /^View:/ }).click();
  await expect(panel.getByRole("button", { name: "Show all", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  // Pages moves between screens, and closes on the way.
  await page.getByRole("button", { name: /^Pages:/ }).click();
  await panel.getByRole("button", { name: "Characters", exact: true }).click();
  await expect(panel).toHaveCount(0);
  // Characters' View only lays them out: no order or filters there.
  await page.getByRole("button", { name: /^View:/ }).click();
  await expect(panel.getByRole("group", { name: "Layout" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Show all", exact: true })).toHaveCount(0);
  await page.keyboard.press("Escape");
  // Back to the works, as they were laid out: the map.
  await page.getByRole("button", { name: /^Pages:/ }).click();
  await panel.getByRole("button", { name: "Works", exact: true }).click();
  await page.getByRole("button", { name: /^View:/ }).click();
  await expect(panel.getByRole("group", { name: "Layout" })).toBeVisible();
  await page.keyboard.press("Escape");

  // Whatever can be clicked shows a pointer, menu items included.
  const cursor = (locator: import("@playwright/test").Locator) =>
    locator.evaluate((el) => getComputedStyle(el).cursor);
  await page.getByRole("button", { name: /^View:/ }).click();
  expect(await cursor(page.getByRole("button", { name: "Release", exact: true }))).toBe("pointer");
  expect(await cursor(page.locator('button[aria-label="Iron Man"]'))).toBe("pointer");
  await page.keyboard.press("Escape");

  // How to use, from the menu, is a page of its own: the views, the lines
  // and tips, together.
  await page.getByRole("button", { name: /^Menu$/ }).click();
  await panel.getByRole("button", { name: "How to use" }).click();
  const help = page.getByRole("main", { name: "How to use" });
  await expect(help).toContainText("Reference only");
  await expect(help).toContainText("Tips");
});

test("the command palette runs commands and opens works from the keyboard", async ({ page }) => {
  await page.goto("./?view=map");
  await expect(page.locator('button[aria-label="Iron Man"]')).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  const input = page.getByPlaceholder("Type a command or a title");
  await expect(input).toBeFocused();

  // Commands stand in groups under headings, named without a prefix.
  const palette = page.getByRole("listbox", { name: "Commands" });
  await expect(
    palette.getByRole("group", { name: "Layout" }).getByRole("option", { name: "Map" }),
  ).toBeVisible();
  await expect(
    palette.getByRole("group", { name: "Go to" }).getByRole("option", { name: "Characters" }),
  ).toBeVisible();

  // A command, by a word in either language.
  await page.keyboard.type("release");
  await expect(palette.getByRole("group").first()).toHaveAccessibleName("Order");
  await expect(page.getByRole("option").first()).toHaveText("Release");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/mode=release/);

  // A work, picked with the arrows. Typed once the input has focus, so no
  // key is lost while the palette opens.
  await page.keyboard.press("ControlOrMeta+k");
  await expect(input).toBeFocused();
  await page.keyboard.type("thor");
  await expect(page.getByRole("option").first()).toHaveText("Thor");
  await page.keyboard.press("ArrowDown");
  const second = await page.getByRole("option").nth(1).textContent();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText(second!.trim());

  // Escape closes it.
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox", { name: "Commands" })).toHaveCount(0);
});

test("only one menu or dialog is open at a time, over a quiet map", async ({ page }) => {
  // Narrower than the top bar's 1280px: the View panel.
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto("./?view=map");
  await page.getByRole("button", { name: /^View:/ }).click();
  const panel = page.locator("[data-slot=popover-content]");
  await expect(panel).toBeVisible();
  // The palette takes over from the View panel.
  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.getByPlaceholder("Type a command or a title")).toBeFocused();
  await expect(panel).toHaveCount(0);
  await expect(page.locator("body")).toHaveAttribute("data-overlay", "palette");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).not.toHaveAttribute("data-overlay", /.+/);
});

test("on the widest screens the sidebar folds down to its icons, and stays so", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("./?view=map");
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  const width = async () => (await sidebar.boundingBox())!.width;
  await expect.poll(width).toBe(256);
  await sidebar.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect.poll(width).toBe(56);
  // The screens keep their names for screen readers, and still open.
  await sidebar.getByRole("button", { name: "Characters", exact: true }).click();
  await expect(page).toHaveURL(/\/characters/);
  // Folded on the next visit too, until it's opened again.
  await page.reload();
  await expect.poll(width).toBe(56);
  await sidebar.getByRole("button", { name: "Expand sidebar" }).click();
  await expect.poll(width).toBe(256);
});

test("on the widest screens the View controls stand down the sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("./?view=map");
  // Where to look, then, for the works, how: the layout and the order.
  await page.getByRole("group", { name: "Layout" }).getByRole("button", { name: "List" }).click();
  await expect(page).toHaveURL(/\/works\?.*layout=list/);
  await page.getByRole("group", { name: "Order" }).getByRole("button", { name: "Release" }).click();
  await expect(page).toHaveURL(/mode=release/);
  // The characters drop what bears only on works; the works come back as
  // they were left, the list in release order.
  const views = page.getByRole("group", { name: "Show" });
  await views.getByRole("button", { name: "Characters", exact: true }).click();
  await expect(page.getByRole("group", { name: "Order" })).toHaveCount(0);
  await views.getByRole("button", { name: "Works", exact: true }).click();
  await expect(page).toHaveURL(/\/works\?.*(layout=list.*mode=release|mode=release.*layout=list)/);
  // The filters open from a button of their own, unmarked as the map
  // opens (the MCU alone), marked once changed.
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByRole("button", { name: "Series", exact: true }).click();
  await expect(page).toHaveURL(/media=movie%2Canimation/);
  await expect(page.getByRole("button", { name: "Filter (filtered)" })).toBeVisible();
});

test("the list heads the MCU's works phase by phase; an old link's phase filter is left out", async ({
  page,
}) => {
  await page.goto("./?view=list&phase=4");
  const list = page.getByRole("main");
  // Under the MCU's own section, each phase by its number alone.
  await expect(list.getByRole("heading", { name: "Phase 4", exact: true })).toBeVisible();
  await expect(list.getByRole("heading", { name: "Phase 1", exact: true })).toBeVisible();
});
