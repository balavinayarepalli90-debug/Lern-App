const EMPTY_SENTINELS = new Set([
  '',
  '-',
  '—',
  '–',
  '?',
  '...',
  'n/a',
  'k.a.',
  'leer',
  '(leer)',
  'blank',
  '(blank)',
  'unanswered',
  '(unanswered)',
  'no answer',
  '(no answer)',
  'no written answer yet',
  '(no written answer yet)',
  'keine antwort',
  '(keine antwort)',
  '(noch keine antwort)',
  'noch keine antwort',
  '(keine antwort eingetragen)',
  'keine antwort eingetragen',
]);

export function isEffectivelyEmptyAnswer(raw: string | null | undefined): boolean {
  if (typeof raw !== 'string') return true;
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (EMPTY_SENTINELS.has(cleaned)) return true;
  if (/^\(?\s*(no written answer|keine antwort|noch keine antwort|leer|unanswered)\b[^)]*\)?$/i.test(cleaned)) {
    return true;
  }
  const alnumCount = (cleaned.match(/[a-zäöüß0-9]/gi) ?? []).length;
  return alnumCount < 2;
}

export interface TaskGradeInput {
  studentAnswer: string | null | undefined;
  proposedPoints: number;
  maxPoints: number;
}

export interface TaskGradeResult {
  awardedPoints: number;
  maxPoints: number;
  isUnanswered: boolean;
  feedbackTag: 'unanswered' | 'scored';
}

export function gradeTaskDeterministic(input: TaskGradeInput): TaskGradeResult {
  const safeMax = Math.max(0, Number.isFinite(input.maxPoints) ? input.maxPoints : 0);
  if (isEffectivelyEmptyAnswer(input.studentAnswer)) {
    return {
      awardedPoints: 0,
      maxPoints: safeMax,
      isUnanswered: true,
      feedbackTag: 'unanswered',
    };
  }
  const safeProposed = Number.isFinite(input.proposedPoints) ? input.proposedPoints : 0;
  const clamped = Math.min(safeMax, Math.max(0, safeProposed));
  const halfStep = Math.round(clamped * 2) / 2;
  return {
    awardedPoints: halfStep,
    maxPoints: safeMax,
    isUnanswered: false,
    feedbackTag: 'scored',
  };
}

export function getExamBanner(tasks: TaskGradeResult[]): {
  label: string;
  labelDe: string;
  tone: 'neutral' | 'pass' | 'warn';
} {
  const answered = tasks.filter((t) => !t.isUnanswered);
  if (answered.length === 0) {
    return {
      label: 'Not yet answered — 0.0 points awarded.',
      labelDe: 'Noch nicht beantwortet — 0,0 Punkte vergeben.',
      tone: 'neutral',
    };
  }
  const total = tasks.reduce((sum, t) => sum + t.awardedPoints, 0);
  const max = tasks.reduce((sum, t) => sum + t.maxPoints, 0);
  if (max > 0 && total === max && answered.length === tasks.length) {
    return {
      label: 'Full marks achieved across all answered tasks.',
      labelDe: 'Volle Punktzahl in allen beantworteten Aufgaben erreicht.',
      tone: 'pass',
    };
  }
  return {
    label: `${total.toFixed(1)} / ${max.toFixed(1)} P. recorded.`,
    labelDe: `${total.toFixed(1).replace('.', ',')} / ${max.toFixed(1).replace('.', ',')} P. erfasst.`,
    tone: 'warn',
  };
}
