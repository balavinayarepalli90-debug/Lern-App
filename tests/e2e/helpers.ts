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
  'Probe-LEK',
  'Teacher DNA',
  'LEK Predictor',
  'Practice',
  'Daily Flow',
];

export async function enterStudy(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('lernheft_sidebar_pinned', 'true');
  });
  await page.goto('/');
  await openTool(page, 'Study Workspace');
  await expect(page.getByTestId('study-workspace')).toBeVisible();
}

export async function openMenuIfNeeded(page: Page) {
  const width = page.viewportSize()?.width ?? 1365;
  if (width < 768) {
    await page.getByRole('button', { name: 'Open subject navigation' }).click({ force: true });
  }
}

export async function openSubject(page: Page, name: string) {
  await openMenuIfNeeded(page);
  await page.getByRole('navigation', { name: 'Subject hubs' }).getByRole('button', { name: new RegExp(`^${name}(?:\\s|$)`) }).click();
  await expect(page.getByTestId('study-workspace')).toBeVisible();
}

export async function openTool(page: Page, name: string) {
  await openMenuIfNeeded(page);
  const primary = page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name, exact: true });
  const tools = page.getByRole('navigation', { name: 'Study tools' }).getByRole('button', { name, exact: true });
  if (await primary.count()) {
    await primary.click();
  } else {
    await tools.click();
  }
}

export async function openMoreControlsIfNeeded(page: Page) {
  const width = page.viewportSize()?.width ?? 1365;
  if (width < 1024) {
    const more = page.getByRole('button', { name: /More controls|Weitere Optionen/ });
    if ((await more.getAttribute('aria-expanded')) !== 'true') {
      await more.click();
    }
  }
}

export async function openSourcesIfNeeded(page: Page) {
  const width = page.viewportSize()?.width ?? 1365;
  if (width < 768) {
    await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('button', { name: /Sources|Quellen/ }).click();
    return;
  }
  if (width < 1280) {
    const rail = page.getByRole('button', { name: 'Open grounded sources drawer' });
    if (await rail.isVisible()) {
      await rail.click();
      return;
    }
    await page.getByRole('complementary').getByRole('button', { name: /^Sources/ }).click();
  }
}

export async function toggleTheme(page: Page) {
  const width = page.viewportSize()?.width ?? 1365;
  if (width < 1024) {
    await openMoreControlsIfNeeded(page);
    await page
      .getByRole('dialog', { name: /More display and workspace controls|Weitere Einstellungen/ })
      .getByRole('button', { name: /^(Warm Dark|Light Paper)$/ })
      .click();
    await page.keyboard.press('Escape');
    return;
  }
  await page.getByTestId('theme-toggle').click();
}

export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}
