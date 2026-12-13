import { expect, test } from "@playwright/test";

test("on a phone, picking a work in the list highlights its relatives", async ({ page }) => {
  await page.goto("./?view=list");
  await expect(page.getByRole("button", { name: /^View: List/ })).toBeVisible();
  const ironMan2 = page.locator("#list-iron-man-2 button");
  await ironMan2.click();
  await expect(page).toHaveURL(/work=iron-man-2/);
  await expect(ironMan2).toHaveAttribute("aria-pressed", "true");
  // Its relatives (Iron Man before it, Iron Man 3 after) stay bright; the
  // rest dim.
  await expect(page.locator("#list-iron-man button")).not.toHaveClass(/opacity-35/);
  await expect(page.locator("#list-iron-man-3 button")).not.toHaveClass(/opacity-35/);
  await expect(page.locator("#list-incredible-hulk button")).toHaveClass(/opacity-35/);

  await page.getByRole("button", { name: /^View: List/ }).click();
  await page.getByRole("button", { name: "Map", exact: true }).click();
  await expect(page).toHaveURL(/\/works\?.*layout=map/);
  await expect(page.locator('button[aria-label="Iron Man 2"]')).toBeVisible();
});

test("a section of the list folds away from its heading, and stays folded", async ({ page }) => {
  await page.goto("./en/works?layout=list");
  const section = page.locator('section[data-fold="works:mcu"]');
  const heading = section.getByRole("button", { expanded: true }).first();
  await expect(page.locator("#list-iron-man")).toBeVisible();
  await heading.click();
  await expect(section.getByRole("button", { expanded: false }).first()).toBeVisible();
  await expect(page.locator("#list-iron-man")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#list-iron-man")).toHaveCount(0);
  await section.getByRole("button", { expanded: false }).first().click();
  await expect(page.locator("#list-iron-man")).toBeVisible();
});
