import { expect, test } from '@playwright/test';
import { collectPageErrors, enterStudy, openSubject, SUBJECTS } from './helpers';

test('all 8 subjects load Study Workspace without crashes or blank screens', async ({ page }) => {
  const errors = collectPageErrors(page);
  await enterStudy(page);
  for (const subject of SUBJECTS) {
    await openSubject(page, subject);
    await expect(page.getByTestId('study-workspace')).toBeVisible();
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.getByRole('heading', { name: 'Study Workspace' })).toBeVisible();
  }
  await openSubject(page, 'English');
  await expect(page.getByTestId('study-workspace')).toBeVisible();
  expect(errors.filter((text) => /reading 'map'|Cannot read properties of undefined/i.test(text))).toEqual([]);
  expect(errors.filter((text) => !/favicon/i.test(text))).toEqual([]);
});

test('History empty answer never awards 6.0 / 6.0', async ({ page }) => {
  await enterStudy(page);
  await openSubject(page, 'History');
  const width = page.viewportSize()?.width ?? 1365;
  if (width < 1024) await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Probe-LEK & Grader', exact: true }).click();
  await expect(page.getByTestId('history-score')).toContainText('0.0 / 6.0');
  await expect(page.getByTestId('history-score')).not.toContainText('Top German Note 1');
});
