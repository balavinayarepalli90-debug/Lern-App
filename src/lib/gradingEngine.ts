export type NotenspiegelPreset = 'mild' | 'standard' | 'physics' | 'strict';
export type GermanNote = 1 | 2 | 3 | 4 | 5 | 6;
export type SubjectId =
  | 'physics'
  | 'math'
  | 'german'
  | 'biology'
  | 'politik'
  | 'wat'
  | 'english'
  | 'history';

export interface NotenspiegelTable {
  note1: number;
  note2: number;
  note3: number;
  note4: number;
  note5: number;
}

export const NOTENSPIEGEL: Record<NotenspiegelPreset, NotenspiegelTable> = {
  mild: { note1: 88, note2: 75, note3: 60, note4: 45, note5: 25 },
  standard: { note1: 92, note2: 78, note3: 64, note4: 50, note5: 30 },
  physics: { note1: 97.5, note2: 85, note3: 70, note4: 50, note5: 25 },
  strict: { note1: 98, note2: 86, note3: 72, note4: 52, note5: 30 },
};

const EMPTY_SENTINELS = new Set([
  '',
  '-',
  '--',
  '---',
  '—',
  '?',
  '...',
  'n/a',
  'k.a.',
  'keine antwort',
  '(keine antwort eingetragen)',
  'keine antwort eingetragen',
]);

export function isEmptyStudentAnswer(raw: string | null | undefined): boolean {
  if (raw == null) return true;
  if (typeof raw !== 'string') return true;
  const cleaned = raw
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.。]+(?=\)?$)/g, '')
    .trim();
  if (EMPTY_SENTINELS.has(cleaned)) return true;
  if (cleaned.length === 0) return true;
  const alnum = cleaned.match(/[a-zäöüß0-9]/gi) ?? [];
  return alnum.length < 2;
}

export function clampPoints(points: number, maxPoints: number): number {
  const max = Number.isFinite(maxPoints) ? Math.max(0, maxPoints) : 0;
  if (!Number.isFinite(points)) return 0;
  return Math.min(max, Math.max(0, points));
}

export function percentOf(points: number, maxPoints: number): number {
  if (!Number.isFinite(maxPoints) || maxPoints <= 0) return 0;
  return (clampPoints(points, maxPoints) / maxPoints) * 100;
}

export function resolveGermanNote(percent: number, preset: NotenspiegelPreset): GermanNote {
  const table = NOTENSPIEGEL[preset];
  if (percent >= table.note1) return 1;
  if (percent >= table.note2) return 2;
  if (percent >= table.note3) return 3;
  if (percent >= table.note4) return 4;
  if (percent >= table.note5) return 5;
  return 6;
}

export function sliderToPreset(strictness: number): NotenspiegelPreset {
  if (strictness >= 98) return 'strict';
  if (strictness >= 97.5) return 'physics';
  if (strictness >= 92) return 'standard';
  return 'mild';
}

export function thresholdsForSlider(strictness: number): NotenspiegelTable {
  const clamped = Math.min(100, Math.max(80, strictness));
  const t = (clamped - 80) / 20;
  const lerp = (a: number, b: number) => a + (b - a) * t;
  return {
    note1: lerp(NOTENSPIEGEL.mild.note1, NOTENSPIEGEL.strict.note1),
    note2: lerp(NOTENSPIEGEL.mild.note2, NOTENSPIEGEL.strict.note2),
    note3: lerp(NOTENSPIEGEL.mild.note3, NOTENSPIEGEL.strict.note3),
    note4: lerp(NOTENSPIEGEL.mild.note4, NOTENSPIEGEL.strict.note4),
    note5: lerp(NOTENSPIEGEL.mild.note5, NOTENSPIEGEL.strict.note5),
  };
}

export function resolveGermanNoteFromSlider(percent: number, strictness: number): GermanNote {
  const table = thresholdsForSlider(strictness);
  if (percent >= table.note1) return 1;
  if (percent >= table.note2) return 2;
  if (percent >= table.note3) return 3;
  if (percent >= table.note4) return 4;
  if (percent >= table.note5) return 5;
  return 6;
}

export interface LlmNumericLeak {
  llmSuggestedScore?: number;
  llmNote?: number;
  bonusPoints?: number;
  computedScore?: number;
  suggestedPoints?: number;
  note?: number;
}

export interface GradeTaskInput extends LlmNumericLeak {
  maxPoints: number;
  rawAnswer: string | null | undefined;
  rubricPoints?: number;
  ocrConfidence?: number;
}

export interface GradeTaskResult {
  points: number;
  maxPoints: number;
  percent: number;
  showTopNoteBanner: boolean;
  status: 'unanswered' | 'scored' | 'pending_ocr';
  note: GermanNote | null;
}

