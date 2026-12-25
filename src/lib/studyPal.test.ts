import { describe, expect, it, beforeEach } from 'vitest';
import {
  STUDY_PAL_CALM_KEY,
  STUDY_PAL_COPY,
  STUDY_PAL_STORAGE_KEY,
  STUDY_PAL_CHANGE_EVENT,
  getHomeStudyNudge,
  getQuizStreakNudge,
  getStudyPalGradeLine,
  persistCalmMode,
  persistStudyPal,
  readStoredCalmMode,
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

describe('StudyPal persistence, Calm Mode & events', () => {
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

  it('persists Calm Mode under zeno.studyPalCalmMode', () => {
    expect(readStoredCalmMode()).toBe(false);
    persistCalmMode(true);
    expect(localStorage.getItem(STUDY_PAL_CALM_KEY)).toBe('true');
    expect(readStoredCalmMode()).toBe(true);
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

describe('StudyPal transparent watermark-free SVG parity', () => {
  it('resolves exact transparent inline SVG parity across all 7 poses for both Milo and Sora', () => {
    for (const pal of ['milo', 'sora'] as StudyPalId[]) {
      for (const pose of ALL_POSES) {
        const normal = resolveStudyPalAsset(pal, pose, false);
        const reduced = resolveStudyPalAsset(pal, pose, true);
        expect(normal.kind).toBe('svg');
        expect(normal.src).toBeNull();
        expect(reduced.kind).toBe('svg');
        expect(reduced.src).toBeNull();
      }
    }
  });
});

describe('StudyPal cramming nudges & EN/DE guardrails', () => {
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

  it('prioritizes upcoming test, then due cards, then baseline greeting on Home', () => {
    expect(
      getHomeStudyNudge('milo', 'en', { upcomingTest: { title: 'Physics test', daysUntil: 2 }, dueCards: 5 })
    ).toBe('Physics test in 2 days.');
    expect(
      getHomeStudyNudge('sora', 'de', { upcomingTest: { title: 'Physik-Test', daysUntil: 2 }, dueCards: 5 })
    ).toBe('Physik-Test in 2 Tagen.');
    expect(getHomeStudyNudge('milo', 'en', { dueCards: 3 })).toBe('3 cards due.');
    expect(getHomeStudyNudge('sora', 'de', { dueCards: 3 })).toBe('3 Karten fällig.');
    expect(getHomeStudyNudge('milo', 'en', {})).toBe(STUDY_PAL_COPY.milo.greeting.en);
  });

  it('formats streak and Probe-LEK score-band nudges without em-dashes', () => {
    expect(getQuizStreakNudge('milo', 'en', 3)).toBe('3 in a row. Steady pace.');
    expect(getQuizStreakNudge('sora', 'de', 3)).toBe('3 in Folge. Ruhig weiter.');
    expect(getStudyPalGradeLine('milo', 'en', 90)).toBe(STUDY_PAL_COPY.milo.gradeStrong.en);
    expect(getStudyPalGradeLine('milo', 'de', 72)).toBe(STUDY_PAL_COPY.milo.gradeDeveloping.de);
    expect(getStudyPalGradeLine('sora', 'en', 40)).toBe(STUDY_PAL_COPY.sora.gradeReview.en);
  });
});
