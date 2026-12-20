import { describe, expect, it } from 'vitest';
import { createInitialAppState } from '@/data/seedData';
import { getSubjectSchema, SUBJECT_SCHEMAS } from '@/data/subjectSchemas';
import { PHYSICS_CURVE_TABLE } from '@/data/teacherDnaProfiles';
import {
  getExamBanner,
  gradeTaskDeterministic,
  isEffectivelyEmptyAnswer,
} from '@/lib/gradingGuard';
import {
  auditReturnedTest,
  calculateExamSummary,
  calculateTaskAwardedPoints,
  getGermanNoteFromPercentage,
  getGradeCurveThresholds,
} from '@/utils/gradingEngine';
import type { ProbeLEKExam } from '@/types/study';

const EMPTY_INPUTS: Array<string | null | undefined> = [
  '',
  '   ',
  '(keine Antwort eingetragen)',
  null,
  undefined,
];

function emptyExamFrom(exam: ProbeLEKExam, raw: string): ProbeLEKExam {
  return {
    ...exam,
    tasks: exam.tasks.map((task) => ({
      ...task,
      studentAnswer: raw,
      marks: [],
      awardedPoints: task.maxPoints,
    })),
  };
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
    expect(getExamBanner([result]).label).not.toMatch(/Note 1|Top German Note/i);
  });

  it('covers empty-answer invariants across all 8 subjects', () => {
    const subjects = createInitialAppState().subjects;
    expect(subjects).toHaveLength(8);
    for (const subject of subjects) {
      for (const raw of ['', '   ', '(keine Antwort eingetragen)']) {
        const summary = calculateExamSummary(emptyExamFrom(subject.activeExam, raw));
        expect(summary.totalAwarded).toBe(0);
        expect(summary.totalMax).toBeGreaterThan(0);
        expect(summary.answeredCount).toBe(0);
        expect(summary.note).not.toBe(1);
        expect(summary.examBanner.label).not.toMatch(/Note 1|Top German Note/i);
        expect(summary.examBanner.tone).toBe('neutral');
      }
    }
  });

  it('History sample paper with an empty answer stays 0.0 / 6.0', () => {
    const history = createInitialAppState().subjects.find((subject) => subject.id === 'history');
    expect(history).toBeTruthy();
    const summary = calculateExamSummary(history!.activeExam);
    expect(summary.totalAwarded).toBe(0);
    expect(summary.totalMax).toBe(6);
    expect(summary.note).not.toBe(1);
    expect(`${summary.totalAwarded.toFixed(1)} / ${summary.totalMax.toFixed(1)}`).toBe('0.0 / 6.0');
  });
});

