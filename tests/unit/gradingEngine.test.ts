import { describe, expect, it } from 'vitest';
import {
  applyFolgefehler,
  computeTotal,
  gradeQualitativeWorksheet,
  gradeTask,
  gradeWholeExam,
  isEmptyStudentAnswer,
  resolveGermanNote,
  resolveGermanNoteFromSlider,
  simulateWhatIf,
  thresholdsForSlider,
} from '@/lib/gradingEngine';
import { SUBJECTS } from '@/data/subjects';

const EMPTY_INPUTS: Array<string | null | undefined> = [
  '',
  '   ',
  '(keine Antwort eingetragen)',
  '(Keine Antwort eingetragen.)',
  '-',
  '---',
  '?',
  'n/a',
  null,
  undefined,
];

describe('Deterministic Point Engine (Zero LLM Math)', () => {
  it.each(EMPTY_INPUTS)('empty/placeholder %j scores 0.0 and never Note 1', (raw) => {
    expect(isEmptyStudentAnswer(raw)).toBe(true);
    const res = gradeTask({ maxPoints: 6, rawAnswer: raw, rubricPoints: 6, llmSuggestedScore: 6, llmNote: 1 });
    expect(res.points).toBe(0);
    expect(res.showTopNoteBanner).toBe(false);
    expect(res.note).not.toBe(1);
  });

  it('covers empty-answer invariants across all 8 subjects', () => {
    for (const subject of SUBJECTS) {
      for (const raw of ['', '   ', '(keine Antwort eingetragen)']) {
        const maxPoints = subject.id === 'history' ? 6 : 20;
        const res = gradeTask({ maxPoints, rawAnswer: raw, rubricPoints: maxPoints, llmSuggestedScore: maxPoints });
        expect(res.points, subject.name).toBe(0);
        expect(res.showTopNoteBanner, subject.name).toBe(false);
        expect(`${res.points.toFixed(1)} / ${maxPoints.toFixed(1)}`).toBe(`0.0 / ${maxPoints.toFixed(1)}`);
      }
    }
  });

  it('whole empty exam yields 0% and Note 6', () => {
    const exam = gradeWholeExam(
      [
        { rawAnswer: '', maxPoints: 10 },
        { rawAnswer: '(keine Antwort eingetragen)', maxPoints: 10 },
      ],
      'physics',
    );
    expect(exam.points).toBe(0);
    expect(exam.percent).toBe(0);
    expect(exam.note).toBe(6);
    expect(exam.showTopNoteBanner).toBe(false);
  });

  it('ignores LLM numeric leakage', () => {
    const res = gradeTask({
      maxPoints: 6,
      rawAnswer: 'Die Industrielle Revolution begann in England.',
      rubricPoints: 4,
      llmSuggestedScore: 6,
      llmNote: 1,
      bonusPoints: 5,
      computedScore: 6,
    });
    expect(res.points).toBe(4);
    expect(res.note).not.toBe(1);
  });

  it('What-If 0.28 N -> 28 g promotes 19.0 Note 2 to 19.5 Note 1', () => {
    const baseline = simulateWhatIf(19, 20, [{ id: 'conv-028', delta: 0.5, active: false }], 'physics');
    expect(baseline.points).toBe(19);
    expect(baseline.percent).toBeCloseTo(95, 4);
    expect(baseline.note).toBe(2);

    const fixed = simulateWhatIf(19, 20, [{ id: 'conv-028', delta: 0.5, active: true }], 'physics');
    expect(fixed.rawPoints).toBe(19);
    expect(fixed.points).toBe(19.5);
    expect(fixed.percent).toBeCloseTo(97.5, 4);
    expect(fixed.note).toBe(1);

    const reverted = simulateWhatIf(19, 20, [{ id: 'conv-028', delta: 0.5, active: false }], 'physics');
    expect(reverted.points).toBe(19);
    expect(reverted.note).toBe(2);
  });

  it('clamps What-If overflow at maxPoints and honors Strict 98%', () => {
    const overflow = simulateWhatIf(
      19,
      20,
      [
        { id: 'a', delta: 0.5, active: true },
        { id: 'b', delta: 0.5, active: true },
      ],
      'physics',
    );
    expect(overflow.points).toBe(20);
    const strict = simulateWhatIf(19, 20, [{ id: 'conv-028', delta: 0.5, active: true }], 'strict');
    expect(strict.points).toBe(19.5);
    expect(strict.note).toBe(2);
  });

  it('Folgefehler flags the original slip and credits valid follow-through', () => {
    const result = applyFolgefehler([
      { id: 'weight', awarded: 0, maxPoints: 1, isOriginalSlip: true, followThroughValid: false },
      { id: 'work', awarded: 3, maxPoints: 3, isOriginalSlip: false, followThroughValid: true },
    ]);
    expect(result.steps[0].flaggedOriginalSlip).toBe(true);
    expect(result.steps[0].awarded).toBe(0);
    expect(result.steps[1].creditedFollowThrough).toBe(true);
    expect(result.steps[1].awarded).toBe(3);
    expect(result.total).toBe(3);
  });

  it('Notenspiegel slider shifts thresholds monotonically', () => {
    const mild = thresholdsForSlider(80);
    const mid = thresholdsForSlider(90);
    const strict = thresholdsForSlider(100);
    expect(mid.note1).toBeGreaterThan(mild.note1);
    expect(strict.note1).toBeGreaterThan(mid.note1);
    expect(resolveGermanNote(91.99, 'standard')).toBe(2);
    expect(resolveGermanNote(92.0, 'standard')).toBe(1);
    expect(resolveGermanNoteFromSlider(95, 80)).toBe(1);
    expect(resolveGermanNoteFromSlider(95, 100)).toBe(2);
  });

  it('English qualitative worksheets do not fabricate a numeric total', () => {
    const sheet = gradeQualitativeWorksheet(['Grammar', 'for/since', 'German Reason']);
    expect(sheet.numericTotal).toBeNull();
    expect(sheet.note).toBeNull();
    expect(sheet.hideNotenspiegel).toBe(true);
    expect(sheet.physicsPenalties).toEqual([]);
  });

  it('clamps deduction overflow to 0.0', () => {
    expect(computeTotal([-3.5], 2)).toBe(0);
    expect(computeTotal([0.5, 0.5, 0.5], 2)).toBe(1.5);
  });
});
