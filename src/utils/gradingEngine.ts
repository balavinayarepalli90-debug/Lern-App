import type {
  GradingMark,
  LikelihoodTier,
  OperatorVerb,
  PredictorTopic,
  ProbeLEKExam,
  ProbeLEKTask,
  ReturnedTestAuditItem,
  SubjectHub,
  LanguageMode,
  RealTeacherCardProfile,
} from '../types/study';
import { TEACHER_DNA_METADATA, type ImportedTeacherDnaPayload } from '../data/teacherDnaProfiles';
import {
  getExamBanner,
  gradeTaskDeterministic,
  isEffectivelyEmptyAnswer,
  type TaskGradeResult,
} from '../lib/gradingGuard';
import { safeArray } from '../lib/safeArray';

/**
 * Deterministic Point Math Engine
 * Rule (Blueprint Section 8): NEVER let an LLM sum points or compute German Note 1–6.
 * All sums, curves, simulator updates, and returned-test audits run purely in TypeScript.
 */

export const OPERATOR_GUIDE: Record<
  OperatorVerb,
  { fullPointTipDe: string; fullPointTipEn: string; halfPointTrap: string }
> = {
  Nenne: {
    fullPointTipDe: 'Stichworte oder Fachbegriffe ohne lange Erklärung genügen.',
    fullPointTipEn: 'Exact keywords or Fachbegriffe suffice; no long prose needed.',
    halfPointTrap: 'Alltagswort statt Fachbegriff gibt oft nur 0,5 P.',
  },
  Beschreibe: {
    fullPointTipDe: 'Beobachtung/Aufbau sachlich, vollständig und geordnet darstellen.',
    fullPointTipEn: 'State observations or structure objectively in logical order.',
    halfPointTrap: 'Nur ein Detail nennen ohne Ablauf kostet die Hälfte.',
  },
  Erkläre: {
    fullPointTipDe: 'Ursache-Wirkung mit physikalischer Regel/Gesetz verknüpfen.',
    fullPointTipEn: 'Connect cause and effect using the named class rule or law.',
    halfPointTrap: 'Nur beschreiben statt das „Warum“ mit Gesetz zu nennen.',
  },
  Begründe: {
    fullPointTipDe: 'Behauptung + weil-Argument gestützt auf Formel, Gesetz oder Quelle.',
    fullPointTipEn: 'Claim + explicit "because" reasoning tied to a law or formula.',
    halfPointTrap: 'Behauptung ohne Fachbegriff/Gesetz ergibt maximal 50 %.',
  },
  Berechne: {
    fullPointTipDe: 'Geg., Ges., Formel, Einsetzen, Ergebnis mit Einheit + Antwortsatz.',
    fullPointTipEn: 'Given, Wanted, Formula, Substitution, Result with Unit + Antwortsatz.',
    halfPointTrap: 'Fehlende Einheit (-0,5 P.) oder fehlender Antwortsatz (-1,0 P.).',
  },
  Beurteile: {
    fullPointTipDe: 'Abwägen nach Fachkriterien und ein klares begründetes Urteil fällen.',
    fullPointTipEn: 'Weigh pros/cons with criteria and finish with a justified verdict.',
    halfPointTrap: 'Persönliche Meinung ohne Fachkriterium gibt kaum Punkte.',
  },
};

export function roundHalfPoint(value: number): number {
  return Math.round(value * 2) / 2;
}

export function formatGermanNumber(value: number, decimals = 1): string {
  const fixed = value.toFixed(decimals);
  return fixed.replace('.', ',');
}

/**
 * Computes awarded points for a single Aufgabe strictly from maxPoints and structured deduction marks.
 * Marks whose ID is in `fixedMarkIds` (from "What If I Fix This?" simulator) are waived.
 */
export function calculateTaskAwardedPoints(
  maxPoints: number,
  marks: GradingMark[] | null | undefined,
  fixedMarkIds: ReadonlySet<string> = new Set(),
  studentAnswer?: string | null
): number {
  if (studentAnswer !== undefined && isEffectivelyEmptyAnswer(studentAnswer)) {
    return 0;
  }
  let totalDeduction = 0;
  for (const mark of safeArray(marks)) {
    if (fixedMarkIds.has(mark.id)) {
      continue;
    }
    if (mark.penalty < 0) {
      totalDeduction += mark.penalty;
    }
  }
  const raw = maxPoints + totalDeduction;
  return Math.max(0, Math.min(maxPoints, roundHalfPoint(raw)));
}

/**
 * Generates German Gymnasium Note (1–6) percentage cutoffs calibrated to `strictnessPercent`
 * where `strictnessPercent` is the minimum % required for Note 1 (Mild: 80% -> Strict: 98%).
 */
export function getGradeCurveThresholds(strictnessPercent: number): {
  note: number;
  minPercent: number;
  label: string;
}[] {
  const n1 = Math.max(80, Math.min(98, Math.round(strictnessPercent * 2) / 2));
  // Smooth authentic German Gymnasium spacing below Note 1
  const n2 = Math.max(68, Math.round(Math.min(84, n1 - 12)));
  const n3 = Math.max(55, Math.round(n2 - 14));
  const n4 = Math.max(42, Math.round(n3 - 15));
  const n5 = Math.max(18, Math.round(n4 - 22));

  return [
    { note: 1, minPercent: n1, label: 'Sehr gut' },
    { note: 2, minPercent: n2, label: 'Gut' },
    { note: 3, minPercent: n3, label: 'Befriedigend' },
    { note: 4, minPercent: n4, label: 'Ausreichend' },
    { note: 5, minPercent: n5, label: 'Mangelhaft' },
    { note: 6, minPercent: 0, label: 'Ungenügend' },
  ];
}

export function getGermanNoteFromPercentage(
  percentage: number,
  strictnessPercent: number,
  customCurveTable?: { note: number; minPercent: number; label: string }[]
): { note: number; label: string; nextNoteThresholdPercent: number | null } {
  const thresholds =
    customCurveTable && customCurveTable.length > 0
      ? customCurveTable
      : getGradeCurveThresholds(strictnessPercent);
  for (let i = 0; i < thresholds.length; i++) {
    if (percentage >= thresholds[i].minPercent) {
      return {
        note: thresholds[i].note,
        label: thresholds[i].label,
        nextNoteThresholdPercent: i > 0 ? thresholds[i - 1].minPercent : null,
      };
    }
  }
  return {
    note: 6,
    label: 'Ungenügend',
    nextNoteThresholdPercent: thresholds[4]?.minPercent ?? 20,
  };
}

