import { expect, test } from '@playwright/test';
import { enterStudy, openSubject, openTool } from './helpers';

test('Biology demo gap card renders without an API key and exam mode hides it', async ({ page }) => {
  await enterStudy(page);
  await openSubject(page, 'Biology');
  await expect(page.getByTestId('f101-gap-card')).toBeVisible();
  await expect(page.getByText('1 of 1')).toBeVisible();
  await expect(page.getByRole('button', { name: /add all/i })).toHaveCount(0);
  await openTool(page, 'Probe-LEK & Grader');
  await page.getByRole('button', { name: 'Strict Exam Mode' }).click();
  await openTool(page, 'Study Workspace');
  await expect(page.getByTestId('f101-gap-card')).toHaveCount(0);
});

test('F102 demo underlines and recap render with no API key', async ({ page }) => {
  await enterStudy(page);
  await expect(page.getByTestId('f102-demo')).toBeVisible();
  await expect(page.getByTestId('must-know-recap')).toContainText('always convert cm to m');
});
