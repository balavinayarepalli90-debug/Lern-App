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
  await openTool(page, 'Active Learning');
  await page.getByTestId('voice-dump').click();
  const after = await page.evaluate(() => (window as unknown as { __gumCalls: number }).__gumCalls);
  expect(after).toBeGreaterThan(0);
});

test('Show Solution leaves Physics mastery at 2/2/2/1', async ({ page }) => {
  await enterStudy(page);
  await expect(page.getByTestId('mastery-counts')).toHaveText('Mastery 2/2/2/1');
  await page.getByTestId('show-solution').click();
  await page.getByTestId('show-solution').click();
  await page.getByTestId('show-solution').click();
  await expect(page.getByTestId('mastery-counts')).toHaveText('Mastery 2/2/2/1');
});

test('Clean Study Share strips grades, DNA, and later messages', async ({ page }) => {
  await enterStudy(page);
  await page.getByRole('button', { name: 'Clean Study Share' }).click();
  const preview = page.getByTestId('share-preview');
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('Messages after this share are not included. Grades are not included.');
  await expect(preview).not.toContainText('Note 2');
  await expect(preview).not.toContainText('Missing Unit');
  await expect(preview).not.toContainText('later private turn');
  await expect(preview).not.toContainText('19,0');
});

test('visible surfaces use placeholders instead of personal identifiers', async ({ page }) => {
  await enterStudy(page);
  await openTool(page, 'Teacher DNA');
  await expect(page.getByText('<student>')).toBeVisible();
  await openTool(page, 'Probe-LEK & Grader');
  await expect(page.getByText('Name: <student>')).toBeVisible();
  await openTool(page, 'Daily Flow & A4');
  await page.getByRole('button', { name: 'Catch-Up & Drive' }).click();
  await expect(page.getByTestId('drive-path')).toHaveText('/Lernheft_Backups/<class>/');
});
