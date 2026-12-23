import { describe, expect, it } from 'vitest';
import { pathForView, viewFromPath, surfaceFromPath, VIEW_TO_PATH } from '@/lib/appRoutes';
import type { MainView } from '@/types/study';

describe('Sidebar URL sync (pushState / popstate map)', () => {
  it('gives every sidebar view a stable /app path', () => {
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
      const resolved = viewFromPath(pathForView(view));
      if (view === 'not_found') {
        expect(resolved).toBe('not_found');
      } else {
        expect(resolved).toBe(view);
      }
    }
  });

  it('maps landing / separately from workspace /app', () => {
    expect(surfaceFromPath('/')).toBe('landing');
    expect(surfaceFromPath('/app')).toBe('app');
    expect(viewFromPath('/')).toBeNull();
    expect(viewFromPath('/app')).toBe('home');
  });

  it('preserves login / whiteboard / impressum / datenschutz / settings', () => {
    expect(viewFromPath('/app/login')).toBe('login');
    expect(viewFromPath('/app/whiteboard')).toBe('whiteboard');
    expect(viewFromPath('/impressum')).toBe('legal_impressum');
    expect(viewFromPath('/datenschutz')).toBe('legal_datenschutz');
    expect(viewFromPath('/app/settings')).toBe('settings');
    // Legacy bookmarks still resolve
    expect(viewFromPath('/login')).toBe('login');
    expect(viewFromPath('/whiteboard')).toBe('whiteboard');
    expect(viewFromPath('/settings')).toBe('settings');
  });

  it('returns not_found for unknown paths (404 fallback)', () => {
    expect(viewFromPath('/this-route-does-not-exist')).toBe('not_found');
  });
});
