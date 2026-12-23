import type { MainView } from '../types/study';

/** Canonical browser paths for every navigable view. */
export const VIEW_TO_PATH: Record<MainView, string> = {
  home: '/',
  overview: '/overview',
  inbox: '/inbox',
  subjects: '/subjects',
  settings: '/settings',
  workspace: '/workspace',
  probe_lek: '/probe-lek',
  teacher_dna: '/teacher-dna',
  lek_predictor: '/lek-predictor',
  active_learning: '/active-learning',
  daily_flow: '/daily-flow',
  whiteboard: '/whiteboard',
  quiz: '/quiz',
  timetable: '/timetable',
  login: '/login',
  legal_impressum: '/impressum',
  legal_datenschutz: '/datenschutz',
  not_found: '/404',
};

const PATH_TO_VIEW: Record<string, MainView> = Object.fromEntries(
  Object.entries(VIEW_TO_PATH).map(([view, path]) => [path, view as MainView])
) as Record<string, MainView>;

PATH_TO_VIEW['/home'] = 'home';

export function pathForView(view: MainView): string {
  return VIEW_TO_PATH[view] ?? '/';
}

export function viewFromPath(pathname: string, hash = ''): MainView | null {
  const pathLower = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const hashLower = hash.toLowerCase();
  if (PATH_TO_VIEW[pathLower]) return PATH_TO_VIEW[pathLower];

  // Hash fallbacks for older deep links
  if (hashLower.includes('impressum')) return 'legal_impressum';
  if (hashLower.includes('datenschutz')) return 'legal_datenschutz';
  if (hashLower.includes('/login')) return 'login';
  if (hashLower.includes('/whiteboard')) return 'whiteboard';
  if (hashLower.includes('/settings')) return 'settings';

  if (pathLower === '/' || pathLower === '') return 'home';
  return 'not_found';
}
