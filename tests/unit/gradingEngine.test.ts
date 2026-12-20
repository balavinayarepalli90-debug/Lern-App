import { describe, expect, it } from 'vitest';
import { biologyHub } from '@/data/biology';
import { englishHub } from '@/data/english';
import { germanHub } from '@/data/german';
import { historyHub } from '@/data/history';
import { mathHub } from '@/data/math';
import { physicsHub } from '@/data/physics';
import { politicsHub } from '@/data/politics';
import { watHub } from '@/data/wat';
import { germanNoteFromPoints } from '@/lib/grades';
import {
  applyFolgefehler,
  resolveGermanNoteFromSlider,
  thresholdsForSlider,
} from '@/lib/gradingEngine';
import {
  getExamBanner,
  gradeTaskDeterministic,
  isEffectivelyEmptyAnswer,
  mayShowNoteOneBanner,
} from '@/lib/gradingGuard';
import type { SubjectHub } from '@/types';

const HUBS: SubjectHub[] = [
  physicsHub,
  mathHub,
  germanHub,
  biologyHub,
  politicsHub,
  watHub,
  englishHub,
  historyHub,
];

const EMPTY_INPUTS: Array<string | null | undefined> = [
  '',
  '   ',
  '(keine Antwort eingetragen)',
  null,
  undefined,
];

function gradeHub(hub: SubjectHub, raw: string | null | undefined) {
  return hub.probeTasks.map((task) =>
    gradeTaskDeterministic({
      studentAnswer: raw,
      proposedPoints: task.maxPoints,
      maxPoints: task.maxPoints,
    }),
  );
}

describe('Empty-answer invariants on the production grader', () => {
  it.each(EMPTY_INPUTS)('empty/placeholder %j scores 0.0 and never Note 1', (raw) => {
    expect(isEffectivelyEmptyAnswer(raw)).toBe(true);
    const result = gradeTaskDeterministic({
      studentAnswer: raw,
      proposedPoints: 6,
      maxPoints: 6,
    });
    expect(result.awardedPoints).toBe(0);
    expect(result.isUnanswered).toBe(true);
    expect(mayShowNoteOneBanner([result])).toBe(false);
    expect(getExamBanner([result]).label).not.toMatch(/Note 1|Top German Note/i);
  });

  it('covers empty-answer invariants across all 8 subjects', () => {
    for (const hub of HUBS) {
      for (const raw of ['', '   ', '(keine Antwort eingetragen)']) {
        const results = gradeHub(hub, raw);
        expect(results.length).toBeGreaterThan(0);
        for (const result of results) {
          expect(result.awardedPoints).toBe(0);
          expect(result.maxPoints).toBeGreaterThan(0);
        }
        expect(mayShowNoteOneBanner(results)).toBe(false);
        expect(getExamBanner(results).label).toMatch(/Not yet answered/i);
        expect(getExamBanner(results).label).not.toMatch(/Note 1|Top German Note/i);
      }
    }
  });

  it('History sample paper with the empty sentinel stays 0.0 / 6.0', () => {
    const task = historyHub.probeTasks[0]!;
    const result = gradeTaskDeterministic({
      studentAnswer: task.studentAnswer,
      proposedPoints: task.proposedPoints,
      maxPoints: task.maxPoints,
    });
    expect(task.studentAnswer).toBe('(keine Antwort eingetragen)');
    expect(result.awardedPoints).toBe(0);
    expect(`${result.awardedPoints.toFixed(1)} / ${result.maxPoints.toFixed(1)}`).toBe('0.0 / 6.0');
    expect(mayShowNoteOneBanner([result])).toBe(false);
  });
});

describe('Physics What-If, Folgefehler, and Notenspiegel', () => {
  it('0,28 N → 28 g lifts 19.0/20 Note 2 to 19.5/20 Note 1', () => {
    const before = physicsHub.probeTasks.reduce((sum, task) => sum + task.proposedPoints, 0);
    const max = physicsHub.probeTasks.reduce((sum, task) => sum + task.maxPoints, 0);
    const slip = physicsHub.probeTasks.find((task) => task.whatIf?.label === '0,28 N → 28 g');
    expect(before).toBe(19);
    expect(max).toBe(20);
    expect(germanNoteFromPoints(before, physicsHub.strictnessTable)).toBe(2);
    expect(slip?.proposedPoints).toBe(1.5);
    expect(slip?.whatIf?.pointsIfFixed).toBe(2);

    const after = before - (slip?.proposedPoints ?? 0) + (slip?.whatIf?.pointsIfFixed ?? 0);
    expect(after).toBe(19.5);
    expect(germanNoteFromPoints(after, physicsHub.strictnessTable)).toBe(1);
  });

  it('Folgefehler flags the original slip and keeps valid follow-through credit', () => {
    const result = applyFolgefehler([
      { id: 'slip', awarded: 0, maxPoints: 1, isOriginalSlip: true, followThroughValid: false },
      { id: 'path', awarded: 1, maxPoints: 2, isOriginalSlip: false, followThroughValid: true },
    ]);
    expect(result.steps[0]?.flaggedOriginalSlip).toBe(true);
    expect(result.steps[0]?.awarded).toBe(0);
    expect(result.steps[1]?.creditedFollowThrough).toBe(true);
    expect(result.steps[1]?.awarded).toBe(2);
    expect(result.total).toBe(2);
  });

  it('Notenspiegel strictness slider shifts thresholds monotonically', () => {
    const samples = [80, 88, 92, 97.5, 100];
    const tables = samples.map((value) => thresholdsForSlider(value));
    for (let i = 1; i < tables.length; i += 1) {
      const prev = tables[i - 1]!;
      const next = tables[i]!;
      expect(next.note1).toBeGreaterThanOrEqual(prev.note1);
      expect(next.note2).toBeGreaterThanOrEqual(prev.note2);
      expect(next.note3).toBeGreaterThanOrEqual(prev.note3);
      expect(next.note4).toBeGreaterThanOrEqual(prev.note4);
      expect(next.note5).toBeGreaterThanOrEqual(prev.note5);
    }
    expect(resolveGermanNoteFromSlider(97.5, 80)).toBe(1);
    expect(resolveGermanNoteFromSlider(97.5, 100)).not.toBe(1);
  });
});

describe('English qualitative worksheet', () => {
  it('does not fabricate a numerical total or Note', () => {
    expect(englishHub.hasNumericGrade).toBe(false);
    expect(englishHub.strictnessTable).toEqual([]);
    expect(englishHub.qualitativeNote).toMatch(/no total numerical grade/i);
  });

  it('keeps Physics penalties out of English Teacher DNA', () => {
    const labels = englishHub.teacherPenalties.map((rule) => rule.label).join(' ');
    for (const banned of ['Missing Unit', 'Antwortsatz', 'Sketch', 'Rechenweg']) {
      expect(labels).not.toContain(banned);
    }
  });
});

describe('LLM math cannot override the deterministic guard', () => {
  it('ignores a proposed full-mark score when the answer is empty', () => {
    const result = gradeTaskDeterministic({
      studentAnswer: '',
      proposedPoints: 20,
      maxPoints: 20,
    });
    expect(result.awardedPoints).toBe(0);
    expect(mayShowNoteOneBanner([result])).toBe(false);
  });
});