describe('Physics What-If, Folgefehler, and Notenspiegel', () => {
  it('0,28 N → 28 g lifts 19.0/20 Note 2 to 19.5/20 Note 1', () => {
    const physics = createInitialAppState().subjects.find((subject) => subject.id === 'physics')!;
    const exam = physics.activeExam;
    const before = calculateExamSummary(exam);
    expect(before.totalAwarded).toBe(19);
    expect(before.totalMax).toBe(20);
    expect(getGermanNoteFromPercentage(before.percentage, exam.curveStrictness, PHYSICS_CURVE_TABLE).note).toBe(2);

    const slip = exam.tasks
      .flatMap((task) => task.marks)
      .find((mark) => mark.simulatorLabel?.includes('0,28 N'));
    expect(slip?.id).toBe('m-sok-1');
    expect(slip?.penalty).toBe(-0.5);

    const after = calculateExamSummary(exam, exam.curveStrictness, new Set([slip!.id]));
    expect(after.totalAwarded).toBe(19.5);
    expect(getGermanNoteFromPercentage(after.percentage, exam.curveStrictness, PHYSICS_CURVE_TABLE).note).toBe(1);
  });

  it('Folgefehler flags the original slip and keeps valid follow-through credit', () => {
    const exam: ProbeLEKExam = {
      id: 'folgefehler-demo',
      title: 'Folgefehler demo',
      date: '2026-12-19',
      klasse: 'Grade 8',
      studentName: '',
      durationMinutes: 20,
      gradingMode: 'standard',
      curveStrictness: 90,
      status: 'graded',
      tasks: [
        {
          aufgabeId: '1',
          operator: 'Berechne',
          promptDe: 'Berechne den Zwischenwert.',
          promptEn: 'Calculate the intermediate value.',
          maxPoints: 1,
          awardedPoints: 0,
          answerStyle: 'grid',
          sourceCitation: 'Demo',
          studentAnswer: 'F = 12 N',
          expectedSolution: 'F = 10 N',
          estimatedMinutes: 4,
          marks: [
            {
              id: 'slip',
              korrekturzeichen: 'f',
              penalty: -1,
              category: 'concept_gap',
              folgefehler: false,
              fullPointExample: 'F = 10 N',
              ruleToRemember: 'Use the class conversion.',
            },
          ],
        },
        {
          aufgabeId: '2',
          operator: 'Berechne',
          promptDe: 'Rechne mit dem Ergebnis aus Aufgabe 1 weiter.',
          promptEn: 'Continue with the result from task 1.',
          maxPoints: 2,
          awardedPoints: 2,
          answerStyle: 'grid',
          sourceCitation: 'Demo',
          studentAnswer: 'Weiter mit 12 N, Methode korrekt.',
          expectedSolution: 'Weiter mit 10 N, Methode korrekt.',
          estimatedMinutes: 4,
          marks: [
            {
              id: 'follow',
              korrekturzeichen: 'F',
              penalty: 0,
              category: 'correct',
              folgefehler: true,
              fullPointExample: 'Methode bleibt gültig.',
              ruleToRemember: 'Folgefehler keeps follow-through credit.',
            },
          ],
        },
      ],
    };

    const summary = calculateExamSummary(exam);
    expect(summary.perTaskAwarded['1']).toBe(0);
    expect(summary.perTaskAwarded['2']).toBe(2);
    expect(summary.folgefehlerCount).toBe(1);
    expect(summary.totalAwarded).toBe(2);

    const audit = auditReturnedTest(
      [
        {
          aufgabeId: '1',
          maxPoints: 1,
          teacherAwarded: 0,
          hasValidRechenweg: true,
          dependsOnPreviousWrongResult: false,
          methodCorrectAfterPreviousError: false,
          note: 'original slip',
        },
        {
          aufgabeId: '2',
          maxPoints: 2,
          teacherAwarded: 0.5,
          hasValidRechenweg: true,
          dependsOnPreviousWrongResult: true,
          methodCorrectAfterPreviousError: true,
          note: 'follow-through',
        },
      ],
      0.5,
    );
    expect(audit.folgefehlerFlags).toHaveLength(1);
    expect(audit.folgefehlerFlags[0]?.aufgabeId).toBe('2');
    expect(audit.folgefehlerFlags[0]?.suggestedGain).toBeGreaterThan(0);
  });

  it('Notenspiegel strictness slider shifts thresholds monotonically', () => {
    const samples = [80, 88, 92, 97.5, 98];
    const tables = samples.map((value) => getGradeCurveThresholds(value));
    for (let i = 1; i < tables.length; i += 1) {
      const prev = tables[i - 1]!;
      const next = tables[i]!;
      for (let note = 0; note < 5; note += 1) {
        expect(next[note]!.minPercent).toBeGreaterThanOrEqual(prev[note]!.minPercent);
      }
    }
    expect(getGermanNoteFromPercentage(97.5, 80).note).toBe(1);
    expect(getGermanNoteFromPercentage(97.5, 98).note).not.toBe(1);
  });
});

describe('English qualitative worksheet', () => {
  it('does not fabricate a numerical total or Note', () => {
    const schema = getSubjectSchema('english');
    const english = createInitialAppState().subjects.find((subject) => subject.id === 'english')!;
    expect(schema.hasNumericGrade).toBe(false);
    expect(english.activeExam.noOverallGradeEstimate).toBe(true);
    expect(schema.qualitativeNotice).toMatch(/no total numerical grade/i);
  });

  it('keeps Physics penalties out of English Teacher DNA', () => {
    const labels = getSubjectSchema('english')
      .teacherPenalties.map((rule) => rule.label)
      .join(' ');
    for (const banned of ['Missing Unit', 'Antwortsatz', 'Sketch', 'Rechenweg']) {
      expect(labels).not.toContain(banned);
    }
  });
});

describe('LLM math cannot override the deterministic guard', () => {
  it('ignores a proposed full-mark score when the answer is empty', () => {
    const awarded = calculateTaskAwardedPoints(20, [], new Set(), '');
    expect(awarded).toBe(0);
    const result = gradeTaskDeterministic({
      studentAnswer: '',
      proposedPoints: 20,
      maxPoints: 20,
    });
    expect(result.awardedPoints).toBe(0);
  });
});

describe('Subject schema catalog', () => {
  it('exposes a schema for every seeded subject', () => {
    for (const subject of createInitialAppState().subjects) {
      expect(SUBJECT_SCHEMAS[subject.id as keyof typeof SUBJECT_SCHEMAS]).toBeTruthy();
    }
  });
});