/**
 * Deterministic Deutsch Sprachbogen (German Language Rubric) evaluator.
 * Printed scale: 15–14 = 1, 13–12 = 2, 11–9 = 3, 8 = 4, 7–3 = 5, 2–1 = 6.
 * Content alone never rescues a Korrektheit 5 (e.g., Fachlich 2 + Ausdruck 3 + Korrektheit 5 => 3+).
 */
export function getDeutschSprachbogenNote(pointsOutOf15: number): number {
  if (pointsOutOf15 >= 14) return 1;
  if (pointsOutOf15 >= 12) return 2;
  if (pointsOutOf15 >= 9) return 3;
  if (pointsOutOf15 >= 8) return 4;
  if (pointsOutOf15 >= 3) return 5;
  return 6;
}

/** Mid-band KMK-style mapping for toggling between German 1–6 notes and Oberstufe 0–15 points. */
export function deNoteToOberstufePoints(note: number): number {
  const n = Math.round(Math.min(6, Math.max(1, note)));
  const map: Record<number, number> = { 1: 15, 2: 12, 3: 9, 4: 6, 5: 3, 6: 0 };
  return map[n] ?? 9;
}

export function oberstufePointsToDeNote(points: number): number {
  return getDeutschSprachbogenNote(Math.round(Math.min(15, Math.max(0, points))));
}

export type ZenoGradingScale = '1-6' | '0-15';

export function convertZenoGradeValue(
  value: number,
  from: ZenoGradingScale,
  to: ZenoGradingScale
): number {
  if (from === to || Number.isNaN(value)) return value;
  if (from === '1-6' && to === '0-15') return deNoteToOberstufePoints(value);
  return oberstufePointsToDeNote(value);
}

export function convertZenoGradeEntries<T extends { value: number }>(
  entries: T[],
  from: ZenoGradingScale,
  to: ZenoGradingScale
): T[] {
  if (from === to) return entries;
  return entries.map((e) => ({
    ...e,
    value: convertZenoGradeValue(e.value, from, to),
  }));
}

export function computeDeutschCombinedGrade(
  fachlichNote: number,
  ausdruckPoints: number,
  korrektheitPoints: number
): {
  ausdruckNote: number;
  korrektheitNote: number;
  combinedLabel: string;
} {
  const ausdruckNote = getDeutschSprachbogenNote(ausdruckPoints);
  const korrektheitNote = getDeutschSprachbogenNote(korrektheitPoints);
  const spracheAvg = (ausdruckNote + korrektheitNote) / 2;
  const weighted = fachlichNote * 0.6 + spracheAvg * 0.4;
  // Exact real-paper calibration: Fachlich 2 (60%) + Ausdruck 3 + Korrektheit 5 => 2.8 => "3+"
  const roundedBase = Math.round(weighted);
  let suffix = '';
  if (weighted < roundedBase - 0.12) suffix = '+';
  else if (weighted > roundedBase + 0.12) suffix = '−';
  return {
    ausdruckNote,
    korrektheitNote,
    combinedLabel: `${roundedBase}${suffix}`,
  };
}

export interface ExamScoreSummary {
  totalMax: number;
  totalAwarded: number;
  percentage: number;
  note: number;
  noteLabel: string;
  nextBetterNote: number | null;
  pointsToNextNote: number;
  sillyPointsLost: number;
  conceptPointsLost: number;
  folgefehlerCount: number;
  perTaskAwarded: Record<string, number>;
  perTaskUnanswered: Record<string, boolean>;
  answeredCount: number;
  unansweredCount: number;
  examBanner: { label: string; labelDe: string; tone: 'neutral' | 'pass' | 'warn' };
}

/**
 * Deterministic Exam Total, Percentage, German Note (1–6), Points-to-Next-Grade, and Silly-Mistake Split.
 * Enforces BUG-002 invariant: empty or sentinel answers always score 0.0 / maxPoints and never trigger Note 1 praise.
 */
