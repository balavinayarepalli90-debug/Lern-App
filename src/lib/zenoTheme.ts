/** Theme persistence compatible with existing lernheft_theme + FOUC script */

export type ZenoTheme = 'light' | 'dark';
export type ZenoThemePreference = 'system' | 'light' | 'dark';

export const CANONICAL_THEME_STORAGE_KEY = 'zeno-theme';
export const THEME_STORAGE_KEY = 'lernheft_theme';
export const THEME_PREF_STORAGE_KEY = 'zeno-theme-pref';

export function readSystemTheme(): ZenoTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function readThemePreference(): ZenoThemePreference {
  try {
    const pref = localStorage.getItem(THEME_PREF_STORAGE_KEY);
    if (pref === 'system' || pref === 'light' || pref === 'dark') return pref;
    const canonical = localStorage.getItem(CANONICAL_THEME_STORAGE_KEY);
    if (canonical === 'dark' || canonical === 'light') return canonical;
    const legacy = localStorage.getItem(THEME_STORAGE_KEY);
    if (legacy === 'dark' || legacy === 'light') return legacy;
  } catch {
    // ignore
  }
  return 'system';
}

export function resolveTheme(pref: ZenoThemePreference): ZenoTheme {
  if (pref === 'system') return readSystemTheme();
  return pref;
}

export function applyTheme(theme: ZenoTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(CANONICAL_THEME_STORAGE_KEY, theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

export function persistThemePreference(pref: ZenoThemePreference): void {
  try {
    localStorage.setItem(THEME_PREF_STORAGE_KEY, pref);
  } catch {
    // ignore
  }
  applyTheme(resolveTheme(pref));
}
