import { expect, test } from "@playwright/test";

test("the card folds and unfolds with one button, keeping the selection, and keeps its size for the next", async ({
  page,
}) => {
  await page.goto("./?view=map&work=iron-man");
  const card = page.locator("[data-slot=detail-card]");
  await expect(card.getByText("Released")).toBeVisible();

  // Folded: as tall as the poster, the facts left for the whole card, what
  // to do still there; the work stays selected.
  await page.getByRole("button", { name: "Smaller card" }).tap();
  await expect(card.getByText("Released")).toHaveCount(0);
  await expect(card.locator("[data-slot=detail-title]")).toHaveText("Iron Man");
  await expect(card.getByRole("button", { name: "Mark Iron Man as watched" })).toBeVisible();
  await expect(page).toHaveURL(/work=iron-man(&|$)/);

  // Picking another work keeps the size.
  await page.locator('[id="iron-man-2"]').tap();
  await expect(card.locator("[data-slot=detail-title]")).toHaveText("Iron Man 2");
  await expect(card.getByText("Released")).toHaveCount(0);

  // The same button, turned, brings the whole card back.
  await page.getByRole("button", { name: "Larger card" }).tap();
  await expect(card.getByText("Released")).toBeVisible();
});

test("an open card leaves its selection in view below it", async ({ page }) => {
  await page.goto("./?view=map&work=iron-man");
  const poster = page.locator('[id="iron-man"]');
  await expect(poster).toBeInViewport();
  const cardBox = await page.locator("[data-slot=detail-card] > div").boundingBox();
  await expect
    .poll(async () => (await poster.boundingBox())!.y)
    .toBeGreaterThan(cardBox!.y + cardBox!.height);
});