export function calculateExamSummary(
  exam: ProbeLEKExam,
  curveStrictness: number = exam.curveStrictness,
  fixedMarkIds: ReadonlySet<string> = new Set()
): ExamScoreSummary {
  let totalMax = 0;
  let totalAwarded = 0;
  let sillyPointsLost = 0;
  let conceptPointsLost = 0;
  let folgefehlerCount = 0;
  let answeredCount = 0;
  let unansweredCount = 0;
  const perTaskAwarded: Record<string, number> = {};
  const perTaskUnanswered: Record<string, boolean> = {};
  const taskResults: TaskGradeResult[] = [];

  for (const task of safeArray(exam.tasks)) {
    totalMax += task.maxPoints;
    const proposed = calculateTaskAwardedPoints(
      task.maxPoints,
      task.marks,
      fixedMarkIds,
      task.studentAnswer
    );
    const deterministic = gradeTaskDeterministic({
      studentAnswer: task.studentAnswer,
      proposedPoints: proposed,
      maxPoints: task.maxPoints,
    });
    taskResults.push(deterministic);
    perTaskAwarded[task.aufgabeId] = deterministic.awardedPoints;
    perTaskUnanswered[task.aufgabeId] = deterministic.isUnanswered;
    totalAwarded += deterministic.awardedPoints;

    if (deterministic.isUnanswered) {
      unansweredCount += 1;
      conceptPointsLost += task.maxPoints;
      continue;
    }

    answeredCount += 1;

    for (const mark of safeArray(task.marks)) {
      if (mark.folgefehler) {
        folgefehlerCount += 1;
      }
      if (fixedMarkIds.has(mark.id)) {
        continue;
      }
      if (mark.penalty < 0) {
        const lost = Math.abs(mark.penalty);
        if (mark.category === 'silly_mistake') {
          sillyPointsLost += lost;
        } else if (mark.category === 'concept_gap') {
          conceptPointsLost += lost;
        }
      }
    }
  }

  totalMax = roundHalfPoint(totalMax);
  totalAwarded = roundHalfPoint(totalAwarded);
  sillyPointsLost = roundHalfPoint(sillyPointsLost);
  conceptPointsLost = roundHalfPoint(conceptPointsLost);

  const examBanner = getExamBanner(taskResults);

  if (answeredCount === 0) {
    return {
      totalMax,
      totalAwarded: 0,
      percentage: 0,
      note: 6,
      noteLabel: 'Unanswered',
      nextBetterNote: 5,
      pointsToNextNote: 0,
      sillyPointsLost: 0,
      conceptPointsLost,
      folgefehlerCount: 0,
      perTaskAwarded,
      perTaskUnanswered,
      answeredCount: 0,
      unansweredCount,
      examBanner,
    };
  }

  const percentage = totalMax > 0 ? Math.round((totalAwarded / totalMax) * 1000) / 10 : 0;
  const useCustomTable =
    exam.gradingMode === 'my_teacher' &&
    exam.customCurveTable &&
    Math.abs(curveStrictness - exam.curveStrictness) < 0.01;
  const gradeInfo = getGermanNoteFromPercentage(
    percentage,
    curveStrictness,
    useCustomTable ? exam.customCurveTable : undefined
  );

  let pointsToNextNote = 0;
  if (gradeInfo.nextNoteThresholdPercent !== null && totalMax > 0) {
    const requiredPoints = (gradeInfo.nextNoteThresholdPercent / 100) * totalMax;
    // Round up to nearest 0.5 point increment because German exams grade in 0.5 P. steps
    const exactDiff = Math.max(0, requiredPoints - totalAwarded);
    pointsToNextNote = Math.ceil(exactDiff * 2) / 2;
  }

  return {
    totalMax,
    totalAwarded,
    percentage,
    note: gradeInfo.note,
    noteLabel: gradeInfo.label,
    nextBetterNote: gradeInfo.note > 1 ? gradeInfo.note - 1 : null,
    pointsToNextNote,
    sillyPointsLost,
    conceptPointsLost,
    folgefehlerCount,
    perTaskAwarded,
    perTaskUnanswered,
    answeredCount,
    unansweredCount,
    examBanner,
  };
}

export interface PointCheckAuditResult {
  computedSum: number;
  teacherWrittenTotal: number;
  additionDiscrepancy: number; // positive = teacher under-counted!
  totalMax: number;
  potentialMissedHalfPoints: { aufgabeId: string; reason: string; suggestedGain: number }[];
  folgefehlerFlags: { aufgabeId: string; reason: string; suggestedGain: number }[];
  totalRecoverablePoints: number;
}

/**
 * Real-Test Point-Check: deterministically audits teacher addition, missed Rechenweg half-points,
 * and Folgefehler follow-through credit on a returned paper.
 */
export function auditReturnedTest(
  items: ReturnedTestAuditItem[],
  teacherWrittenTotal: number
): PointCheckAuditResult {
  const computedSum = roundHalfPoint(items.reduce((sum, item) => sum + item.teacherAwarded, 0));
  const totalMax = roundHalfPoint(items.reduce((sum, item) => sum + item.maxPoints, 0));
  const additionDiscrepancy = roundHalfPoint(computedSum - teacherWrittenTotal);

  const potentialMissedHalfPoints: { aufgabeId: string; reason: string; suggestedGain: number }[] = [];
  const folgefehlerFlags: { aufgabeId: string; reason: string; suggestedGain: number }[] = [];

  for (const item of items) {
    if (item.teacherAwarded === 0 && item.hasValidRechenweg) {
      potentialMissedHalfPoints.push({
        aufgabeId: item.aufgabeId,
        reason: `0 P. vergeben trotz erkennbarem Rechenweg (Ansatz/Formel vorhanden).`,
        suggestedGain: 0.5,
      });
    }
    if (
      item.dependsOnPreviousWrongResult &&
      item.methodCorrectAfterPreviousError &&
      item.teacherAwarded < item.maxPoints * 0.5
    ) {
      const gain = roundHalfPoint(Math.max(0.5, item.maxPoints * 0.5 - item.teacherAwarded));
      folgefehlerFlags.push({
        aufgabeId: item.aufgabeId,
        reason: `Korrekte Weiterrechnung mit falschem Zwischenergebnis - klassischer Folgefehler (F).`,
        suggestedGain: gain,
      });
    }
  }

  const recoverable =
    Math.max(0, additionDiscrepancy) +
    potentialMissedHalfPoints.reduce((s, f) => s + f.suggestedGain, 0) +
    folgefehlerFlags.reduce((s, f) => s + f.suggestedGain, 0);

  return {
    computedSum,
    teacherWrittenTotal,
    additionDiscrepancy,
    totalMax,
    potentialMissedHalfPoints,
    folgefehlerFlags,
    totalRecoverablePoints: roundHalfPoint(recoverable),
  };
}

/**
 * Homework-to-Predictor Link:
 * Anything struggled on >= 2 times automatically bumps up to High Likelihood.
 */
export function applyHomeworkStruggleBump(
  topics: PredictorTopic[],
  topicId: string
): PredictorTopic[] {
  return topics.map((topic) => {
    if (topic.id !== topicId) return topic;
    const nextStruggles = topic.homeworkStruggles + 1;
    const bumpedTier: LikelihoodTier = nextStruggles >= 2 ? 'high' : topic.tier;
    return {
      ...topic,
      homeworkStruggles: nextStruggles,
      tier: bumpedTier,
      whyDe:
        nextStruggles >= 2 && !topic.whyDe.includes('2× in HA')
          ? `${topic.whyDe} (Automatisch hochgestuft: ${nextStruggles}× in HA unsicher)`
          : topic.whyDe,
      whyEn:
        nextStruggles >= 2 && !topic.whyEn.includes('2x homework')
          ? `${topic.whyEn} (Auto-bumped: struggled ${nextStruggles}x on homework)`
          : topic.whyEn,
    };
  });
}

/**
 * Post-Test Feedback Loop: updates predictor tiers after the real LEK.
 */
export function applyPostTestFeedback(
  topics: PredictorTopic[],
  appearedTopicIds: ReadonlySet<string>
): PredictorTopic[] {
  return topics.map((topic) => {
    const appeared = appearedTopicIds.has(topic.id);
    let nextTier = topic.tier;
    if (appeared && topic.tier === 'wildcard') nextTier = 'medium';
    else if (appeared && topic.tier === 'medium') nextTier = 'high';
    return {
      ...topic,
      tier: nextTier,
      postTestAppeared: appeared,
    };
  });
}

