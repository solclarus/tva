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
  await page.goto("./?view=characters");
  const view = page.getByRole("main", { name: "Characters" });
  await expect(view).toContainText("Sam Raimi's Spider-Man");
  // Each Earth's Peter Parker is a character of their own.
  const raimi = view.getByRole("button", { name: "Peter Parker / Spider-Man, Earth-96283" });
  await raimi.click();
  await expect(page.locator("[data-slot=detail-title]")).toHaveText("Peter Parker / Spider-Man");
  await expect(raimi).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/view=characters/);
});

test("on a computer the characters view lists everyone and every Earth beside it", async ({
  page,
}) => {
  await page.goto("./?view=characters");
  const earths = page.getByRole("region", { name: "Every Earth, most people first" });
  const fox = earths.getByRole("button", { name: /Earth-10005/ });
  await fox.click();
  await expect(fox).toHaveAttribute("aria-pressed", "true");
  // A face in an Earth's row opens that card.
  await earths
    .getByRole("list", { name: "The people of Earth-10005" })
    .getByRole("button")
    .first()
    .click();
  await expect(page.locator("[data-slot=detail-title]")).toBeVisible();
  // The list of everyone opens a card too, and steps aside for it.
  await page.goto("./?view=characters");
  await page
    .getByRole("region", { name: /^Characters, most works first/ })
    .getByRole("button", { name: /^Nick Fury/ })
    .click();
  await expect(page.locator("[data-slot=detail-title]")).toHaveText(/Nick Fury/);
});

test("the characters view shows the Earths as lanes through time, and opens a work from one", async ({
  page,
}) => {
  await page.goto("./?view=characters");
  await page.getByRole("button", { name: "Timeline", exact: true }).click();
  const fox = page.getByRole("region", { name: "Earth-10005", exact: true });
  await fox
    .getByRole("list", { name: "Works set in Earth-10005" })
    .getByRole("button", { name: "Deadpool & Wolverine" })
    .click({ force: true });
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("Deadpool & Wolverine");
  // Where people crossed, their faces sit on the line between the lanes.
  await expect(
    page.getByRole("list", { name: "Spider-Man: No Way Home: 4 crossed" }).first(),
  ).toBeAttached();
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
  // Fitting shows every Earth: further out than it opens.
  await fit.click();
  await expect.poll(percent).toBeLessThan(start);
});

test("the places view puts the works on a globe, and opens one from a place", async ({ page }) => {
  await page.goto("./?view=places");
  const view = page.getByRole("main", { name: "Places" });
  await view.getByRole("button", { name: "Prague, Czechia", exact: true }).click({ force: true });
  const works = page.getByRole("list", { name: "Works set in Prague" });
  await expect(works.getByRole("listitem")).toHaveCount(1);
  await works.getByRole("button", { name: /Spider-Man: Far From Home/ }).click();
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText(
    "Spider-Man: Far From Home",
  );
  await expect(page).toHaveURL(/view=places/);
});

test("the places view goes up to space, where Earth is one world, and back", async ({ page }) => {
  // A work mostly off Earth opens on space.
  await page.goto("./?view=places&work=guardians-of-the-galaxy-vol-2");
  const view = page.getByRole("main", { name: "Places" });
  await view.getByRole("button", { name: "Berhert", exact: true }).click();
  // The list of places marks it, with its works' posters, and stays whole.
  await expect(page.getByRole("button", { name: /^Berhert \d/, pressed: true })).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: "Works set in Berhert" })
      .getByRole("button", { name: "Guardians of the Galaxy Vol. 2" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /^Asgard \d/ })).toBeVisible();
  // Earth, picked in space, comes down to the globe.
  await view.getByRole("button", { name: "Earth", exact: true }).first().click();
  await expect(
    view.getByRole("button", { name: "Missouri (1980), United States", exact: true }),
  ).toHaveCount(1);
});

test("on a computer the places stand beside the globe: every work, and every place", async ({
  page,
}) => {
  await page.goto("./?view=places");
  const places = page.getByRole("list", { name: "Every place, most works first" });
  // Picking a place marks it and turns the globe there; the list stays whole.
  const newYork = places.getByRole("button", { name: /^New York, United States \d/ });
  await newYork.click();
  await expect(newYork).toHaveAttribute("aria-pressed", "true");
  await expect(places.getByRole("button", { name: /^London, United Kingdom \d/ })).toBeVisible();
  // Its posters open their works.
  await places
    .getByRole("list", { name: "Works set in New York, United States" })
    .getByRole("listitem")
    .first()
    .getByRole("button")
    .click();
  await expect(page.locator("[data-slot=detail-title]").first()).toBeVisible();
  await page.keyboard.press("Escape");

  // The works with a place, on the left: picking one marks it and turns the
  // globe to its places, without a card; Open opens it.
  const works = page.getByRole("list", { name: /^Works with a place/ });
  const ironMan = works.getByRole("button", { name: "Iron Man 2008", exact: true });
  await ironMan.click();
  await expect(works.getByRole("button", { name: /^Iron Man/, pressed: true })).toBeVisible();
  await expect(page.locator("[data-slot=detail-title]")).toHaveCount(0);
  await works.getByRole("button", { name: "Open", exact: true }).click();
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("Iron Man");
});
