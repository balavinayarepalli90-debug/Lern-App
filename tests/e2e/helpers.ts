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

const NAV_LABELS: Record<string, string> = {
  'Probe-LEK': 'Probe-LEK & Grader',
  'Teacher DNA': 'Teacher DNA',
  'LEK Predictor': 'LEK Predictor',
};

function viewportWidth(page: Page) {
  return page.viewportSize()?.width ?? 1365;
}

export async function enterStudy(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('lernheft_sidebar_pinned', 'true');
  });
  await page.goto('/');
  await openSubject(page, 'Physics');
}

export async function openMenuIfNeeded(page: Page) {
  if (viewportWidth(page) <= 720) {
    const menu = page.getByRole('button', { name: 'Open menu' });
    if (await menu.isVisible()) {
      await menu.click();
    }
  }
}

async function navScope(page: Page) {
  await openMenuIfNeeded(page);
  const mobile = page.getByRole('navigation', { name: 'Mobile Zeno navigation' });
  if (await mobile.count()) return mobile;
  return page.getByRole('navigation', { name: 'Primary navigation' });
}

export async function openSubjectsHub(page: Page) {
  const nav = await navScope(page);
  await nav.getByRole('button', { name: /Subjects$/ }).click();
  await expect(page.getByRole('region', { name: 'All Subjects' })).toBeVisible();
}

function subjectDoor(page: Page, name: string) {
  return page.locator('.door').filter({ has: page.getByText(name, { exact: true }) });
}

export async function openSubject(page: Page, name: string) {
  await openSubjectsHub(page);
  await subjectDoor(page, name).getByRole('button', { name: 'Study Cards' }).click();
  await expect(page.getByTestId('study-workspace')).toBeVisible();
}

async function openActiveSubjectAction(page: Page, action: 'Study Cards' | 'Practice') {
  await openSubjectsHub(page);
  const activeDoor = page.locator('.door').filter({ hasText: 'Active' });
  await activeDoor.getByRole('button', { name: action }).click();
}

export async function openTool(page: Page, name: string) {
  if (name === 'Study Workspace') {
    await openActiveSubjectAction(page, 'Study Cards');
    await expect(page.getByTestId('study-workspace')).toBeVisible();
    return;
  }
  if (name === 'Practice') {
    await openActiveSubjectAction(page, 'Practice');
    await expect(page.getByRole('button', { name: 'Show all 12 modes' })).toBeVisible();
    return;
  }
  if (name === 'Daily Flow') {
    const topbarSpick = page.locator('.topbar-spick');
    if (await topbarSpick.isVisible()) {
      await topbarSpick.click();
      await page.getByRole('button', { name: /Open Full 2-Page A4/ }).click();
    } else {
      await page.keyboard.press('Control+k');
      await expect(page.getByTestId('quick-jump-panel')).toBeVisible();
      await page.getByPlaceholder('Jump to subject, Probe-LEK, active drill, or source...').fill('Daily Flow');
      await page.getByRole('option', { name: /Daily Flow & Full Spickzettel A4/ }).click();
    }
    await expect(page.getByRole('button', { name: 'Spickzettel A4', exact: true })).toBeVisible();
    return;
  }
  const nav = await navScope(page);
  await nav.getByRole('button', { name: NAV_LABELS[name] ?? name, exact: true }).click();
}

export async function openSourcesIfNeeded(page: Page) {
  const sources = page.getByText(/Grounded Sources/).locator('visible=true');
  if (await sources.count()) return;
  await openSubjectsHub(page);
  await page.locator('.door').filter({ hasText: 'Active' }).getByRole('button', { name: 'Sources' }).click();
}

export async function toggleTheme(page: Page) {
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
