import { describe, expect, it } from 'vitest';
import { gradeTaskDeterministic, getExamBanner, isEffectivelyEmptyAnswer, mayShowNoteOneBanner } from './gradingGuard';
import type { SubjectId } from '../types';

const SUBJECTS: SubjectId[] = [
  'physics',
  'biology',
  'math',
  'german',
  'english',
  'history',
  'politics',
  'wat',
];

const EMPTY_CASES = [
  '',
  '   ',
  null,
  undefined,
  '(keine Antwort eingetragen)',
  'keine Antwort eingetragen',
  'keine Antwort',
  'n/a',
  'k.A.',
  '-',
  '—',
  '?',
  '...',
];

describe('isEffectivelyEmptyAnswer', () => {
  it('treats blanks, sentinels, and punctuation-only strings as empty', () => {
    for (const raw of EMPTY_CASES) {
      expect(isEffectivelyEmptyAnswer(raw), String(raw)).toBe(true);
    }
  });

  it('accepts real answers with at least two alphanumeric characters', () => {
    expect(isEffectivelyEmptyAnswer('Die Soziale Frage entsteht durch Wohnungsnot.')).toBe(false);
    expect(isEffectivelyEmptyAnswer('for 40 years')).toBe(false);
  });
});

describe('BUG-002 empty answers score 0.0 in every subject', () => {
  const maxBySubject: Record<SubjectId, number> = {
    physics: 20,
    biology: 20,
    math: 16,
    german: 15,
    english: 2,
    history: 6,
    politics: 8,
    wat: 12,
  };

  it.each(SUBJECTS)('%s empty sentinel always returns 0.0 / max and never a Note 1 banner', (subject) => {
    const maxPoints = maxBySubject[subject];
    const result = gradeTaskDeterministic({
      studentAnswer: '(keine Antwort eingetragen)',
      proposedPoints: maxPoints,
      maxPoints,
    });
    expect(result.awardedPoints).toBe(0);
    expect(result.maxPoints).toBe(maxPoints);
    expect(result.isUnanswered).toBe(true);
    expect(mayShowNoteOneBanner([result])).toBe(false);
    expect(getExamBanner([result]).label).toMatch(/Not yet answered/i);
    expect(getExamBanner([result]).label).not.toMatch(/Note 1/i);
    expect(getExamBanner([result]).label).not.toMatch(/Top German Note/i);
  });

  it('whitespace-only History task cannot reach 6.0 / 6.0', () => {
    const result = gradeTaskDeterministic({
      studentAnswer: '   ',
      proposedPoints: 6,
      maxPoints: 6,
    });
    expect(result.awardedPoints).toBe(0);
    expect(`${result.awardedPoints.toFixed(1)} / ${result.maxPoints.toFixed(1)}`).toBe('0.0 / 6.0');
  });
});

describe('gradeTaskDeterministic', () => {
  it('clamps and rounds scored answers to 0.5 steps', () => {
    const result = gradeTaskDeterministic({
      studentAnswer: 'F = 4 N',
      proposedPoints: 1.24,
      maxPoints: 2,
    });
    expect(result.awardedPoints).toBe(1);
    expect(result.isUnanswered).toBe(false);
  });
});
