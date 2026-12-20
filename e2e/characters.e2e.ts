import { expect, test } from "@playwright/test";

import { opacityOf } from "./helpers";

test("a work's characters open their own card, which lights their works and leads back", async ({
  page,
}) => {
  await page.goto("./?view=map&work=avengers");
  // The characters fold out like the watch-first list, one tab at a time.
  await page.getByRole("button", { name: /Show the characters in The Avengers: \d+$/ }).click();
  await expect(page.getByRole("button", { name: /Hide the characters: \d+$/ })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  const characters = page.getByRole("list", { name: "The characters in The Avengers" });
  await page.getByRole("button", { name: /Show what to watch before The Avengers/ }).click();
  await expect(characters).toHaveCount(0);
  await page.getByRole("button", { name: /Show the characters in The Avengers/ }).click();
  await characters.getByRole("button", { name: /^Tony Stark \/ Iron Man/ }).click();

  const title = page.locator("[data-slot=detail-title]");
  await expect(title).toHaveText("Tony Stark / Iron Man");
  await expect(page).toHaveURL(/list=character(:|%3A)tony-stark/);
  const list = page.getByRole("list", { name: "Tony Stark / Iron Man" });
  await expect(list.getByRole("button", { name: /^Iron Man\b/ }).first()).toBeVisible();
  // A cameo says so.
  await expect(list.getByRole("listitem").filter({ hasText: "The Incredible Hulk" })).toContainText(
    "Cameo",
  );
  // His works light up; others dim.
  await expect.poll(() => opacityOf(page, "iron-man-3")).toBe(1);
  await expect.poll(() => opacityOf(page, "thor")).toBeLessThan(0.5);

  await page.getByRole("button", { name: "Back to The Avengers" }).click();
  await expect(title).toHaveText("The Avengers");
});

test("the command palette finds a character by an actor's name", async ({ page }) => {
  await page.goto("./?view=map");
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("Hugh Jackman");
  await page.getByRole("option", { name: /Logan \/ Wolverine/ }).click();
  await expect(page.locator("[data-slot=detail-title]")).toHaveText("Logan / Wolverine");
});

test("a shared link opens a character's card", async ({ page }) => {
  await page.goto("./?view=map&list=character:peggy-carter");
  await expect(page.locator("[data-slot=detail-title]")).toHaveText("Peggy Carter");
});

test("the characters view shows who lives on which Earth, and opens their cards", async ({
  page,
}) => {
  // The row of Earths drifts; still, with reduced motion.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?view=characters");
  const view = page.getByRole("main", { name: "Characters" });
  // Picking an Earth in the row brings it to the middle.
  await page
    .getByRole("navigation", { name: "Every Earth, most people first" })
    .getByRole("button", { name: /Earth-96283/ })
    .click();
  // Its people are listed in its card; each Earth's Peter Parker is a
  // character of their own, picked there and lit on the map.
  await page
    .getByRole("list", { name: "Earth-96283" })
    .getByRole("button", { name: /^Peter Parker \/ Spider-Man/ })
    .click();
  await expect(page.locator("[data-slot=detail-title]")).toHaveText("Peter Parker / Spider-Man");
  const raimi = view.getByRole("button", { name: "Peter Parker / Spider-Man, Earth-96283" });
  await expect(raimi).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/\/characters(\?|$)/);
});

test("on a computer the characters view runs every Earth along the top", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?view=characters");
  const earths = page.getByRole("navigation", { name: "Every Earth, most people first" });
  const fox = earths.getByRole("button", { name: /Earth-10005/ });
  await fox.click();
  await expect(fox).toHaveAttribute("aria-pressed", "true");
  // Picking an Earth focuses it and lists its people in the card, its lead
  // first, the card named by the Earth with what it is under it; one of
  // them opens their card, and ‹ leads back to the Earth.
  await expect(page).toHaveURL(/list=earth%3A10005/);
  const title = page.locator("[data-slot=detail-title]");
  await expect(title).toHaveText("Earth-10005");
  await expect(
    page.locator("[data-slot=detail-card]").getByText(/Fox's X-Men universe/),
  ).toBeVisible();
  await page.getByRole("list", { name: "Earth-10005" }).getByRole("button").first().click();
  await expect(title).toHaveText(/Wolverine/);
  await page.getByRole("button", { name: "Back to Earth-10005" }).click();
  await expect(title).toHaveText("Earth-10005");
  // Picking it again lets go of it.
  await fox.click();
  await expect(title).toHaveCount(0);
});

test("the characters view opens on the MCU's Earth, zooms, and fits the whole", async ({
  page,
}) => {
  await page.goto("./?view=characters");
  const fit = page.getByRole("button", { name: /^Fit to view: \d+%$/ }).first();
  const percent = async () => Number((await fit.getAttribute("aria-label"))!.match(/(\d+)%/)![1]);
  const start = await percent();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(percent).toBeGreaterThan(start);
  // Fitting shows every Earth: further out than it opens, or as far out as
  // it goes (where faces stay faces), which on a smaller screen it opens at.
  await fit.click();
  await expect.poll(percent).toBeLessThanOrEqual(start);
  await expect.poll(percent).toBeGreaterThanOrEqual(35);
});

