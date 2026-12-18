import { expect, test } from "@playwright/test";

import { opacityOf } from "./helpers";

test("a poster reached by Tab is brought into view and selectable with Enter", async ({ page }) => {
  await page.goto("./?view=map");
  await expect(page.locator('button[aria-label="Iron Man"]')).toBeVisible();
  // Card and phase labels come first in tab order; go on to the first poster.
  let id = "";
  for (let i = 0; i < 40 && !id; i++) {
    await page.keyboard.press("Tab");
    id = await page.evaluate(() =>
      document.activeElement?.matches("[data-work-id]") ? document.activeElement.id : "",
    );
  }
  expect(id).toBeTruthy();
  const focused = page.locator(`[id="${id}"]`);
  await expect(focused).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(focused).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(new RegExp(`work=${id}`));
});

test("reduced motion dims the other posters, keeping their size", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?view=map");
  const ironMan = page.locator('button[aria-label="Iron Man"]');
  await expect(ironMan).toBeVisible();
  // Record an unrelated poster's scale and opacity every frame from the
  // click on: it dims (a fade, not a movement) and keeps its size, so
  // nothing moves at all.
  const frames = page.evaluate(
    () =>
      new Promise<Array<{ scale: number; opacity: number }>>((resolve) => {
        const el = document.getElementById("guardians-of-the-galaxy")!;
        const seen: Array<{ scale: number; opacity: number }> = [];
        const start = performance.now();
        const sample = () => {
          const style = getComputedStyle(el);
          const matrix = new DOMMatrixReadOnly(style.transform);
          seen.push({
            scale: Math.round(matrix.a * 1000) / 1000,
            opacity: Math.round(Number(style.opacity) * 100) / 100,
          });
          if (performance.now() - start < 700) requestAnimationFrame(sample);
          else resolve(seen);
        };
        requestAnimationFrame(sample);
      }),
  );
  // A DOM click, not a mouse one, so no hover scale joins in.
  await ironMan.evaluate((el) => (el as HTMLElement).click());
  const seen = await frames;
  expect(seen.every((f) => f.scale === 1)).toBe(true);
  // The fade's end, however long a busy machine takes to reach it.
  await expect.poll(() => opacityOf(page, "guardians-of-the-galaxy")).toBe(0.15);
});

test("it reads as an app: no text selects, not even About, only the fields typed in", async ({
  page,
}) => {
  const select = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).userSelect);
  await page.goto("./en/works?layout=list");
  await expect(page.locator("#list-iron-man")).toBeVisible();
  expect(await select("body")).toBe("none");
  expect(
    await page
      .locator("img")
      .first()
      .evaluate((el) => getComputedStyle(el).getPropertyValue("-webkit-user-drag")),
  ).toBe("none");

  await page.goto("./en/about");
  await expect(page.getByRole("main", { name: "About" })).toBeVisible();
  expect(await select("main p")).toBe("none");
  expect(
    await page
      .locator("main a")
      .first()
      .evaluate((el) => getComputedStyle(el).getPropertyValue("-webkit-user-drag")),
  ).toBe("none");

  // A field still selects, to be typed in and corrected.
  await page.goto("./en/settings");
  expect(await select("main input")).toBe("text");
});
