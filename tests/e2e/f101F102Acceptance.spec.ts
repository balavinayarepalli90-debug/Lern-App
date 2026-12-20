import { expect, test } from '@playwright/test';
import { enterStudy, openSourcesIfNeeded, openSubject, openTool } from './helpers';

test('Biology demo gap card renders without an API key and exam mode hides it', async ({ page }) => {
  await enterStudy(page);
  await openSubject(page, 'Biology');
  await openSourcesIfNeeded(page);
  await expect(page.getByTestId('f101-gap-card').locator('visible=true')).toBeVisible();
  await expect(page.getByText('Source gap · Zellatmung').locator('visible=true')).toBeVisible();
  await expect(page.getByRole('button', { name: /add all/i })).toHaveCount(0);
  if ((page.viewportSize()?.width ?? 1365) < 1280) {
    await page.getByRole('button', { name: 'Close sources' }).nth(1).click();
  }
  await openTool(page, 'Probe-LEK & Grader');
  await page.getByRole('button', { name: 'Strict Exam Mode' }).click();
  await openTool(page, 'Study Workspace');
  await openSourcesIfNeeded(page);
  await expect(page.getByTestId('f101-gap-card')).toHaveCount(0);
});

test('F102 demo underlines and recap render with no API key', async ({ page }) => {
  await enterStudy(page);
  await expect(page.getByTestId('f102-demo')).toBeVisible();
  await expect(page.getByTestId('f102-demo')).toContainText('missing cm → m conversion');
  await expect(page.getByTestId('must-know-recap')).toContainText('convert cm to m');
});
