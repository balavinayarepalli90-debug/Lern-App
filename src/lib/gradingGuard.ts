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

const MASH_RE = /^(?:asdf|qwer|qwerty|yxcv|dfgh|hjkl|aaaa+|bbbb+|cccc+|zzz+|test|foo|bar|lorem|ipsum|banane|banana|asdfgh|xyz+)$/i;

export function tokenizeForOverlap(text: string): string[] {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
}

export function answerRelevanceScore(
  studentAnswer: string | null | undefined,
  expectedSolution: string | null | undefined,
  fachbegriffe: string[] = []
): number {
  if (isEffectivelyEmptyAnswer(studentAnswer)) return 0;
  const ansTokens = new Set(tokenizeForOverlap(String(studentAnswer)));
  if (ansTokens.size === 0) return 0;
  const expectedTokens = tokenizeForOverlap(String(expectedSolution || ''));
  const conceptTokens = fachbegriffe.flatMap((f) => tokenizeForOverlap(f));
  const target = new Set([...expectedTokens, ...conceptTokens]);
  if (target.size === 0) {
    // No rubric text: treat any non-empty as unknown (caller may still apply heuristics).
    return 0.5;
  }
  let hits = 0;
  for (const t of ansTokens) {
    if (target.has(t)) hits += 1;
  }
  for (const fb of fachbegriffe) {
    const needle = fb.toLowerCase().trim();
    if (needle.length >= 3 && String(studentAnswer).toLowerCase().includes(needle)) {
      hits += 2;
    }
  }
  const denom = Math.max(3, Math.min(ansTokens.size, target.size));
  return Math.max(0, Math.min(1, hits / denom));
}

export function isIrrelevantOrGibberishAnswer(
  studentAnswer: string | null | undefined,
  expectedSolution: string | null | undefined,
  fachbegriffe: string[] = []
): boolean {
  if (isEffectivelyEmptyAnswer(studentAnswer)) return true;
  const cleaned = String(studentAnswer).trim().toLowerCase();
  const tokens = tokenizeForOverlap(cleaned);
  if (tokens.length === 0) return true;
  if (tokens.every((t) => MASH_RE.test(t))) return true;
  if (tokens.length <= 2 && tokens.some((t) => MASH_RE.test(t))) return true;
  const relevance = answerRelevanceScore(studentAnswer, expectedSolution, fachbegriffe);
  if (relevance < 0.12) return true;
  return false;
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

export interface TaskGradeInputWithRubric extends TaskGradeInput {
  expectedSolution?: string | null;
  fachbegriffe?: string[];
}

export function gradeTaskDeterministic(input: TaskGradeInputWithRubric): TaskGradeResult {
  const safeMax = Math.max(0, Number.isFinite(input.maxPoints) ? input.maxPoints : 0);
  if (isEffectivelyEmptyAnswer(input.studentAnswer)) {
    return {
      awardedPoints: 0,
      maxPoints: safeMax,
      isUnanswered: true,
      feedbackTag: 'unanswered',
    };
  }
  if (
    input.expectedSolution !== undefined &&
    isIrrelevantOrGibberishAnswer(input.studentAnswer, input.expectedSolution, input.fachbegriffe)
  ) {
    return {
      awardedPoints: 0,
      maxPoints: safeMax,
      isUnanswered: false,
      feedbackTag: 'scored',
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
