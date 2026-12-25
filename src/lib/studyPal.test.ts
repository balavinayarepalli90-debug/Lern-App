import { describe, expect, it, beforeEach } from 'vitest';
import {
  STUDY_PAL_COPY,
  STUDY_PAL_STORAGE_KEY,
  STUDY_PAL_CHANGE_EVENT,
  getStudyPalGradeLine,
  persistStudyPal,
  readStoredStudyPal,
  resolveStudyPalAsset,
  type StudyPalId,
  type StudyPalPose,
} from './studyPal';

const ALL_POSES: StudyPalPose[] = [
  'waving',
  'thinking',
  'whiteboard',
  'celebrating',
  'grading',
  'reading',
  'peeking',
];

describe('StudyPal persistence & events', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
      configurable: true,
    });
  });

  it('defaults to milo when zeno.studyPal is unset', () => {
    expect(readStoredStudyPal()).toBe('milo');
  });

  it('persists sora under zeno.studyPal and survives reload', () => {
    persistStudyPal('sora');
    expect(localStorage.getItem(STUDY_PAL_STORAGE_KEY)).toBe('sora');
    expect(readStoredStudyPal()).toBe('sora');
  });

  it('dispatches zeno:studyPalChange custom event when switching pals', () => {
    let seen: string | null = null;
    if (typeof window !== 'undefined') {
      const handler = (ev: Event) => {
        seen = (ev as CustomEvent<{ pal: StudyPalId }>).detail.pal;
      };
      window.addEventListener(STUDY_PAL_CHANGE_EVENT, handler);
      persistStudyPal('sora');
      window.removeEventListener(STUDY_PAL_CHANGE_EVENT, handler);
      expect(seen).toBe('sora');
    }
  });
});

describe('StudyPal 4-step deterministic asset fallback', () => {
  it('resolves GIF for Milo peeking/reading when motion allowed, and swaps to PNG on reduced motion', () => {
    expect(resolveStudyPalAsset('milo', 'peeking', false).kind).toBe('gif');
    expect(resolveStudyPalAsset('milo', 'peeking', true).kind).toBe('png');
    expect(resolveStudyPalAsset('milo', 'reading', false).kind).toBe('gif');
    expect(resolveStudyPalAsset('milo', 'reading', true).kind).toBe('png');
  });

  it('resolves clean fallbacks for all 7 Sora poses without missing files', () => {
    for (const pose of ALL_POSES) {
      const normal = resolveStudyPalAsset('sora', pose, false);
      const reduced = resolveStudyPalAsset('sora', pose, true);
      expect(['gif', 'png', 'svg']).toContain(normal.kind);
      expect(['png', 'svg']).toContain(reduced.kind);
      if (normal.src) expect(normal.src).toContain('/assets/study-pals/sora/');
      if (reduced.src) expect(reduced.src).toContain('/assets/study-pals/sora/');
    }
    // Pending Sora waving & celebrating fall back to inline SVG per Character Bible
    expect(resolveStudyPalAsset('sora', 'waving', false).kind).toBe('svg');
    expect(resolveStudyPalAsset('sora', 'celebrating', false).kind).toBe('svg');
  });
});

describe('StudyPal EN & DE copy guardrails', () => {
  it('contains zero em-dashes and stays concise across all contexts', () => {
    for (const pal of ['milo', 'sora'] as StudyPalId[]) {
      for (const [ctx, pair] of Object.entries(STUDY_PAL_COPY[pal])) {
        for (const lang of ['en', 'de'] as const) {
          const line = pair[lang];
          expect(line, `${pal}.${ctx}.${lang} has em-dash`).not.toContain('—');
          expect(line, `${pal}.${ctx}.${lang} has triple exclamation`).not.toContain('!!!');
          expect(line.trim().split(/\s+/).length).toBeLessThanOrEqual(10);
        }
      }
    }
  });

  it('maps Probe-LEK score bands cleanly', () => {
    expect(getStudyPalGradeLine('milo', 'en', 90)).toBe(STUDY_PAL_COPY.milo.gradeStrong.en);
    expect(getStudyPalGradeLine('milo', 'de', 72)).toBe(STUDY_PAL_COPY.milo.gradeDeveloping.de);
    expect(getStudyPalGradeLine('sora', 'en', 40)).toBe(STUDY_PAL_COPY.sora.gradeReview.en);
  });
});
