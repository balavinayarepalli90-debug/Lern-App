import { expect, test } from "@playwright/test";

test("home shows the three calm study actions on paper", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("button", { name: /Drop school notes/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Practice Today/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Check My Test/i })).toBeVisible();
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(background).toBe("rgb(255, 248, 240)");
});
