import { expect, test } from "@playwright/test";

test("switches to Japanese and remembers it", async ({ page }) => {
  // Settings is a page of its own, from the menu at the sidebar's foot.
  await page.goto("./");
  await page
    .getByRole("navigation", { name: "Menu" })
    .getByRole("button", { name: "Settings" })
    .click();
  await expect(page).toHaveURL(/\/settings(\?|$)/);
  await page.getByRole("button", { name: "日本語" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  await expect(page.getByRole("main", { name: "設定" })).toBeVisible();
  await page.goto("./?work=thor-ragnarok");
  await expect(page.locator("[data-slot=detail-title]").first()).toHaveText(
    "マイティ・ソー バトルロイヤル",
  );
});

test.describe("with a Japanese browser", () => {
  test.use({ locale: "ja-JP" });

  test("starts in Japanese and finds works by Japanese title", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByRole("button", { name: "検索", exact: true })).toBeVisible();
    await page.keyboard.press("/");
    await expect(page.getByPlaceholder("コマンドか作品名を入力")).toBeFocused();
    await page.keyboard.type("ローガン");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/work=logan/);
    await expect(page.locator("[data-slot=detail-title]").first()).toHaveText("LOGAN／ローガン");
  });
});
