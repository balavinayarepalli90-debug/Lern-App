import { describe, expect, it } from 'vitest';
import {
  answerRelevanceScore,
  gradeTaskDeterministic,
  isIrrelevantOrGibberishAnswer,
} from '@/lib/gradingGuard';
import { calculateExamSummary, calculateTaskAwardedPoints } from '@/utils/gradingEngine';
import { gradeExamPages } from '@/services/geminiService';
import { createInitialAppState } from '@/data/seedData';
import { saveDsgvoConsent } from '@/lib/consentGate';
import type { GradingMark } from '@/types/study';

describe('Irrelevant / gibberish answer grading (BUG Banane / Grade Full Exam)', () => {
  const expected =
    'F = D · s = 25 N/cm · 4 cm = 100 N. Antwort: Die Federkraft beträgt 100 N.';

  it('scores Banane and empty answers as 0', () => {
    expect(isIrrelevantOrGibberishAnswer('Banane', expected)).toBe(true);
    expect(answerRelevanceScore('Banane', expected)).toBeLessThan(0.12);
    const banana = gradeTaskDeterministic({
      studentAnswer: 'Banane',
      proposedPoints: 4.5,
      maxPoints: 5,
      expectedSolution: expected,
    });
    expect(banana.awardedPoints).toBe(0);

    const empty = gradeTaskDeterministic({
      studentAnswer: '',
      proposedPoints: 5,
      maxPoints: 5,
      expectedSolution: expected,
    });
    expect(empty.awardedPoints).toBe(0);
    expect(empty.isUnanswered).toBe(true);
  });

  it('does not inflate Grade Full Exam totals beyond per-task awards', async () => {
    window.localStorage.clear();
    saveDsgvoConsent({
      mode: 'guest_local',
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: false,
      allowCloudAi: false,
    });

    const physics = createInitialAppState().subjects.find((s) => s.id === 'physics')!;
    const tasks = physics.activeExam.tasks.map((t, idx) => ({
      ...t,
      studentAnswer: idx === 0 ? 'Banane' : t.expectedSolution,
      marks: [] as GradingMark[],
      awardedPoints: 0,
    }));

    const result = await gradeExamPages({
      subject: physics,
      tasks,
      gradingMode: 'standard',
    });

    const summary = calculateExamSummary({
      ...physics.activeExam,
      tasks: result.data,
    });

    const manualSum = result.data.reduce(
      (sum, t) => sum + calculateTaskAwardedPoints(t.maxPoints, t.marks, new Set(), t.studentAnswer),
      0
    );
    expect(summary.totalAwarded).toBe(manualSum);
    expect(result.data[0].awardedPoints).toBe(0);
    expect(summary.totalAwarded).toBeLessThan(summary.totalMax);
    expect(summary.totalAwarded).not.toBe(summary.totalMax);
  });
});
