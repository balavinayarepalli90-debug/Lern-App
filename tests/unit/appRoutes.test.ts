import { describe, expect, it } from 'vitest';
import { pathForView, viewFromPath, VIEW_TO_PATH } from '@/lib/appRoutes';
import type { MainView } from '@/types/study';

describe('Sidebar URL sync (pushState / popstate map)', () => {
  it('gives every sidebar view a stable path', () => {
    const required: MainView[] = [
      'home',
      'overview',
      'inbox',
      'subjects',
      'whiteboard',
      'probe_lek',
      'quiz',
      'teacher_dna',
      'lek_predictor',
      'timetable',
      'daily_flow',
      'settings',
      'login',
      'legal_impressum',
      'legal_datenschutz',
      'not_found',
    ];
    for (const view of required) {
      expect(VIEW_TO_PATH[view]).toMatch(/^\//);
      expect(pathForView(view)).toBe(VIEW_TO_PATH[view]);
      expect(viewFromPath(pathForView(view))).toBe(view === 'not_found' ? 'not_found' : view);
    }
  });

  it('preserves login / whiteboard / impressum / datenschutz / settings', () => {
    expect(viewFromPath('/login')).toBe('login');
    expect(viewFromPath('/whiteboard')).toBe('whiteboard');
    expect(viewFromPath('/impressum')).toBe('legal_impressum');
    expect(viewFromPath('/datenschutz')).toBe('legal_datenschutz');
    expect(viewFromPath('/settings')).toBe('settings');
  });

  it('returns not_found for unknown paths (404 fallback)', () => {
    expect(viewFromPath('/this-route-does-not-exist')).toBe('not_found');
  });
});