test("the places view puts the works on a globe, and picks one from a place", async ({ page }) => {
  await page.goto("./?view=places");
  const view = page.getByRole("main", { name: "Places" });
  await view.getByRole("button", { name: "Prague, Czechia", exact: true }).click({ force: true });
  // Blade's Prague is another Earth's, listed apart.
  await expect(page.getByRole("list", { name: "Works set in Prague · Earth-26320" })).toBeVisible();
  const works = page.getByRole("list", { name: "Works set in Prague · Earth-616" });
  await expect(works.getByRole("listitem")).toHaveCount(1);
  // Its poster opens the work's card, the globe staying.
  await works.getByRole("button", { name: /Spider-Man: Far From Home/ }).click();
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText(
    "Spider-Man: Far From Home",
  );
  await expect(page).toHaveURL(/\/places\?.*work=spider-man-far-from-home/);
});

test("the flat map shows the whole world, and New York close up with every Earth's works", async ({
  page,
}) => {
  await page.goto("./en/places?scale=map");
  const view = page.getByRole("main", { name: "Places" });
  // From afar New York is one pin; its card leads in.
  await view.locator("[data-place-pin][aria-label='New York']").press("Enter");
  await page.getByRole("button", { name: "Open the map of New York" }).click();
  await expect(page).toHaveURL(/scale=new-york/);
  // The address alone opens it again, its parts each on their own.
  await page.reload();
  await view.locator("[data-place-pin][aria-label=Midtown]").press("Enter");
  await expect(
    page
      .getByRole("list", { name: "Works set in Midtown · Earth-828" })
      .getByRole("button", { name: /First Steps/ }),
  ).toBeVisible();
  const mcu = page.getByRole("region", { name: "Earth-616", exact: true });
  await expect(mcu.getByRole("button", { name: /The Avengers/ })).toBeVisible();
  // Out to the world again: one pin once more, and the address says so.
  await page.getByRole("button", { name: "World", exact: true }).click();
  await expect(page).toHaveURL(/scale=map/);
  await expect(view.locator("[data-place-pin][aria-label='New York']")).toHaveCount(1);
  await expect(view.locator("[data-place-pin][aria-label=Midtown]")).toHaveCount(0);
  // And back to the globe.
  await page.getByRole("button", { name: "Back to the globe" }).click();
  await expect(page).not.toHaveURL(/scale=/);
});

test("picking an Earth leaves only its places", async ({ page }) => {
  await page.goto("./en/places?scale=new-york");
  const view = page.getByRole("main", { name: "Places" });
  const pins = view.locator("[data-place-pin]");
  await expect(view.locator("[data-place-pin][aria-label=Harlem]")).toHaveCount(1);
  const raimi = page
    .getByRole("navigation", { name: "Earths to show" })
    .getByRole("button", { name: "Earth-96283" });
  await raimi.click();
  await expect(pins).toHaveCount(3);
  await expect(view.locator("[data-place-pin][aria-label=Harlem]")).toHaveCount(0);
  await raimi.click();
  await expect(view.locator("[data-place-pin][aria-label=Harlem]")).toHaveCount(1);
});

test("the places view goes up to space, where Earth is one world, and back", async ({ page }) => {
  // The strip of places drifts; still, with reduced motion.
  await page.emulateMedia({ reducedMotion: "reduce" });
  // A work mostly off Earth opens on space.
  await page.goto("./?view=places&work=guardians-of-the-galaxy-vol-2");
  const view = page.getByRole("main", { name: "Places" });
  await view.getByRole("button", { name: "Berhert", exact: true }).click();
  // The strip of places marks it, and stays whole.
  const strip = page.getByRole("navigation", { name: "Every place, most works first" });
  await expect(strip.getByRole("button", { name: /^Berhert/, pressed: true })).toBeAttached();
  await expect(strip.getByRole("button", { name: /^Asgard/ })).toBeAttached();
  // Earth, picked in space, comes down to the globe (the work's card put
  // away first: on a small screen it covers the middle of space).
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-slot=detail-title]")).toHaveCount(0);
  await view.getByRole("button", { name: "Earth", exact: true }).first().click();
  await expect(
    view.getByRole("button", { name: "Missouri (1980), United States", exact: true }),
  ).toHaveCount(1);
});

test("on a computer the places run along the top; one lists its works in a card", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?view=places");
  const strip = page.getByRole("navigation", { name: "Every place, most works first" });
  // A chip names the city, its country under it, and picks the place.
  const london = strip.getByRole("button", { name: /^London/ });
  await expect(london).toContainText("United Kingdom");
  await london.click();
  await expect(london).toHaveAttribute("aria-pressed", "true");
  // Its works stand in a card under the strip; one opens its own card.
  const works = page.getByRole("list", { name: /^Works set in London/ });
  await works.getByRole("button").first().click();
  await expect(page.locator("[data-slot=detail-title]").first()).toBeVisible();
});

test("the characters can show as tiles, Earth by Earth, each opening their card", async ({
  page,
}) => {
  await page.goto("./en/characters?layout=tiles");
  const tiles = page.getByRole("main", { name: "Characters" });
  await expect(tiles.getByRole("region", { name: "Earth-616", exact: true })).toBeVisible();
  await tiles.getByRole("button", { name: /^Tony Stark/ }).click();
  await expect(page).toHaveURL(/list=character(:|%3A)tony-stark/);
  await expect(page).toHaveURL(/\/characters\?.*layout=tiles/);
});