export function gradeTask(
  input: GradeTaskInput,
  preset: NotenspiegelPreset = 'standard',
): GradeTaskResult {
  const maxPoints = Number.isFinite(input.maxPoints) ? Math.max(0, input.maxPoints) : 0;
  if (isEmptyStudentAnswer(input.rawAnswer)) {
    return {
      points: 0,
      maxPoints,
      percent: 0,
      showTopNoteBanner: false,
      status: 'unanswered',
      note: 6,
    };
  }
  if (input.ocrConfidence === 0) {
    return {
      points: 0,
      maxPoints,
      percent: 0,
      showTopNoteBanner: false,
      status: 'pending_ocr',
      note: null,
    };
  }
  const awarded = clampPoints(input.rubricPoints ?? 0, maxPoints);
  const percent = percentOf(awarded, maxPoints);
  const note = resolveGermanNote(percent, preset);
  const showTopNoteBanner = awarded > 0 && note === 1;
  return {
    points: awarded,
    maxPoints,
    percent,
    showTopNoteBanner,
    status: 'scored',
    note,
  };
}

export function computeTotal(parts: number[], maxPoints: number): number {
  const sum = parts.reduce((acc, value) => acc + (Number.isFinite(value) ? value : 0), 0);
  return clampPoints(sum, maxPoints);
}

export interface WhatIfToggle {
  id: string;
  delta: number;
  active: boolean;
}

export interface WhatIfResult {
  rawPoints: number;
  points: number;
  maxPoints: number;
  percent: number;
  note: GermanNote;
  gapToNote1: number;
}

export function simulateWhatIf(
  rawPoints: number,
  maxPoints: number,
  toggles: WhatIfToggle[],
  preset: NotenspiegelPreset = 'physics',
): WhatIfResult {
  const delta = toggles.reduce((acc, toggle) => acc + (toggle.active ? toggle.delta : 0), 0);
  const points = clampPoints(rawPoints + delta, maxPoints);
  const percent = percentOf(points, maxPoints);
  const note = resolveGermanNote(percent, preset);
  const note1Cutoff = NOTENSPIEGEL[preset].note1;
  const needed = (note1Cutoff / 100) * maxPoints;
  return {
    rawPoints,
    points,
    maxPoints,
    percent,
    note,
    gapToNote1: Math.max(0, needed - points),
  };
}

export interface FolgefehlerStep {
  id: string;
  awarded: number;
  maxPoints: number;
  isOriginalSlip: boolean;
  followThroughValid: boolean;
}

export interface FolgefehlerResult {
  steps: Array<FolgefehlerStep & { flaggedOriginalSlip: boolean; creditedFollowThrough: boolean }>;
  total: number;
  maxPoints: number;
}

export function applyFolgefehler(steps: FolgefehlerStep[]): FolgefehlerResult {
  const mapped = steps.map((step) => {
    const creditedFollowThrough = !step.isOriginalSlip && step.followThroughValid;
    const awarded = creditedFollowThrough ? step.maxPoints : clampPoints(step.awarded, step.maxPoints);
    return {
      ...step,
      awarded,
      flaggedOriginalSlip: step.isOriginalSlip,
      creditedFollowThrough,
    };
  });
  const maxPoints = mapped.reduce((acc, step) => acc + step.maxPoints, 0);
  const total = computeTotal(
    mapped.map((step) => step.awarded),
    maxPoints,
  );
  return { steps: mapped, total, maxPoints };
}

export interface QualitativeWorksheetResult {
  numericTotal: null;
  note: null;
  hideNotenspiegel: true;
  gradingMode: 'qualitative';
  criteria: string[];
  physicsPenalties: string[];
}

export function gradeQualitativeWorksheet(criteria: string[]): QualitativeWorksheetResult {
  return {
    numericTotal: null,
    note: null,
    hideNotenspiegel: true,
    gradingMode: 'qualitative',
    criteria,
    physicsPenalties: [],
  };
}

export function gradeWholeExam(
  answers: Array<{ rawAnswer: string | null | undefined; maxPoints: number; rubricPoints?: number }>,
  preset: NotenspiegelPreset,
): GradeTaskResult & { tasks: GradeTaskResult[] } {
  const tasks = answers.map((answer) => gradeTask(answer, preset));
  const maxPoints = tasks.reduce((acc, task) => acc + task.maxPoints, 0);
  const points = computeTotal(
    tasks.map((task) => task.points),
    maxPoints,
  );
  const percent = percentOf(points, maxPoints);
  const anyAnswered = tasks.some((task) => task.status === 'scored');
  const note = anyAnswered ? resolveGermanNote(percent, preset) : 6;
  return {
    tasks,
    points,
    maxPoints,
    percent,
    note,
    status: anyAnswered ? 'scored' : 'unanswered',
    showTopNoteBanner: anyAnswered && points > 0 && note === 1,
  };
}

export const PHYSICS_WHAT_IF = {
  rawPoints: 19.0,
  maxPoints: 20.0,
  conversionFix: { id: 'conv-028', delta: 0.5, label: 'Fix 0,28 N → 28 g (+0,5 P.)' },
  sillyFix: { id: 'silly-unit', delta: 0.5, label: 'Fix missing unit (+0,5 P.)' },
} as const;
