import { describe, expect, it } from 'vitest';
import { createInitialAppState } from '../../src/data/seedData';
import { calculateExamSummary, calculateTaskAwardedPoints } from '../../src/utils/gradingEngine';
import { isEffectivelyEmptyAnswer } from '../../src/lib/gradingGuard';

describe('Blank-answer 0,0 deterministic grading guard across all 8 subjects', () => {
  const initialState = createInitialAppState();
  const EMPTY_INPUTS = [
    '',
    '   ',
    '(No written answer yet)',
    'no written answer yet',
    '(keine Antwort eingetragen)',
    '(Leer)',
    '-',
    '?',
    'n/a',
  ];

  it('recognizes all empty and sentinel strings as effectively empty', () => {
    for (const sentinel of EMPTY_INPUTS) {
      expect(isEffectivelyEmptyAnswer(sentinel)).toBe(true);
    }
    expect(isEffectivelyEmptyAnswer('F = 60 kg * 10 N/kg = 600 N')).toBe(false);
  });

  it('scores 0,0 / max P. (0%, Note 6) on every one of the 8 subjects when all tasks are blank or sentinel', () => {
    expect(initialState.subjects.length).toBeGreaterThanOrEqual(8);

    for (const subject of initialState.subjects) {
      for (const blankText of ['', '(No written answer yet)', '(keine Antwort eingetragen)']) {
        const blankExam = {
          ...subject.activeExam,
          tasks: subject.activeExam.tasks.map((t) => ({
            ...t,
            studentAnswer: blankText,
            marks: [], // Even with zero deduction marks, blank MUST score 0,0!
          })),
        };

        const summary = calculateExamSummary(blankExam);
        expect(summary.totalAwarded, `${subject.id} with "${blankText}"`).toBe(0);
        expect(summary.percentage, `${subject.id} percentage`).toBe(0);
        expect(summary.note, `${subject.id} Note`).toBe(6);
        expect(summary.answeredCount, `${subject.id} answeredCount`).toBe(0);
        expect(summary.unansweredCount, `${subject.id} unansweredCount`).toBe(blankExam.tasks.length);

        for (const t of blankExam.tasks) {
          expect(summary.perTaskAwarded[t.aufgabeId]).toBe(0);
          expect(summary.perTaskUnanswered[t.aufgabeId]).toBe(true);
          expect(calculateTaskAwardedPoints(t.maxPoints, [], new Set(), blankText)).toBe(0);
        }
      }
    }
  });

  it('scores History blank exam 0,0 / max P. and Note 6 by default', () => {
    const history = initialState.subjects.find((s) => s.id === 'history');
    expect(history).toBeDefined();
    const summary = calculateExamSummary(history!.activeExam);
    expect(summary.totalAwarded).toBe(0);
    expect(summary.percentage).toBe(0);
    expect(summary.note).toBe(6);
  });
});
