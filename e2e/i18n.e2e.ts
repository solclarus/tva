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

test("the theme follows the system until picked in Settings, then stays", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./en/settings");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/light/);
  await page.getByRole("button", { name: "Light", exact: true }).click();
  await expect(html).toHaveClass(/light/);
  await page.reload();
  await expect(html).toHaveClass(/light/);
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  await expect(html).not.toHaveClass(/light/);
});

// Cloudflare serves it for any address that isn't a file; vite preview
// doesn't, so it's opened by name here.
test("the not-found page speaks the language picked in the app", async ({ page }) => {
  await page.goto("./404.html");
  await expect(
    page.getByRole("heading", { name: "This address isn't on the timeline" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Works", exact: true })).toHaveAttribute(
    "href",
    "/en/works",
  );

  await page.evaluate(() => localStorage.setItem("marvel-timeline:locale", "ja"));
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "このアドレスはタイムラインにありません" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "ホーム" })).toHaveAttribute("href", "/ja");
  await expect(page.getByRole("link", { name: "Home" })).toBeHidden();
});
