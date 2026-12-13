import { expect, test } from "@playwright/test";

test("home shares a picture of your progress, wide or as a story, with a line and the site's address", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() =>
    localStorage.setItem("marvel-timeline:watched", JSON.stringify(["iron-man", "thor"])),
  );
  await page.goto("./?list=progress");
  await page.getByRole("button", { name: "Share your progress" }).click();

  // A preview first, wide to start with.
  const dialog = page.getByRole("dialog", { name: "Share your progress" });
  const image = dialog.getByRole("img");
  await expect(image).toBeVisible();
  expect(
    await image.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]),
  ).toEqual([1200, 630]);
  await expect(dialog.getByRole("link", { name: "Save image" })).toHaveAttribute(
    "download",
    "tva-progress.png",
  );

  await expect(dialog.getByRole("link", { name: "Post on X" })).toHaveAttribute(
    "href",
    /^https:\/\/x\.com\/intent\/post\?.*url=http%3A%2F%2Flocalhost%3A\d+%2Fen/,
  );
  await dialog.getByRole("button", { name: "Copy image" }).click();
  await expect(page.getByRole("status")).toHaveText("Copied");

  // Tall, for an Instagram story.
  await dialog.getByRole("button", { name: "Story" }).click();
  await expect(dialog.getByRole("button", { name: "Story" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]))
    .toEqual([1080, 1920]);
  await expect(dialog.getByRole("link", { name: "Save image" })).toHaveAttribute(
    "download",
    "tva-progress-story.png",
  );
});
