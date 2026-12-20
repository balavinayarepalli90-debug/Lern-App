import { expect, test } from '@playwright/test';
import { enterStudy, openSubject, openTool, TOOLS } from './helpers';

test('all 6 tools open and interact cleanly', async ({ page }) => {
  await enterStudy(page);
  for (const tool of TOOLS) {
    await openTool(page, tool);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('body')).not.toBeEmpty();
  }
  await openTool(page, 'Active Learning');
  await page.getByRole('button', { name: 'Show all 12 modes' }).click();
  await expect(page.getByRole('button', { name: 'Oral Mitarbeit' })).toBeVisible();
  await openTool(page, 'Daily Flow & A4');
  await page.getByRole('button', { name: /Spickzettel A4/ }).click();
  await expect(page.getByRole('button', { name: /Alle 8 Profile/ })).toBeVisible();
});

test('slide-out Menu and Sources drawers work on compact viewports', async ({ page }) => {
  const width = page.viewportSize()?.width ?? 1365;
  test.skip(width >= 1024, 'Drawers are the compact-layout navigation');
  await enterStudy(page);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('button', { name: 'History', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Sources' }).click();
  await expect(page.getByText('Grounded Sources').locator('visible=true')).toBeVisible();
  await page.getByRole('button', { name: 'Close sources' }).nth(1).click();
});

test('light paper and warm dark tokens apply', async ({ page }) => {
  await enterStudy(page);
  const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(light).toBe('rgb(247, 246, 242)');
  await page.getByRole('button', { name: 'Theme' }).click();
  const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(dark).toBe('rgb(22, 21, 19)');
  const card = await page.getByTestId('mastery-counts').locator('div').first().evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(card).toBe('rgb(31, 30, 27)');
});

test('print media forces light paper on Probe-LEK and Must-Know Recap', async ({ page }) => {
  await enterStudy(page);
  await page.getByRole('button', { name: 'Theme' }).click();
  await openTool(page, 'Probe-LEK & Grader');
  await page.emulateMedia({ media: 'print' });
  const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bodyBg).toBe('rgb(247, 246, 242)');
  const probeBg = await page.getByTestId('probe-lek').evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(['rgb(247, 246, 242)', 'rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)']).toContain(probeBg);
  await page.emulateMedia({ media: 'screen' });
  await openTool(page, 'Study Workspace');
  await page.emulateMedia({ media: 'print' });
  const recapBg = await page.getByTestId('must-know-recap').evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(['rgb(247, 246, 242)', 'rgb(255, 255, 255)']).toContain(recapBg);
});

test('Physics What-If updates 19,0 Note 2 to 19,5 Note 1', async ({ page }) => {
  await enterStudy(page);
  await openTool(page, 'Probe-LEK & Grader');
  await expect(page.getByTestId('probe-lek')).toContainText('19,0 / 20,0');
  await expect(page.getByTestId('probe-lek')).toContainText('Note 2');
  await page.getByRole('checkbox').check();
  await expect(page.getByTestId('probe-lek')).toContainText('19,5 / 20,0');
  await expect(page.getByTestId('probe-lek')).toContainText('Note 1');
});

test('English Teacher DNA has no Physics penalties and no fake total grade', async ({ page }) => {
  await enterStudy(page);
  await openSubject(page, 'English');
  await openTool(page, 'Teacher DNA');
  await expect(page.getByTestId('teacher-dna')).toBeVisible();
  await expect(page.getByText('Missing Unit')).toHaveCount(0);
  await expect(page.getByText('Antwortsatz')).toHaveCount(0);
  await expect(page.getByText('Sketch')).toHaveCount(0);
  await openTool(page, 'Probe-LEK & Grader');
  await expect(page.getByTestId('probe-lek')).toContainText('qualitative sheet');
  await expect(page.getByTestId('probe-lek')).not.toContainText('Note 1');
});
