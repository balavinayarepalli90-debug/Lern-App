import { expect, test } from '@playwright/test';
import { enterStudy, openMenuIfNeeded, openSourcesIfNeeded, openSubject, openTool } from './helpers';

test('Biology sources drawer renders without an API key and exam mode locks navigation', async ({ page }) => {
  await enterStudy(page);
  await openSubject(page, 'Biology');
  await openSourcesIfNeeded(page);
  await expect(page.getByText(/Grounded Sources/).locator('visible=true')).toBeVisible();
  await expect(page.getByRole('button', { name: /add all/i })).toHaveCount(0);
  if ((page.viewportSize()?.width ?? 1365) < 1280) {
    await page.getByRole('button', { name: 'Close grounded sources drawer' }).click();
  }
  await openTool(page, 'Probe-LEK');
  await page.getByRole('button', { name: 'Strict Exam Mode' }).click();
  await page.getByRole('button', { name: 'Lock Paper & Start Timer' }).click();
  await openMenuIfNeeded(page);
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'Study Workspace' })).toBeDisabled();
});

test('zero-key demo mode still loads Study Workspace and Probe-LEK', async ({ page }) => {
  await enterStudy(page);
  await expect(page.getByTestId('study-workspace')).toBeVisible();
  await openTool(page, 'Probe-LEK');
  await expect(page.getByTestId('probe-lek')).toBeVisible();
});
