import { expect, test } from '@playwright/test';
import { enterStudy, openSubject, openTool, SUBJECTS, TOOLS } from './helpers';

test('getUserMedia stays silent until Voice Dump or Scan Board', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __gumCalls: number }).__gumCalls = 0;
    const media = navigator.mediaDevices;
    if (!media) return;
    const original = media.getUserMedia.bind(media);
    media.getUserMedia = async (constraints) => {
      (window as unknown as { __gumCalls: number }).__gumCalls += 1;
      return original(constraints);
    };
  });
  await enterStudy(page);
  for (const subject of SUBJECTS) {
    await openSubject(page, subject);
  }
  for (const tool of TOOLS) {
    await openTool(page, tool);
  }
  const before = await page.evaluate(() => (window as unknown as { __gumCalls: number }).__gumCalls);
  expect(before).toBe(0);
  await openTool(page, 'Practice');
  await page.getByRole('button', { name: 'Show all 12 modes' }).click();
  await page.getByRole('button', { name: /Voice Dump/ }).click();
  await page.getByRole('button', { name: 'Record Voice Note' }).click();
  const after = await page.evaluate(() => (window as unknown as { __gumCalls: number }).__gumCalls);
  expect(after).toBeGreaterThan(0);
});

test('Show Solution leaves Physics mastery at 2/2/2/1', async ({ page }) => {
  await enterStudy(page);
  const counts = page.getByTestId('mastery-counts');
  const before = (await counts.innerText()).replace(/\s+/g, '');
  await page.getByRole('button', { name: 'Show Solution' }).click();
  await page.getByRole('button', { name: 'Hide Solution' }).click();
  await page.getByRole('button', { name: 'Show Solution' }).click();
  const after = (await counts.innerText()).replace(/\s+/g, '');
  expect(after).toBe(before);
  expect(before.toUpperCase()).toContain('2NEW2SHAKY2SOLID1EXAM-READY');
});

test('Clean Study Share strips grades, DNA, and later messages', async ({ page }) => {
  await enterStudy(page);
  await page.evaluate(() => {
    window.print = () => undefined;
  });
  await openTool(page, 'Probe-LEK');
  await expect(page.getByTestId('probe-lek')).toContainText('19,0 / 20,0');
  await page.getByRole('button', { name: 'More Actions' }).click();
  await page.getByRole('menuitem', { name: 'Clean Share Print (Redacted)' }).click();
  const preview = page.getByTestId('probe-lek');
  await expect(preview).toContainText('____________');
  await expect(preview).toContainText('___ /');
  await expect(preview).not.toContainText('19,0 / 20,0');
  await expect(preview).not.toContainText('Note 2');
  await expect(preview.getByText('Einheit!')).toHaveCount(0);
  await expect(page.getByText('What If I Fix This?')).toHaveCount(0);
});

test('visible surfaces use placeholders instead of personal identifiers', async ({ page }) => {
  await enterStudy(page);
  await openTool(page, 'Probe-LEK');
  await expect(page.getByText('Name:')).toBeVisible();
  await expect(page.getByText('____________')).toBeVisible();
  await expect(page.getByText('Klasse:')).toBeVisible();
  await openTool(page, 'Daily Flow');
  await page.getByRole('button', { name: /Catch-Up, Offline & Rooms/ }).click();
  await expect(page.getByText('/Lernheft_Local/<student>/')).toBeVisible();
});
