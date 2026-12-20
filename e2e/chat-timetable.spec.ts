import { expect, test } from '@playwright/test';

const viewports = [
  { name: 'phone', width: 361, height: 780 },
  { name: 'tablet', width: 769, height: 1024 },
  { name: 'desktop', width: 1365, height: 850 },
];

for (const viewport of viewports) {
  test(`layout ${viewport.name} has no horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Lernheft' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    if (viewport.width < 1024) await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('button', { name: 'Timetable' }).first().click();
    await expect(page.getByRole('grid', { name: 'School timetable' })).toBeVisible();
    const overflowGrid = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflowGrid).toBeLessThanOrEqual(8);
  });
}

test('keyboard send, underline popover, and escape', async ({ page }) => {
  await page.setViewportSize({ width: 1365, height: 850 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Tutor' }).first().click();
  const box = page.getByPlaceholder('Ask Tutor or attach a worksheet photo...');
  await box.fill('Explain the Zellatmung');
  await box.press('Enter');
  await expect(page.getByText('Writing...')).toBeVisible();
  await expect(page.getByRole('button', { name: /Zellatmung — Key term/ })).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: /Zellatmung — Key term/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('light and dark themes keep ink contrast tokens', async ({ page }) => {
  await page.goto('/');
  await page.locator('#theme-switch').selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.locator('#theme-switch').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const darkInk = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim());
  expect(darkInk.toLowerCase()).toBe('#f0ede6');
});

test('print-light theme is available', async ({ page }) => {
  await page.goto('/');
  await page.locator('#theme-switch').selectOption('print');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'print');
});
