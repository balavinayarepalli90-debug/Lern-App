import { expect, test } from '@playwright/test';
import { enterStudy, openSubject, openTool, TOOLS } from './helpers';

test('all 6 tools open and interact cleanly', async ({ page }) => {
  await enterStudy(page);
  for (const tool of TOOLS) {
    await openTool(page, tool);
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('body')).not.toBeEmpty();
  }
  await openTool(page, 'Practice');
  await page.getByRole('button', { name: 'Show all 12 modes' }).click();
  await expect(page.getByRole('button', { name: /Oral Mitarbeit/ })).toBeVisible();
  await openTool(page, 'Daily Flow');
  await page.getByRole('button', { name: /Spickzettel A4/ }).click();
  await expect(page.getByTestId('must-know-recap')).toBeVisible();
});

test('slide-out Menu and Sources drawers work on compact viewports', async ({ page }) => {
  const width = page.viewportSize()?.width ?? 1365;
  test.skip(width >= 1280, 'Drawers are the compact-layout navigation');
  await enterStudy(page);
  if (width < 768) {
    await page.getByRole('button', { name: 'Open subject navigation' }).click({ force: true });
    await expect(page.getByRole('navigation', { name: 'Subject hubs' }).getByRole('button', { name: /^History/ })).toBeVisible();
    await page.getByRole('button', { name: 'Close navigation drawer' }).click();
  }
  await page.getByRole('button', { name: 'Open grounded sources drawer' }).click();
  await expect(page.getByText(/Grounded Sources/).locator('visible=true')).toBeVisible();
  await page.getByRole('button', { name: 'Close grounded sources drawer' }).click();
});

test('light paper and warm dark tokens apply', async ({ page }) => {
  await enterStudy(page);
  const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(light).toBe('rgb(247, 246, 242)');
  await page.getByTestId('theme-toggle').click();
  const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(dark).toBe('rgb(22, 21, 19)');
  const card = await page.getByTestId('study-card').evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(card).toBe('rgb(31, 30, 27)');
});

test('print media forces light paper on Probe-LEK and Must-Know Recap', async ({ page }) => {
  await enterStudy(page);
  await page.getByTestId('theme-toggle').click();
  await openTool(page, 'Probe-LEK');
  await page.emulateMedia({ media: 'print' });
  const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(['rgb(247, 246, 242)', 'rgb(255, 255, 255)']).toContain(bodyBg);
  const probeBg = await page.getByTestId('probe-lek').locator('.exam-paper-surface').evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(['rgb(247, 246, 242)', 'rgb(255, 255, 255)', 'rgb(255, 254, 252)', 'rgba(0, 0, 0, 0)']).toContain(probeBg);
  await page.emulateMedia({ media: 'screen' });
  await openTool(page, 'Daily Flow');
  await page.getByRole('button', { name: /Spickzettel A4/ }).click();
  await page.emulateMedia({ media: 'print' });
  const recapBg = await page.getByTestId('must-know-recap').evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(['rgb(247, 246, 242)', 'rgb(255, 255, 255)', 'rgb(253, 252, 249)']).toContain(recapBg);
});

test('Physics What-If updates 19,0 Note 2 to 19,5 Note 1', async ({ page }) => {
  await enterStudy(page);
  await openTool(page, 'Probe-LEK');
  await expect(page.getByTestId('probe-lek')).toContainText('19,0 / 20,0');
  await expect(page.getByTestId('probe-lek')).toContainText('Note 2');
  await page.getByText('Fix 0,28 N → 28 g').click();
  await expect(page.getByTestId('simulator-result-box')).toContainText('19,5 / 20,0');
  await expect(page.getByTestId('simulator-result-box')).toContainText('Note 1');
});

test('English Teacher DNA has no Physics penalties and no fake total grade', async ({ page }) => {
  await enterStudy(page);
  await openSubject(page, 'English');
  await openTool(page, 'Teacher DNA');
  await expect(page.getByTestId('teacher-dna')).toBeVisible();
  await expect(page.getByTestId('qualitative-dna-notice')).toBeVisible();
  const penalties = page.getByTestId('qualitative-dna-penalties');
  await expect(penalties).toBeVisible();
  await expect(penalties.getByText('Missing Unit')).toHaveCount(0);
  await expect(penalties.getByText('Antwortsatz')).toHaveCount(0);
  await expect(penalties.getByText('Sketch')).toHaveCount(0);
  await openTool(page, 'Probe-LEK');
  await expect(page.getByTestId('probe-lek')).toContainText('Keine Note');
  await expect(page.getByTestId('exam-grade-banner')).toContainText(/no total numerical grade|no overall numeric grade|qualitative/i);
  await expect(page.getByText('Top German Note 1')).toHaveCount(0);
});
