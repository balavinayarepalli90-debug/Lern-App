import { expect, type Page } from '@playwright/test';

export const SUBJECTS = [
  'Physics',
  'Math',
  'German',
  'Biology',
  'Politische Bildung',
  'WAT',
  'English',
  'History',
];

export const TOOLS = [
  'Study Workspace',
  'Probe-LEK & Grader',
  'Teacher DNA',
  'LEK Predictor',
  'Active Learning',
  'Daily Flow & A4',
];

export async function enterStudy(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('study-workspace')).toBeVisible();
}

export async function openMenuIfNeeded(page: Page) {
  const width = page.viewportSize()?.width ?? 1365;
  if (width < 1024) {
    await page.getByRole('button', { name: 'Menu' }).click();
  }
}

export async function openSubject(page: Page, name: string) {
  await openMenuIfNeeded(page);
  await page.getByRole('button', { name, exact: true }).click();
  await expect(page.getByTestId('study-workspace')).toBeVisible();
}

export async function openTool(page: Page, name: string) {
  await openMenuIfNeeded(page);
  await page.getByRole('button', { name, exact: true }).click();
}

export async function openSourcesIfNeeded(page: Page) {
  const width = page.viewportSize()?.width ?? 1365;
  if (width < 1280) {
    await page.getByRole('button', { name: 'Sources' }).click();
  }
}

export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}