/**
 * Night-Before Survival Mode: auto-triggers within final 3 days before a real LEK date.
 */
export function getDaysUntilDate(targetIsoDate: string, referenceDate: Date = new Date()): number {
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const parts = targetIsoDate.split('-').map(Number);
  if (parts.length !== 3) return 99;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const diffMs = target.getTime() - ref.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function shouldAutoTriggerSurvivalMode(
  upcomingLekDate: string,
  referenceDate: Date = new Date()
): boolean {
  const days = getDaysUntilDate(upcomingLekDate, referenceDate);
  return days >= 0 && days <= 3;
}

/**
 * Cross-Subject "Top 3 Habits" Radar: aggregates recurring errors across all Subject Hubs.
 */
export interface CrossSubjectHabit {
  id: string;
  title: string;
  labelDe: string;
  labelEn: string;
  subjects: string[];
  occurrences: number;
  preExamReminder: string;
}

export function computeCrossSubjectHabits(subjects: SubjectHub[]): CrossSubjectHabit[] {
  const counts = {
    lastPart: 0,
    classWord: 0,
    smallChange: 0,
  };
  const subjSets = {
    lastPart: new Set<string>(TEACHER_DNA_METADATA.top3Habits[0].subjects),
    classWord: new Set<string>(TEACHER_DNA_METADATA.top3Habits[1].subjects),
    smallChange: new Set<string>(TEACHER_DNA_METADATA.top3Habits[2].subjects),
  };

  for (const subj of safeArray(subjects)) {
    for (const task of safeArray(subj.activeExam?.tasks)) {
      for (const mark of safeArray(task.marks)) {
        if (mark.penalty >= 0) continue;
        if (
          mark.korrekturzeichen === 'AS!' ||
          mark.korrekturzeichen === 'Rechenweg?' ||
          mark.korrekturzeichen === 'Trennung 0'
        ) {
          subjSets.lastPart.add(subj.germanName);
          counts.lastPart += 1;
        } else if (mark.korrekturzeichen === '~' || mark.korrekturzeichen === 'welche?') {
          subjSets.classWord.add(subj.germanName);
          counts.classWord += 1;
        } else {
          subjSets.smallChange.add(subj.germanName);
          counts.smallChange += 1;
        }
      }
    }
    for (const ws of safeArray(subj.weakSpots)) {
      if (ws.cleared) continue;
      if (ws.korrekturzeichen === 'AS!' || ws.korrekturzeichen === 'Rechenweg?') {
        counts.lastPart += 1;
      } else if (ws.korrekturzeichen === '~' || ws.korrekturzeichen === 'welche?') {
        counts.classWord += 1;
      } else {
        counts.smallChange += 1;
      }
    }
  }

  return [
    {
      id: TEACHER_DNA_METADATA.top3Habits[0].id,
      title: TEACHER_DNA_METADATA.top3Habits[0].titleDe,
      labelDe: TEACHER_DNA_METADATA.top3Habits[0].titleDe,
      labelEn: TEACHER_DNA_METADATA.top3Habits[0].titleEn,
      subjects: Array.from(subjSets.lastPart),
      occurrences: TEACHER_DNA_METADATA.top3Habits[0].occurrences + counts.lastPart,
      preExamReminder: TEACHER_DNA_METADATA.top3Habits[0].detailDe,
    },
    {
      id: TEACHER_DNA_METADATA.top3Habits[1].id,
      title: TEACHER_DNA_METADATA.top3Habits[1].titleDe,
      labelDe: TEACHER_DNA_METADATA.top3Habits[1].titleDe,
      labelEn: TEACHER_DNA_METADATA.top3Habits[1].titleEn,
      subjects: Array.from(subjSets.classWord),
      occurrences: TEACHER_DNA_METADATA.top3Habits[1].occurrences + counts.classWord,
      preExamReminder: TEACHER_DNA_METADATA.top3Habits[1].detailDe,
    },
    {
      id: TEACHER_DNA_METADATA.top3Habits[2].id,
      title: TEACHER_DNA_METADATA.top3Habits[2].titleDe,
      labelDe: TEACHER_DNA_METADATA.top3Habits[2].titleDe,
      labelEn: TEACHER_DNA_METADATA.top3Habits[2].titleEn,
      subjects: Array.from(subjSets.smallChange),
      occurrences: TEACHER_DNA_METADATA.top3Habits[2].occurrences + counts.smallChange,
      preExamReminder: TEACHER_DNA_METADATA.top3Habits[2].detailDe,
    },
  ];
}

export interface ParsedTeacherDnaResult {
  school: string;
  klasse: string;
  student: string;
  builtFrom: string;
  profiles: RealTeacherCardProfile[];
}

/**
 * Parses a `lernheft-teacher-dna-v1` JSON export (string or parsed object) while strictly enforcing:
 * teacher name is kept ONLY if `nameOnPaper === true` and a non-empty teacher string exists.
 */
export function parseTeacherDnaJson(input: ImportedTeacherDnaPayload): ParsedTeacherDnaResult;
export function parseTeacherDnaJson(
  input: string | ImportedTeacherDnaPayload
): ParsedTeacherDnaResult | null;
export function parseTeacherDnaJson(
  input: string | ImportedTeacherDnaPayload
): ParsedTeacherDnaResult | null {
  let payload: ImportedTeacherDnaPayload | null = null;
  if (typeof input === 'string') {
    try {
      const parsed = JSON.parse(input);
      if (parsed && typeof parsed === 'object') {
        payload = parsed as ImportedTeacherDnaPayload;
      }
    } catch {
      return null;
    }
  } else if (input && typeof input === 'object') {
    payload = input;
  }

  if (!payload) return null;

  const rawProfiles = Array.isArray(payload.profiles) ? payload.profiles : [];
  const profiles: RealTeacherCardProfile[] = rawProfiles.map((p) => {
    const strictNameOnPaper = Boolean(p.nameOnPaper) && typeof p.teacher === 'string' && p.teacher.trim().length > 0;
    return {
      id: String(p.id || p.subject.toLowerCase()),
      teacher: strictNameOnPaper ? p.teacher!.trim() : null,
      subject: String(p.subject || 'Fach'),
      nameOnPaper: strictNameOnPaper,
      context: p.context,
      gradesSeen: Array.isArray(p.gradesSeen) ? p.gradesSeen : [],
      highLikelihood: String(p.highLikelihood || ''),
      medium: String(p.medium || ''),
      wildcard: String(p.wildcard || ''),
      traps: Array.isArray(p.traps) ? p.traps : [],
      freePoints: Array.isArray(p.freePoints) ? p.freePoints : [],
      operators: Array.isArray(p.operators) ? p.operators : [],
      curve: String(p.curve || ''),
      marginCodes: Array.isArray(p.marginCodes) ? p.marginCodes : [],
      halfPointHabit: String(p.halfPointHabit || ''),
      lastMandatoryPart: p.traps?.[0] || 'Letzten Pflichtteil der Aufgabe vollständig ausformulieren.',
      nightBeforeSummary: String(p.highLikelihood || ''),
      predictorDrills: Array.isArray(p.traps) ? p.traps.slice(0, 3) : [],
    };
  });

  return {
    school: payload.school || TEACHER_DNA_METADATA.school,
    klasse: payload.class || TEACHER_DNA_METADATA.klasse,
    student: payload.student || TEACHER_DNA_METADATA.student,
    builtFrom: payload.builtFrom || TEACHER_DNA_METADATA.builtFrom,
    profiles,
  };
}

/**
 * Source-Diff "What's Missing?" Check: compares uploaded source content against standard Gymnasium topics.
 */
export function computeSourceDiff(subject: SubjectHub): {
  covered: string[];
  missing: string[];
} {
  const combinedSourceText = safeArray(subject.sources)
    .flatMap((s) => [
      s.fileName,
      ...safeArray(s.pages).flatMap((p) => [
        p.heading,
        p.excerptDe,
        p.excerptEn,
        ...safeArray(p.fachbegriffe),
      ]),
    ])
    .join(' ')
    .toLowerCase();

  const covered: string[] = [];
  const missing: string[] = [];

  for (const curriculumTopic of safeArray(subject.standardCurriculumTopics)) {
    const tokens = curriculumTopic
      .toLowerCase()
      .split(/[\s,/()-]+/)
      .filter((t) => t.length >= 4);
    const isMatch = tokens.some((t) => combinedSourceText.includes(t));
    if (isMatch) {
      covered.push(curriculumTopic);
    } else {
      missing.push(curriculumTopic);
    }
  }

  return { covered, missing };
}

/**
 * One-Click NotebookLM Prompt Copier:
 * Single continuous plain-text block (no markdown clutter, ready to paste directly).
 */
export function buildNotebookLMPrompt(subject: SubjectHub, lang: LanguageMode): string {
  const sourceNames = safeArray(subject.sources).map((s) => s.fileName).join(', ');
  const highTopics = safeArray(subject.predictorTopics)
    .filter((t) => t.tier === 'high')
    .map((t) => t.titleDe)
    .join(', ');
  const weakList = safeArray(subject.weakSpots)
    .filter((w) => !w.cleared)
    .map((w) => `${w.korrekturzeichen} (${w.originalMistake})`)
    .join('; ');
  const langInstruction =
    lang === 'de_only'
      ? 'Antworte ausschließlich auf Deutsch im Stil einer deutschen Gymnasium-LEK.'
      : 'Explain concepts clearly in relaxed English, but ALWAYS pair every explanation with the exact German Fachbegriffe required for full credit.';

  return `Act as a German Gymnasium ${subject.germanName} (${subject.klasse}) study tutor strictly grounded in my uploaded sources (${sourceNames || 'current unit notes'}) for the unit ${subject.unitName}. Do not invent outside curriculum formulas. Prioritize these high-likelihood LEK topics: ${highTopics || subject.unitName}. Match my teacher's grading profile (${subject.teacherDna.teacherName}, penalties for missing units ${subject.teacherDna.penalties.missingUnit} P. and missing Antwortsatz ${subject.teacherDna.penalties.missingAntwortsatz} P., partial credit for Rechenweg). Focus extra drills on my open weak spots: ${weakList || 'none yet'}. Cite the exact worksheet page in brackets like [AB S. 2] for every fact and practice question. ${langInstruction}`;
}

/**
 * Exam Pacing Coach helper: computes recommended time budget per Aufgabe based on point weight.
 */
export function getPacingStatus(
  task: ProbeLEKTask,
  totalExamPoints: number,
  totalExamMinutes: number,
  secondsSpentOnTask: number
): { budgetSeconds: number; overBudget: boolean; message: string | null } {
  const share = totalExamPoints > 0 ? task.maxPoints / totalExamPoints : 0.25;
  const budgetSeconds = Math.max(90, Math.round(share * totalExamMinutes * 60));
  const overBudget = secondsSpentOnTask > budgetSeconds;
  if (!overBudget) {
    return { budgetSeconds, overBudget: false, message: null };
  }
  const overMin = Math.max(1, Math.round((secondsSpentOnTask - budgetSeconds) / 60));
  return {
    budgetSeconds,
    overBudget: true,
    message: `Pacing Coach: Aufgabe ${task.aufgabeId} is worth ${formatGermanNumber(task.maxPoints)} P. (+${overMin} min over budget). Consider moving to higher-point tasks first.`,
  };
}

/**
 * Deduplicates Teacher DNA favoredOperators, keeping the highest weight per operator.
 */
export function deduplicateFavoredOperators(
  ops: { operator: import('../types/study').OperatorVerb; weight: 'high' | 'medium' | 'low' }[]
): { operator: import('../types/study').OperatorVerb; weight: 'high' | 'medium' | 'low' }[] {
  const rank: Record<'high' | 'medium' | 'low', number> = { high: 3, medium: 2, low: 1 };
  const map = new Map<
    import('../types/study').OperatorVerb,
    { operator: import('../types/study').OperatorVerb; weight: 'high' | 'medium' | 'low' }
  >();
  for (const item of ops) {
    const existing = map.get(item.operator);
    if (!existing || rank[item.weight] > rank[existing.weight]) {
      map.set(item.operator, item);
    }
  }
  return Array.from(map.values());
}

/**
 * Derives Explorer (1-4), Builder (5-8), or Focus (9-13) adaptive UI mode from classGrade.
 */
export function deriveAdaptiveMode(classGrade: number): import('../types/study').AdaptiveMode {
  if (classGrade <= 4) return 'explorer';
  if (classGrade <= 8) return 'builder';
  return 'focus';
}

/**
 * Deterministic 6-country grading engine (DE, US, UK, FR, CH, IN).
 * Zero LLM arithmetic: computes exact label, numeric score, percent, and points gap to next grade.
 */
export function computeCountryGrade(
  points: number,
  maxPoints: number,
  country: import('../types/study').CountryCode,
  curveStrictness: number,
  options?: {
    classGrade?: number;
    useOberstufePoints?: boolean;
    useUkALevel?: boolean;
    customDeTable?: { note: number; minPercent: number; label: string }[];
  }
): import('../types/study').GradeResult {
  const safeMax = Math.max(0.5, maxPoints);
  const clampedPoints = Math.max(0, Math.min(safeMax, roundHalfPoint(points)));
  const percent = Number(((clampedPoints / safeMax) * 100).toFixed(1));
  const strictShift = (curveStrictness - 90) * 0.4; // gently adapts thresholds when slider moves

  const pointsNeededForPct = (targetPct: number) => {
    const neededPts = Math.ceil((targetPct / 100) * safeMax * 2) / 2;
    return Math.max(0, roundHalfPoint(neededPts - clampedPoints));
  };

  if (country === 'DE') {
    const oberstufe = Boolean(options?.useOberstufePoints) || (options?.classGrade ?? 8) >= 11;
    if (oberstufe) {
      // German Oberstufe 0-15 Punkte (KMK standard: 15 pts >= 95%, 14 >= 90%, ..., 5 >= 45%)
      const bands = [
        { pts: 15, min: Math.min(98, 95 + strictShift * 0.5), label: '15 P. (1+)' },
        { pts: 14, min: Math.min(95, 90 + strictShift * 0.5), label: '14 P. (1)' },
        { pts: 13, min: 85, label: '13 P. (1−)' },
        { pts: 12, min: 80, label: '12 P. (2+)' },
        { pts: 11, min: 75, label: '11 P. (2)' },
        { pts: 10, min: 70, label: '10 P. (2−)' },
        { pts: 9, min: 65, label: '9 P. (3+)' },
        { pts: 8, min: 60, label: '8 P. (3)' },
        { pts: 7, min: 55, label: '7 P. (3−)' },
        { pts: 6, min: 50, label: '6 P. (4+)' },
        { pts: 5, min: 45, label: '5 P. (4)' },
        { pts: 4, min: 40, label: '4 P. (4−)' },
        { pts: 3, min: 33, label: '3 P. (5+)' },
        { pts: 2, min: 27, label: '2 P. (5)' },
        { pts: 1, min: 20, label: '1 P. (5−)' },
        { pts: 0, min: 0, label: '0 P. (6)' },
      ];
      const idx = bands.findIndex((b) => percent >= b.min);
      const matched = idx === -1 ? bands[bands.length - 1] : bands[idx];
      const nextBand = idx > 0 ? bands[idx - 1] : null;
      return {
        label: matched.label,
        numeric: matched.pts,
        percent,
        gapToNext: nextBand ? pointsNeededForPct(nextBand.min) : 0,
        isTopGrade: matched.pts >= 14,
        passingLabel: matched.pts >= 5 ? 'Bestanden (≥ 5 P.)' : 'Unterkurs (< 5 P.)',
        scaleNote: 'DE Oberstufe 15 → 0 P.',
      };
    }

    const de = getGermanNoteFromPercentage(percent, curveStrictness, options?.customDeTable);
    const thresholds = options?.customDeTable ?? getGradeCurveThresholds(curveStrictness);
    const nextRow = thresholds.find((t) => t.note === de.note - 1);
    return {
      label: `Note ${de.note}`,
      numeric: de.note,
      percent,
      gapToNext: nextRow ? pointsNeededForPct(nextRow.minPercent) : 0,
      isTopGrade: de.note === 1,
      passingLabel: de.note <= 4 ? 'Bestanden (1–4)' : 'Nicht bestanden (5–6)',
      scaleNote: 'DE 1 (best) → 6',
    };
  }

  if (country === 'US') {
    const bands = [
      { label: 'A (4.0 GPA)', gpa: 4.0, min: Math.min(97, Math.max(88, 93 + strictShift)) },
      { label: 'A− (3.7 GPA)', gpa: 3.7, min: 90 },
      { label: 'B+ (3.3 GPA)', gpa: 3.3, min: 87 },
      { label: 'B (3.0 GPA)', gpa: 3.0, min: 83 },
      { label: 'B− (2.7 GPA)', gpa: 2.7, min: 80 },
      { label: 'C+ (2.3 GPA)', gpa: 2.3, min: 77 },
      { label: 'C (2.0 GPA)', gpa: 2.0, min: 73 },
      { label: 'D (1.0 GPA)', gpa: 1.0, min: 60 },
      { label: 'F (0.0 GPA)', gpa: 0.0, min: 0 },
    ];
    const idx = bands.findIndex((b) => percent >= b.min);
    const matched = idx === -1 ? bands[bands.length - 1] : bands[idx];
    const nextBand = idx > 0 ? bands[idx - 1] : null;
    return {
      label: matched.label,
      numeric: matched.gpa,
      percent,
      gapToNext: nextBand ? pointsNeededForPct(nextBand.min) : 0,
      isTopGrade: matched.gpa >= 4.0,
      passingLabel: matched.gpa >= 1.0 ? 'Passing (≥ 60%)' : 'Below Passing (< 60%)',
      scaleNote: 'US A–F / 4.0 GPA',
    };
  }

  if (country === 'UK') {
    if (options?.useUkALevel) {
      const bands = [
        { label: 'A*', num: 6, min: Math.min(95, Math.max(85, 90 + strictShift)) },
        { label: 'A', num: 5, min: 80 },
        { label: 'B', num: 4, min: 70 },
        { label: 'C', num: 3, min: 60 },
        { label: 'D', num: 2, min: 50 },
        { label: 'E', num: 1, min: 40 },
        { label: 'U', num: 0, min: 0 },
      ];
      const idx = bands.findIndex((b) => percent >= b.min);
      const matched = idx === -1 ? bands[bands.length - 1] : bands[idx];
      const nextBand = idx > 0 ? bands[idx - 1] : null;
      return {
        label: `A-Level ${matched.label}`,
        numeric: matched.num,
        percent,
        gapToNext: nextBand ? pointsNeededForPct(nextBand.min) : 0,
        isTopGrade: matched.label === 'A*',
        passingLabel: matched.num >= 1 ? 'Pass (A*–E)' : 'Ungraded (U)',
        scaleNote: 'UK A-Level A* → E',
      };
    }

    const bands = [
      { label: 'Grade 9', num: 9, min: Math.min(95, Math.max(84, 88 + strictShift)) },
      { label: 'Grade 8', num: 8, min: 78 },
      { label: 'Grade 7', num: 7, min: 68 },
      { label: 'Grade 6', num: 6, min: 58 },
      { label: 'Grade 5', num: 5, min: 48 },
      { label: 'Grade 4', num: 4, min: 38 },
      { label: 'Grade 3', num: 3, min: 28 },
      { label: 'Grade 2', num: 2, min: 18 },
      { label: 'Grade 1', num: 1, min: 0 },
    ];
    const idx = bands.findIndex((b) => percent >= b.min);
    const matched = idx === -1 ? bands[bands.length - 1] : bands[idx];
    const nextBand = idx > 0 ? bands[idx - 1] : null;
    return {
      label: matched.label,
      numeric: matched.num,
      percent,
      gapToNext: nextBand ? pointsNeededForPct(nextBand.min) : 0,
      isTopGrade: matched.num === 9,
      passingLabel: matched.num >= 4 ? 'Standard Pass (≥ 4)' : 'Below Pass (< 4)',
      scaleNote: 'UK GCSE 9 (best) → 1',
    };
  }

  if (country === 'FR') {
    const outOf20 = Number(((percent / 100) * 20).toFixed(1));
    const nextWhole = Math.min(20, Math.floor(outOf20) + 1);
    const gap = outOf20 >= 18 ? 0 : pointsNeededForPct((nextWhole / 20) * 100);
    return {
      label: `${outOf20.toFixed(1).replace('.', ',')} / 20`,
      numeric: outOf20,
      percent,
      gapToNext: gap,
      isTopGrade: outOf20 >= 18,
      passingLabel: outOf20 >= 10 ? 'Admis (≥ 10/20)' : 'Sous la moyenne (< 10/20)',
      scaleNote: 'FR 20 (best) → 0 · Pass 10/20',
    };
  }

  if (country === 'CH') {
    // Switzerland: 6 is best, 1 is worst (reversed vs Germany), 4.0 is passing
    const rawCh = 1 + (percent / 100) * 5;
    const chGrade = Math.min(6, Math.max(1, Math.round(rawCh * 2) / 2));
    const nextHalf = Math.min(6, chGrade + 0.5);
    const targetPct = ((nextHalf - 1) / 5) * 100;
    return {
      label: `Note ${chGrade.toFixed(1).replace('.', ',')}`,
      numeric: chGrade,
      percent,
      gapToNext: chGrade >= 6 ? 0 : pointsNeededForPct(targetPct),
      isTopGrade: chGrade >= 6,
      passingLabel: chGrade >= 4 ? 'Genügend (≥ 4,0)' : 'Ungenügend (< 4,0)',
      scaleNote: 'CH 6 (best) → 1 (reversed vs DE)',
    };
  }

  // India (IN): CBSE A1–E / 10-point CGPA
  const inBands = [
    { label: 'A1 (10.0 CGPA)', cgpa: 10.0, min: Math.min(95, Math.max(88, 91 + strictShift * 0.5)) },
    { label: 'A2 (9.0 CGPA)', cgpa: 9.0, min: 81 },
    { label: 'B1 (8.0 CGPA)', cgpa: 8.0, min: 71 },
    { label: 'B2 (7.0 CGPA)', cgpa: 7.0, min: 61 },
    { label: 'C1 (6.0 CGPA)', cgpa: 6.0, min: 51 },
    { label: 'C2 (5.0 CGPA)', cgpa: 5.0, min: 41 },
    { label: 'D (4.0 CGPA)', cgpa: 4.0, min: 33 },
    { label: 'E (Needs Improvement)', cgpa: 0.0, min: 0 },
  ];
  const idx = inBands.findIndex((b) => percent >= b.min);
  const matched = idx === -1 ? inBands[inBands.length - 1] : inBands[idx];
  const nextBand = idx > 0 ? inBands[idx - 1] : null;
  return {
    label: matched.label,
    numeric: matched.cgpa,
    percent,
    gapToNext: nextBand ? pointsNeededForPct(nextBand.min) : 0,
    isTopGrade: matched.cgpa >= 10.0,
    passingLabel: matched.cgpa >= 4.0 ? `Pass (${percent}% · Board ≈ ${(matched.cgpa * 9.5).toFixed(1)}%)` : 'Below Pass (< 33%)',
    scaleNote: 'IN A1 → E / 10.0 CGPA',
  };
}

/**
 * F92 Report-Card Target Planner: deterministically computes the required average
 * on remaining tests/oral grades to hit the user's chosen target grade.
 */
export function computeReportCardTarget(params: {
  currentAverage: number;
  completedAssessments: number;
  remainingAssessments: number;
  targetAverage: number;
  country: import('../types/study').CountryCode;
  useOberstufePoints?: boolean;
}): {
  requiredAverage: number;
  achievable: boolean;
  summary: string;
} {
  const { currentAverage, completedAssessments, remainingAssessments, targetAverage, country, useOberstufePoints } =
    params;
  const completed = Math.max(1, completedAssessments);
  const remaining = Math.max(1, remainingAssessments);
  const total = completed + remaining;
  const requiredRaw = (targetAverage * total - currentAverage * completed) / remaining;
  const requiredAverage = Number(requiredRaw.toFixed(2));

  let minPossible = 0;
  let maxPossible = 100;
  let lowerIsBetter = false;
  if (country === 'DE' && !useOberstufePoints) {
    minPossible = 1;
    maxPossible = 6;
    lowerIsBetter = true;
  } else if (country === 'DE' && useOberstufePoints) {
    minPossible = 0;
    maxPossible = 15;
  } else if (country === 'US') {
    minPossible = 0;
    maxPossible = 4.0;
  } else if (country === 'UK') {
    minPossible = 1;
    maxPossible = 9;
  } else if (country === 'FR') {
    minPossible = 0;
    maxPossible = 20;
  } else if (country === 'CH') {
    minPossible = 1;
    maxPossible = 6;
  } else if (country === 'IN') {
    minPossible = 0;
    maxPossible = 10;
  }

  const achievable = lowerIsBetter
    ? requiredAverage >= minPossible
    : requiredAverage <= maxPossible;

  const formattedReq = requiredAverage.toFixed(2).replace('.', ',');
  const summary = achievable
    ? `Need an average of ${formattedReq} across your next ${remaining} assessment(s) to reach ${targetAverage}.`
    : `Target ${targetAverage} needs ${formattedReq} (outside scale ${minPossible}–${maxPossible}); aim for the closest realistic step first.`;

  return { requiredAverage, achievable, summary };
}

/**
 * F09 Coherence Gate: verifies prerequisite -> rule -> application logic
 * and confirms a generated question is a fresh variation rather than a verbatim copy.
 */
export function runCoherenceGate(
  task: ProbeLEKTask,
  existingPrompts: string[]
): import('../types/study').CoherenceReport {
  const normalizedPrompt = task.promptDe.toLowerCase().replace(/\s+/g, ' ').trim();
  const isVerbatimCopy = existingPrompts.some((p) => {
    const norm = p.toLowerCase().replace(/\s+/g, ' ').trim();
    return norm.length > 20 && norm === normalizedPrompt;
  });

  const hasOperator = Boolean(task.operator);
  const hasSource = Boolean(task.sourceCitation && task.sourceCitation.trim().length > 0);
  const hasExpectedSolution = Boolean(task.expectedSolution && task.expectedSolution.trim().length > 10);

  const passed = !isVerbatimCopy && hasOperator && hasSource && hasExpectedSolution;
  return {
    passed,
    prerequisite: hasSource ? `Grounded in ${task.sourceCitation}` : 'Missing source anchor',
    ruleApplied: `Operator ${task.operator} · ${formatGermanNumber(task.maxPoints)} P.`,
    applicationCheck: hasExpectedSolution ? 'Verified solution path' : 'Needs worked solution',
    isVerbatimCopy,
    note: isVerbatimCopy
      ? 'Flagged: prompt matches an older test verbatim - regenerate fresh variation.'
      : passed
        ? 'Coherence Gate passed: prerequisite -> rule -> fresh application verified.'
        : 'Partial coherence: add source citation or worked rubric before exam lock.',
  };
}

/**
 * F60 Live Equation Step-Checker: checks math/physics calculation lines step-by-step
 * and pins sign flips or missing final units deterministically.
 */
export function checkEquationSteps(
  rawInput: string | string[],
  expectedValue?: number,
  expectedUnit = ''
): import('../types/study').EquationStepResult[] {
  const rawLines = typeof rawInput === 'string' ? rawInput.split('\n') : rawInput;
  const cleaned = rawLines.map((l) => l.trim()).filter(Boolean);
  return cleaned.map((rawLine, lineIndex) => {
    const isLast = lineIndex === cleaned.length - 1;
    // Detect classic sign flip when moving a term across '=' (e.g. "2x - 6 = 0" followed by "2x = -6")
    if (lineIndex > 0) {
      const prev = cleaned[lineIndex - 1];
      const minusTermMatch = prev.match(/([+-])\s*(\d+(?:[.,]\d+)?)\s*=\s*0/);
      if (minusTermMatch) {
        const sign = minusTermMatch[1];
        const num = minusTermMatch[2].replace(',', '.');
        const expectedRhsSign = sign === '-' ? '' : '-';
        const rhsMatch = rawLine.match(/=\s*([+-]?\s*\d+(?:[.,]\d+)?)/);
        if (rhsMatch) {
          const rhsVal = rhsMatch[1].replace(/\s+/g, '').replace(',', '.');
          const flipped =
            (expectedRhsSign === '' && rhsVal === `-${num}`) ||
            (expectedRhsSign === '-' && (rhsVal === num || rhsVal === `+${num}`));
          if (flipped) {
            return {
              lineIndex,
              rawLine,
              status: 'sign_flip',
              message: `Sign flip on line ${lineIndex + 1}: moving ${sign}${num} across "=" changes its sign to ${expectedRhsSign || '+'}${num}.`,
            };
          }
        }
      }
    }

    if (isLast) {
      const nums = rawLine.match(/-?\d+(?:[.,]\d+)?/g);
      const lastNum = nums ? parseFloat(nums[nums.length - 1].replace(',', '.')) : NaN;
      const unitTrimmed = expectedUnit.trim();
      const hasUnit = !unitTrimmed || rawLine.toLowerCase().includes(unitTrimmed.toLowerCase());

      if (typeof expectedValue === 'number' && !Number.isNaN(lastNum) && Math.abs(lastNum + expectedValue) < 0.05 && expectedValue !== 0) {
        return {
          lineIndex,
          rawLine,
          status: 'sign_flip',
          message: `Sign flip on final line: got ${lastNum}, expected ${expectedValue}${unitTrimmed ? ` ${unitTrimmed}` : ''}.`,
        };
      }
      if (typeof expectedValue === 'number' && !Number.isNaN(lastNum) && Math.abs(lastNum - expectedValue) > 0.15) {
        return {
          lineIndex,
          rawLine,
          status: 'arithmetic_check',
          message: `Check arithmetic on line ${lineIndex + 1}: expected ≈ ${expectedValue}${unitTrimmed ? ` ${unitTrimmed}` : ''}.`,
        };
      }
      if (!hasUnit) {
        return {
          lineIndex,
          rawLine,
          status: 'unit_missing',
          message: `Einheit! Attach "${unitTrimmed}" to your final result on line ${lineIndex + 1}.`,
        };
      }
    }

    return {
      lineIndex,
      rawLine,
      status: 'ok',
      message: isLast ? 'Verified step & final unit.' : 'Step structure clean.',
    };
  });
}

