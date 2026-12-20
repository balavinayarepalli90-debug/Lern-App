import { expect, test } from '@playwright/test';
import { collectPageErrors, enterStudy, openSubject, openTool, SUBJECTS } from './helpers';

test('all 8 subjects load Study Workspace without crashes or blank screens', async ({ page }) => {
  const errors = collectPageErrors(page);
  await enterStudy(page);
  for (const subject of SUBJECTS) {
    await openSubject(page, subject);
    await expect(page.getByTestId('study-workspace')).toBeVisible();
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.getByText(/Card \d+ \//)).toBeVisible();
  }
  await openSubject(page, 'English');
  await expect(page.getByTestId('study-workspace')).toBeVisible();
  await expect(page.getByText('for vs. since + 2/2 Begründung', { exact: true })).toBeVisible();
  expect(errors.filter((text) => /reading 'map'|Cannot read properties of undefined/i.test(text))).toEqual([]);
  expect(errors.filter((text) => !/favicon|Failed to load resource|GEMINI|net::ERR/i.test(text))).toEqual([]);
});

test('History empty answer never awards 6.0 / 6.0', async ({ page }) => {
  await enterStudy(page);
  await openSubject(page, 'History');
  await openTool(page, 'Probe-LEK');
  await expect(page.getByTestId('probe-lek')).toContainText('0,0 / 6,0');
  await expect(page.getByTestId('probe-lek')).toContainText('(keine Antwort eingetragen)');
  await expect(page.getByTestId('exam-grade-banner')).toContainText('Not yet answered');
  await expect(page.getByText('Top German Note 1')).toHaveCount(0);
});
