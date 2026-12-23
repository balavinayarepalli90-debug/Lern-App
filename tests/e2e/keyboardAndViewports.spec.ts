import { expect, test } from '@playwright/test';
import { enterStudy } from './helpers';

test('N, H, and G shortcuts work in Study Workspace', async ({ page }) => {
  await enterStudy(page);
  await expect(page.getByText('Card 1 /')).toBeVisible();
  await page.keyboard.press('h');
  await expect(page.getByText('Hint 1 ·')).toBeVisible();
  await page.keyboard.press('h');
  await expect(page.getByText('Hint 2 ·')).toBeVisible();
  await page.keyboard.press('g');
  await expect.poll(() => page.evaluate(() => document.documentElement.lang)).toBe('de');
  await page.getByRole('button', { name: /^(Accessibility|Barrierefreiheit)$/ }).click();
  await expect(page.getByRole('dialog', { name: 'Reading and Accessibility' }).getByRole('button', { name: 'DE', exact: true })).toBeVisible();
  await page.getByRole('dialog', { name: 'Reading and Accessibility' }).getByRole('button', { name: 'Close' }).click();
  await page.keyboard.press('n');
  await expect(page.getByText('Card 2 /')).toBeVisible();
});

test('Ctrl+K Quick Jump stays centered in the viewport', async ({ page }) => {
  await enterStudy(page);
  const viewport = page.viewportSize()!;
  await page.keyboard.press('Control+k');
  const panel = page.getByTestId('quick-jump-panel');
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  expect(box).not.toBeNull();
  const cx = box!.x + box!.width / 2;
  const cy = box!.y + box!.height / 2;
  expect(Math.abs(cx - viewport.width / 2)).toBeLessThan(viewport.width * 0.1);
  expect(Math.abs(cy - viewport.height / 2)).toBeLessThan(viewport.height * 0.1);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});

test('single-letter shortcuts are suppressed while typing', async ({ page }) => {
  await enterStudy(page);
  await page.keyboard.press('Control+k');
  await page.getByPlaceholder('Jump to subject, Probe-LEK, active drill, or source...').fill('n');
  await expect(page.getByText('Card 1 /')).toBeVisible();
});
