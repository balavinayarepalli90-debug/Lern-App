import { expect, test } from '@playwright/test';
import { enterStudy } from './helpers';

test('N, H, and G shortcuts work in Study Workspace', async ({ page }) => {
  await enterStudy(page);
  const first = await page.getByTestId('flashcard').innerText();
  await page.keyboard.press('h');
  await expect(page.getByTestId('flashcard')).toContainText('Rule: F = D · s');
  await page.keyboard.press('h');
  await expect(page.getByTestId('flashcard')).toContainText('Setup: convert cm to m first');
  await page.keyboard.press('g');
  await expect(page.getByRole('button', { name: 'DE', exact: true })).toBeVisible();
  await page.keyboard.press('n');
  const second = await page.getByTestId('flashcard').innerText();
  expect(second).not.toBe(first);
});

test('Ctrl+K Quick Jump stays centered in the viewport', async ({ page }) => {
  await enterStudy(page);
  const viewport = page.viewportSize()!;
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box).not.toBeNull();
  const cx = box!.x + box!.width / 2;
  const cy = box!.y + box!.height / 2;
  expect(Math.abs(cx - viewport.width / 2)).toBeLessThan(viewport.width * 0.1);
  expect(Math.abs(cy - viewport.height / 2)).toBeLessThan(viewport.height * 0.1);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('single-letter shortcuts are suppressed while typing', async ({ page }) => {
  await enterStudy(page);
  await page.keyboard.press('Control+k');
  await page.getByPlaceholder('Jump to subject or tool').fill('n');
  await expect(page.getByTestId('flashcard')).toContainText("What is Hooke's law?");
});
