import { expect, test } from "@playwright/test";

import { seenBlade } from "./helpers";

test.beforeEach(({ page }) => seenBlade(page));

test("on a phone home stacks the tiles in the computer's order, the map, the characters and the globe each opening its screen", async ({
  page,
}) => {
  await page.goto("./");
  const home = page.getByRole("main", { name: "Home" });
  const top = async (name: string) =>
    (await home.getByRole("region", { name, exact: true }).boundingBox())!.y;
  // The computer's top row (Up next, your watching, routes), then its bottom row.
  const order = [
    await top("Up next"),
    await top("Your watching"),
    await top("Routes"),
    await top("Connections map"),
    await top("Characters"),
    await top("Places"),
    await top("Coming"),
  ];
  expect([...order].sort((a, b) => a - b)).toEqual(order);

  const globe = home.getByRole("button", { name: "Open the places globe" });
  await globe.scrollIntoViewIfNeeded();
  await expect(home.locator("canvas")).toBeVisible();
  await globe.click();
  await expect(page.getByRole("main", { name: "Places" })).toBeVisible();

  await page.goto("./");
  await home.getByRole("button", { name: "Open the characters' map" }).click();
  await expect(page.getByRole("main", { name: "Characters" })).toBeVisible();
});
