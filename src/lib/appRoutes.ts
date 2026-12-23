import type { MainView } from '../types/study';

/** Top-level surface: marketing landing vs study workspace */
export type AppSurface = 'landing' | 'app' | 'legal_impressum' | 'legal_datenschutz';

/** Canonical browser paths for every navigable workspace view (under /app). */
export const VIEW_TO_PATH: Record<MainView, string> = {
  home: '/app',
  overview: '/app/overview',
  inbox: '/app/inbox',
  subjects: '/app/subjects',
  settings: '/app/settings',
  workspace: '/app/workspace',
  probe_lek: '/app/probe-lek',
  teacher_dna: '/app/teacher-dna',
  lek_predictor: '/app/lek-predictor',
  active_learning: '/app/active-learning',
  daily_flow: '/app/daily-flow',
  whiteboard: '/app/whiteboard',
  quiz: '/app/quiz',
  timetable: '/app/timetable',
  login: '/app/login',
  legal_impressum: '/impressum',
  legal_datenschutz: '/datenschutz',
  not_found: '/404',
};

/** Legacy paths (pre-redesign) still resolve for bookmarks / Phase 1 deep links. */
const LEGACY_PATH_TO_VIEW: Record<string, MainView> = {
  '/overview': 'overview',
  '/inbox': 'inbox',
  '/subjects': 'subjects',
  '/settings': 'settings',
  '/workspace': 'workspace',
  '/probe-lek': 'probe_lek',
  '/teacher-dna': 'teacher_dna',
  '/lek-predictor': 'lek_predictor',
  '/active-learning': 'active_learning',
  '/daily-flow': 'daily_flow',
  '/whiteboard': 'whiteboard',
  '/quiz': 'quiz',
  '/timetable': 'timetable',
  '/login': 'login',
  '/home': 'home',
};

const PATH_TO_VIEW: Record<string, MainView> = {
  ...Object.fromEntries(
    Object.entries(VIEW_TO_PATH).map(([view, path]) => [path, view as MainView])
  ),
  ...LEGACY_PATH_TO_VIEW,
} as Record<string, MainView>;

PATH_TO_VIEW['/app/home'] = 'home';
PATH_TO_VIEW['/app/'] = 'home';
PATH_TO_VIEW['/app/notes'] = 'inbox';
PATH_TO_VIEW['/app/plan'] = 'timetable';
PATH_TO_VIEW['/app/focus'] = 'home';
PATH_TO_VIEW['/app/spickzettel'] = 'home';

export function pathForView(view: MainView): string {
  return VIEW_TO_PATH[view] ?? '/app';
}

export function surfaceFromPath(pathname: string, hash = ''): AppSurface {
  const pathLower = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const hashLower = hash.toLowerCase();

  if (pathLower === '/impressum' || hashLower.includes('impressum')) return 'legal_impressum';
  if (pathLower === '/datenschutz' || hashLower.includes('datenschutz')) return 'legal_datenschutz';

  if (
    pathLower === '/' ||
    pathLower === '' ||
    pathLower === '/landing' ||
    pathLower.startsWith('/#')
  ) {
    // Hash deep-links into the app from older flows
    if (hashLower.includes('/login')) return 'app';
    if (hashLower.includes('/whiteboard')) return 'app';
    if (hashLower.includes('/settings')) return 'app';
    return 'landing';
  }

  return 'app';
}

export function viewFromPath(pathname: string, hash = ''): MainView | null {
  const pathLower = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const hashLower = hash.toLowerCase();

  // Marketing landing is not a MainView
  if (pathLower === '/' || pathLower === '' || pathLower === '/landing') {
    if (hashLower.includes('impressum')) return 'legal_impressum';
    if (hashLower.includes('datenschutz')) return 'legal_datenschutz';
    if (hashLower.includes('/login')) return 'login';
    if (hashLower.includes('/whiteboard')) return 'whiteboard';
    if (hashLower.includes('/settings')) return 'settings';
    return null;
  }

  if (PATH_TO_VIEW[pathLower]) return PATH_TO_VIEW[pathLower];

  if (hashLower.includes('impressum')) return 'legal_impressum';
  if (hashLower.includes('datenschutz')) return 'legal_datenschutz';
  if (hashLower.includes('/login')) return 'login';
  if (hashLower.includes('/whiteboard')) return 'whiteboard';
  if (hashLower.includes('/settings')) return 'settings';

  // /app with no trailing view → home
  if (pathLower === '/app') return 'home';

  return 'not_found';
}
