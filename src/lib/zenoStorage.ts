/** Typed localStorage helpers for zeno-* keys. */

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

export function saveJSON<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode */
  }
}

export function loadString(key: string, fallback: string): string {
  try {
    const raw = localStorage.getItem(key);
    return raw ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveString(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function loadInt(key: string, fallback: number, min: number, max: number): number {
  try {
    const n = Number.parseInt(localStorage.getItem(key) ?? '', 10);
    if (Number.isNaN(n)) return fallback;
    if (n < min || n > max) return fallback;
    return n;
  } catch {
    return fallback;
  }
}

export const zenoKeys = {
  sidebarMode: 'zeno-sidebar-mode-v2',
  widgets: 'zeno-widgets-v1',
  lastGreetingIdx: 'zeno-last-greeting-idx-v1',
  wb: 'zeno-wb-v2',
  checklist: 'zeno-checklist-v1',
  grade: 'zeno-grade',
  overrides: 'zeno-overrides',
  lang: 'zeno-lang',
  theme: 'zeno-app-theme',
  authMode: 'zeno-auth-mode-v1',
  foldersGuest: 'zeno-folders-guest-v1',
  foldersSignedIn: 'zeno-folders-signedin-v1',
  uploadsGuest: 'zeno-uploads-v1',
  uploadsSignedIn: 'zeno-uploads-signedin-v1',
  planGuest: 'zeno-plan-events-v1',
  planSignedIn: 'zeno-plan-events-signedin-v1',
  gradesGuest: 'zeno-grades-v1',
  gradesSignedIn: 'zeno-grades-signedin-v1',
  globalSubjectGuest: 'zeno-global-subject-v1',
  globalSubjectSignedIn: 'zeno-global-subject-signedin-v1',
  gradingScale: 'zeno-grading-scale-v1',
  schoolProfile: 'zeno-school-profile-v1',
} as const;

export function foldersStorageKey(isSignedIn: boolean): string {
  return isSignedIn ? zenoKeys.foldersSignedIn : zenoKeys.foldersGuest;
}

export function uploadsStorageKey(isSignedIn: boolean): string {
  return isSignedIn ? zenoKeys.uploadsSignedIn : zenoKeys.uploadsGuest;
}

export function planStorageKey(isSignedIn: boolean): string {
  return isSignedIn ? zenoKeys.planSignedIn : zenoKeys.planGuest;
}

export function gradesStorageKey(isSignedIn: boolean): string {
  return isSignedIn ? zenoKeys.gradesSignedIn : zenoKeys.gradesGuest;
}

export function globalSubjectStorageKey(isSignedIn: boolean): string {
  return isSignedIn ? zenoKeys.globalSubjectSignedIn : zenoKeys.globalSubjectGuest;
}