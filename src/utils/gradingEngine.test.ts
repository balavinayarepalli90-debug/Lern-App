import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTaskAwardedPoints,
  calculateExamSummary,
  getGermanNoteFromPercentage,
  auditReturnedTest,
  applyHomeworkStruggleBump,
  applyPostTestFeedback,
  shouldAutoTriggerSurvivalMode,
  getPacingStatus,
  buildNotebookLMPrompt,
  getDeutschSprachbogenNote,
  computeDeutschCombinedGrade,
  parseTeacherDnaJson,
  computeCrossSubjectHabits,
} from './gradingEngine';
import {
  PHYSICS_CURVE_TABLE,
  MATH_CURVE_TABLE,
} from '../data/teacherDnaProfiles';
import {
  isEffectivelyEmptyAnswer,
  gradeTaskDeterministic,
  getExamBanner,
} from '../lib/gradingGuard';
import { safeArray } from '../lib/safeArray';
import { formatOpenBossCards, formatProfileCountLabel } from '../lib/formatters';
import { getSubjectSchema } from '../data/subjectSchemas';
import { createInitialAppState } from '../data/seedData';
import type { ProbeLEKExam, PredictorTopic, SubjectHub } from '../types/study';

const sampleExam: ProbeLEKExam = {
  id: 'exam-1',
  title: 'Probe-LEK Nr. 2 · Physik 8. Klasse',
  date: '2026-12-15',
  klasse: 'Grade 8',
  studentName: '<student>',
  durationMinutes: 25,
  gradingMode: 'my_teacher',
  curveStrictness: 88, // 88% = Note 1 (17.6 / 20 -> 18.0 P. = Note 1)
  status: 'graded',
  tasks: [
    {
      aufgabeId: '1',
      operator: 'Berechne',
      promptDe: 'Berechne die Kraft F (D = 20 N/cm, s = 5 cm).',
      promptEn: 'Calculate force F (D = 20 N/cm, s = 5 cm).',
      maxPoints: 4.0,
      awardedPoints: 2.5,
      answerStyle: 'grid',
      sourceCitation: 'AB_Hebel_Kräfte.pdf#p2',
      studentAnswer: 'Geg: D = 20 N/cm, s = 5 cm\nF = D · s = 20 · 5 = 100',
      expectedSolution: 'F = 100 N. Antwort: Die Kraft beträgt 100 N.',
      estimatedMinutes: 5,
      marks: [
        {
          id: 'm1',
          korrekturzeichen: 'Einheit!',
          penalty: -0.5,
          category: 'silly_mistake',
          folgefehler: false,
          fullPointExample: 'F = 100 N',
          ruleToRemember: 'Write the unit next to every numeric result.',
        },
        {
          id: 'm2',
          korrekturzeichen: 'AS!',
          penalty: -1.0,
          category: 'silly_mistake',
          folgefehler: false,
          fullPointExample: 'Antwort: Die Kraft beträgt 100 N.',
          ruleToRemember: 'End every word problem with a full Antwortsatz.',
        },
      ],
    },
    {
      aufgabeId: '2a',
      operator: 'Begründe',
      promptDe: 'Begründe den Kraftvorteil am Flaschenzug.',
      promptEn: 'Justify the mechanical advantage of a pulley system.',
      maxPoints: 3.0,
      awardedPoints: 3.0,
      answerStyle: 'lined',
      sourceCitation: 'AB_Hebel_Kräfte.pdf#p3',
      studentAnswer: 'Die Gewichtskraft verteilt sich gleichmäßig auf n tragende Seile.',
      expectedSolution: 'Die Gewichtskraft verteilt sich auf n tragende Seile (F_Zug = F_G / n).',
      estimatedMinutes: 4,
      marks: [
        {
          id: 'm3',
          korrekturzeichen: '✓',
          penalty: 0,
          category: 'correct',
          folgefehler: false,
          fullPointExample: 'F_Zug = F_G / n',
          ruleToRemember: 'Always count only load-bearing strands.',
        },
      ],
    },
    {
      aufgabeId: '3',
      operator: 'Berechne',
      promptDe: 'Berechne den Hebelarm l2.',
      promptEn: 'Calculate lever arm l2.',
      maxPoints: 13.0,
      awardedPoints: 11.0,
      answerStyle: 'grid',
      sourceCitation: 'AB_Hebel_Kräfte.pdf#p1',
      studentAnswer: 'l2 = 12,4 cm',
      expectedSolution: 'l2 = 12,5 cm',
      estimatedMinutes: 16,
      marks: [
        {
          id: 'm4',
          korrekturzeichen: 'f',
          penalty: -1.5,
          category: 'concept_gap',
          folgefehler: false,
          fullPointExample: 'F1 · l1 = F2 · l2',
          ruleToRemember: 'Isolate l2 cleanly before substituting.',
        },
        {
          id: 'm5',
          korrekturzeichen: 'F',
          penalty: -0.5,
          category: 'silly_mistake',
          folgefehler: true,
          fullPointExample: '12,5 cm',
          ruleToRemember: 'Round to one decimal place at the final step.',
        },
      ],
    },
  ],
};

test('calculateTaskAwardedPoints deducts deterministically and respects simulator fixes', () => {
  const t1 = sampleExam.tasks[0];
  assert.equal(calculateTaskAwardedPoints(t1.maxPoints, t1.marks), 2.5);
  assert.equal(calculateTaskAwardedPoints(t1.maxPoints, t1.marks, new Set(['m1'])), 3.0);
  assert.equal(calculateTaskAwardedPoints(t1.maxPoints, t1.marks, new Set(['m1', 'm2'])), 4.0);
});

test('calculateExamSummary computes Blueprint Figure 2 scenario (16.5/20 Note 2 -> 18.0/20 Note 1)', () => {
  const base = calculateExamSummary(sampleExam, 88);
  assert.equal(base.totalMax, 20.0);
  assert.equal(base.totalAwarded, 16.5);
  assert.equal(base.percentage, 82.5);
  assert.equal(base.note, 2);
  assert.equal(base.nextBetterNote, 1);
  assert.equal(base.pointsToNextNote, 1.5);
  assert.equal(base.sillyPointsLost, 2.0);
  assert.equal(base.conceptPointsLost, 1.5);
  assert.equal(base.folgefehlerCount, 1);

  const simulated = calculateExamSummary(sampleExam, 88, new Set(['m1', 'm2']));
  assert.equal(simulated.totalAwarded, 18.0);
  assert.equal(simulated.percentage, 90.0);
  assert.equal(simulated.note, 1);
  assert.equal(simulated.pointsToNextNote, 0);
});

test('getGermanNoteFromPercentage adapts smoothly from Mild (80%=1) to Strict (95%=1)', () => {
  assert.equal(getGermanNoteFromPercentage(82.5, 80).note, 1);
  assert.equal(getGermanNoteFromPercentage(82.5, 88).note, 2);
  assert.equal(getGermanNoteFromPercentage(90.0, 95).note, 2);
  assert.equal(getGermanNoteFromPercentage(95.0, 95).note, 1);
});

test('auditReturnedTest detects teacher addition error, missed Rechenweg, and Folgefehler', () => {
  const result = auditReturnedTest(
    [
      {
        aufgabeId: '1a',
        maxPoints: 3,
        teacherAwarded: 2.5,
        hasValidRechenweg: true,
        dependsOnPreviousWrongResult: false,
        methodCorrectAfterPreviousError: false,
        note: 'Unit missing',
      },
      {
        aufgabeId: '1b',
        maxPoints: 4,
        teacherAwarded: 0,
        hasValidRechenweg: true,
        dependsOnPreviousWrongResult: true,
        methodCorrectAfterPreviousError: true,
        note: 'Used result from 1a correctly',
      },
      {
        aufgabeId: '2',
        maxPoints: 5,
        teacherAwarded: 5,
        hasValidRechenweg: true,
        dependsOnPreviousWrongResult: false,
        methodCorrectAfterPreviousError: false,
        note: 'Full credit',
      },
    ],
    7.0 // True sum is 7.5!
  );

  assert.equal(result.computedSum, 7.5);
  assert.equal(result.additionDiscrepancy, 0.5);
  assert.equal(result.potentialMissedHalfPoints.length, 1);
  assert.equal(result.folgefehlerFlags.length, 1);
  assert.ok(result.totalRecoverablePoints >= 2.5);
});

test('Homework-to-Predictor 2x struggle bump and Post-Test Feedback Loop', () => {
  const topics: PredictorTopic[] = [
    {
      id: 't1',
      titleDe: 'Flaschenzug',
      titleEn: 'Pulley systems',
      tier: 'medium',
      whyDe: 'In Arbeitsblatt S. 3 geübt',
      whyEn: 'Practiced on Worksheet p. 3',
      sourceHits: 2,
      teacherDnaMatch: true,
      curriculumCore: true,
      homeworkStruggles: 1,
      mastery: 'shaky',
      connectedTo: [],
      mapPos: { x: 100, y: 100 },
    },
  ];

  const bumped = applyHomeworkStruggleBump(topics, 't1');
  assert.equal(bumped[0].homeworkStruggles, 2);
  assert.equal(bumped[0].tier, 'high');

  const feedback = applyPostTestFeedback(bumped, new Set(['t1']));
  assert.equal(feedback[0].postTestAppeared, true);
});

test('Night-Before Survival Mode auto-triggers <= 3 days before LEK', () => {
  const ref = new Date(2026, 11, 18); // Dec 18, 2026
  assert.equal(shouldAutoTriggerSurvivalMode('2026-12-20', ref), true);
  assert.equal(shouldAutoTriggerSurvivalMode('2026-12-21', ref), true);
  assert.equal(shouldAutoTriggerSurvivalMode('2026-12-25', ref), false);
});

test('Exam Pacing Coach warns when over budget on low-point task', () => {
  const pacingOk = getPacingStatus(sampleExam.tasks[1], 20, 25, 120);
  assert.equal(pacingOk.overBudget, false);
  const pacingOver = getPacingStatus(sampleExam.tasks[1], 20, 25, 400);
  assert.equal(pacingOver.overBudget, true);
  assert.ok(pacingOver.message?.includes('Aufgabe 2a'));
});

test('NotebookLM Prompt Copier emits single continuous plain-text prompt without markdown bullets', () => {
  const dummyHub = {
    name: 'Physics',
    germanName: 'Physik',
    unitName: 'Mechanik',
    klasse: 'Grade 8',
    sources: [{ fileName: 'AB_Hebel_Kräfte.pdf' }],
    predictorTopics: [{ tier: 'high', titleDe: 'Hookesches Gesetz' }],
    weakSpots: [{ cleared: false, korrekturzeichen: 'Einheit!', originalMistake: 'Forgot N' }],
    teacherDna: {
      teacherName: 'Physics Teacher',
      penalties: { missingUnit: -0.5, missingAntwortsatz: -1.0 },
    },
  } as unknown as SubjectHub;

  const prompt = buildNotebookLMPrompt(dummyHub, 'en_de');
  assert.equal(prompt.includes('\n'), false);
  assert.equal(prompt.includes('##'), false);
  assert.ok(prompt.includes('AB_Hebel_Kräfte.pdf'));
  assert.ok(prompt.includes('Hookesches Gesetz'));
});

test('Physics printed Notenspiegel: 19/20 is Note 2 and 19.5/20 is Note 1', () => {
  assert.equal(getGermanNoteFromPercentage(95.0, 97.5, PHYSICS_CURVE_TABLE).note, 2);
  assert.equal(getGermanNoteFromPercentage(97.5, 97.5, PHYSICS_CURVE_TABLE).note, 1);
  assert.equal(getGermanNoteFromPercentage(80.0, 97.5, PHYSICS_CURVE_TABLE).note, 2);
  assert.equal(getGermanNoteFromPercentage(60.0, 97.5, PHYSICS_CURVE_TABLE).note, 3);
});

test('Math printed Notenspiegel: 39.5/45 and 67.5/75 are Note 2, while 43.5/45 and 72/75 reach Note 1', () => {
  const ka39_5 = Math.round((39.5 / 45) * 1000) / 10; // 87.8%
  const ka43_5 = Math.round((43.5 / 45) * 1000) / 10; // 96.7%
  const sol67_5 = Math.round((67.5 / 75) * 1000) / 10; // 90.0%
  const sol72 = Math.round((72 / 75) * 1000) / 10; // 96.0%

  assert.equal(getGermanNoteFromPercentage(ka39_5, 96.5, MATH_CURVE_TABLE).note, 2);
  assert.equal(getGermanNoteFromPercentage(ka43_5, 96.5, MATH_CURVE_TABLE).note, 1);
  assert.equal(getGermanNoteFromPercentage(sol67_5, 96.0, MATH_CURVE_TABLE).note, 2);
  assert.equal(getGermanNoteFromPercentage(sol72, 96.0, MATH_CURVE_TABLE).note, 1);
});

test('Deutsch Sprachbogen Teilnoten: Ausdruck 11 = Note 3, Korrektheit 7 = Note 5, combined with Fachlich 2 => 3+', () => {
  assert.equal(getDeutschSprachbogenNote(15), 1);
  assert.equal(getDeutschSprachbogenNote(13), 2);
  assert.equal(getDeutschSprachbogenNote(11), 3);
  assert.equal(getDeutschSprachbogenNote(8), 4);
  assert.equal(getDeutschSprachbogenNote(7), 5);
  assert.equal(getDeutschSprachbogenNote(2), 6);

  const combined = computeDeutschCombinedGrade(2, 11, 7);
  assert.equal(combined.ausdruckNote, 3);
  assert.equal(combined.korrektheitNote, 5);
  assert.equal(combined.combinedLabel, '3+');
});

test('parseTeacherDnaJson enforces strict attribution (nameOnPaper: false forces teacher: null)', () => {
  const parsed = parseTeacherDnaJson({
    schema: 'lernheft-teacher-dna-v1',
    school: 'Local Gymnasium',
    class: 'Grade 8',
    student: 'Student',
    profiles: [
      {
        id: 'wat',
        teacher: 'Guessed Teacher Name',
        subject: 'WAT',
        nameOnPaper: false,
        gradesSeen: ['8,5/12, Note 3'],
        highLikelihood: 'Antwortsatz mit weil',
        medium: 'Wechselkurse',
        wildcard: 'Bitcoin Definition',
        traps: ['Alltagswissen statt Heft-Definition'],
        freePoints: ['Nebenrechnung hinschreiben'],
        operators: ['Berechne', 'Begründe'],
        curve: 'Ausdruck 1/1, Rechtschreibung 0/1',
        halfPointHabit: '0,5 Schritte',
      },
      {
        id: 'physics-mechanics',
        teacher: 'Physics Teacher',
        subject: 'Physik',
        nameOnPaper: true,
        gradesSeen: ['19/20, Note 2+'],
        highLikelihood: 'Flaschenzug',
        medium: 'Maßstab',
        wildcard: 'Feste vs. lose Rolle',
        traps: ['19/20 ist 2+'],
        freePoints: ['Kraftpfeile beschriften'],
        operators: ['Berechne'],
        curve: '1 ab 19,5/20',
        halfPointHabit: '2,5 von 3 bei Umrechnungen',
      },
    ],
  });

  assert.equal(parsed.profiles.length, 2);
  assert.equal(parsed.profiles[0].teacher, null);
  assert.equal(parsed.profiles[0].nameOnPaper, false);
  assert.equal(parsed.profiles[1].teacher, 'Physics Teacher');
  assert.equal(parsed.profiles[1].nameOnPaper, true);
});

test('computeCrossSubjectHabits returns the 3 verified Grade 8 habits in exact priority order', () => {
  const habits = computeCrossSubjectHabits([]);
  assert.equal(habits.length, 3);
  assert.ok(habits[0].title.includes('letzten Pflichtteil'));
  assert.ok(habits[1].title.includes('Wort aus dem Unterricht'));
  assert.ok(habits[2].title.includes('kleine Kasse'));
});

test('computeCountryGrade deterministically scores DE, DE Oberstufe, US, UK, FR, CH, and IN', async () => {
  const mod = await import('./gradingEngine.ts');
  const de = mod.computeCountryGrade(19, 20, 'DE', 90);
  assert.equal(de.label, 'Note 1');
  assert.equal(de.isTopGrade, true);

  const deOber = mod.computeCountryGrade(19, 20, 'DE', 90, { classGrade: 12, useOberstufePoints: true });
  assert.equal(deOber.numeric, 15);
  assert.equal(deOber.isTopGrade, true);

  const us = mod.computeCountryGrade(19, 20, 'US', 90);
  assert.equal(us.numeric, 4.0);
  assert.ok(us.label.startsWith('A'));

  const ukGcse = mod.computeCountryGrade(18, 20, 'UK', 90);
  assert.equal(ukGcse.numeric, 9);

  const ukALevel = mod.computeCountryGrade(18, 20, 'UK', 90, { useUkALevel: true });
  assert.equal(ukALevel.label, 'A-Level A*');

  const fr = mod.computeCountryGrade(15, 20, 'FR', 90);
  assert.equal(fr.numeric, 15);
  assert.ok(fr.passingLabel?.includes('10/20'));

  const chHigh = mod.computeCountryGrade(20, 20, 'CH', 90);
  const chLow = mod.computeCountryGrade(0, 20, 'CH', 90);
  assert.equal(chHigh.numeric, 6);
  assert.equal(chLow.numeric, 1);

  const ind = mod.computeCountryGrade(19, 20, 'IN', 90);
  assert.equal(ind.numeric, 10.0);
  assert.ok(ind.label.startsWith('A1'));
});

test('deduplicateFavoredOperators removes duplicate Erkläre and keeps highest weight', async () => {
  const mod = await import('./gradingEngine.ts');
  const result = mod.deduplicateFavoredOperators([
    { operator: 'Erkläre', weight: 'medium' },
    { operator: 'Berechne', weight: 'high' },
    { operator: 'Erkläre', weight: 'high' },
  ]);
  assert.equal(result.length, 2);
  const erkl = result.find((r) => r.operator === 'Erkläre');
  assert.equal(erkl?.weight, 'high');
});

test('runCoherenceGate flags verbatim copies and passes fresh variations', async () => {
  const mod = await import('./gradingEngine.ts');
  const task = {
    aufgabeId: '1',
    operator: 'Berechne' as const,
    promptDe: 'Berechne die Federkraft F für D = 20 N/cm und s = 4 cm.',
    promptEn: 'Calculate F',
    maxPoints: 3,
    awardedPoints: 0,
    answerStyle: 'grid' as const,
    sourceCitation: 'AB S. 2',
    studentAnswer: '',
    expectedSolution: 'F = D * s = 20 * 4 = 80 N.',
    marks: [],
    estimatedMinutes: 4,
  };
  const fresh = mod.runCoherenceGate(task, ['Eine ganz andere Aufgabe im Heft.']);
  assert.equal(fresh.passed, true);
  assert.equal(fresh.isVerbatimCopy, false);

  const dup = mod.runCoherenceGate(task, ['Berechne die Federkraft F für D = 20 N/cm und s = 4 cm.']);
  assert.equal(dup.passed, false);
  assert.equal(dup.isVerbatimCopy, true);
});

test('checkEquationSteps catches sign flips and missing final units', async () => {
  const mod = await import('./gradingEngine.ts');
  const steps = mod.checkEquationSteps(['2x - 6 = 0', '2x = -6', 'x = -3'], 3, '');
  assert.equal(steps[1].status, 'sign_flip');

  const unitSteps = mod.checkEquationSteps(['F = 25 * 4', 'F = 100'], 100, 'N');
  assert.equal(unitSteps[1].status, 'unit_missing');
});

test('computeReportCardTarget and deriveAdaptiveMode compute exact results', async () => {
  const mod = await import('./gradingEngine.ts');
  assert.equal(mod.deriveAdaptiveMode(3), 'explorer');
  assert.equal(mod.deriveAdaptiveMode(8), 'builder');
  assert.equal(mod.deriveAdaptiveMode(11), 'focus');

  const plan = mod.computeReportCardTarget({
    currentAverage: 2.5,
    completedAssessments: 2,
    remainingAssessments: 2,
    targetAverage: 2.0,
    country: 'DE',
  });
  assert.equal(plan.requiredAverage, 1.5);
  assert.equal(plan.achievable, true);
});

test('BUG-002: empty and sentinel answers always score 0.0 across all 8 subjects and never emit Note 1', () => {
  const sentinels = [
    '',
    '   ',
    null,
    undefined,
    '-',
    '—',
    '?',
    '...',
    'n/a',
    'k.A.',
    'keine Antwort',
    '(keine Antwort eingetragen)',
    'KEINE ANTWORT EINGETRAGEN',
    'a',
  ];

  for (const s of sentinels) {
    assert.equal(isEffectivelyEmptyAnswer(s), true, `Expected empty sentinel for ${JSON.stringify(s)}`);
    const graded = gradeTaskDeterministic({ studentAnswer: s, proposedPoints: 6.0, maxPoints: 6.0 });
    assert.equal(graded.awardedPoints, 0);
    assert.equal(graded.isUnanswered, true);
    assert.equal(graded.feedbackTag, 'unanswered');
  }

  const subjects = createInitialAppState().subjects;
  assert.equal(subjects.length, 8);

  for (const subj of subjects) {
    const emptyExam: ProbeLEKExam = {
      ...subj.activeExam,
      tasks: subj.activeExam.tasks.map((t) => ({
        ...t,
        studentAnswer: '(keine Antwort eingetragen)',
        marks: [],
        awardedPoints: t.maxPoints,
      })),
    };
    const summary = calculateExamSummary(emptyExam, emptyExam.curveStrictness);
    assert.equal(summary.totalAwarded, 0, `${subj.id} must score 0.0 when unanswered`);
    assert.equal(summary.answeredCount, 0, `${subj.id} must have answeredCount === 0`);
    assert.notEqual(summary.note, 1, `${subj.id} must never award Note 1 on empty answers`);

    const banner = getExamBanner(
      emptyExam.tasks.map((t) =>
        gradeTaskDeterministic({ studentAnswer: t.studentAnswer, proposedPoints: t.maxPoints, maxPoints: t.maxPoints })
      )
    );
    assert.equal(banner.tone, 'neutral');
    assert.ok(banner.label.includes('0.0'));
  }

  // Verify seeded History exam itself scores 0.0 on its unanswered task
  const history = subjects.find((s) => s.id === 'history');
  assert.ok(history);
  const histSummary = calculateExamSummary(history.activeExam, history.activeExam.curveStrictness);
  assert.equal(histSummary.totalAwarded, 0);
  assert.equal(histSummary.answeredCount, 0);
  assert.notEqual(histSummary.note, 1);
});

test('BUG-001/004/005/006/012: safeArray, formatters, English qualitative schema, and History predictor tiers', () => {
  assert.deepEqual(safeArray(undefined), []);
  assert.deepEqual(safeArray(null), []);
  assert.deepEqual(safeArray([1, 2]), [1, 2]);

  assert.equal(formatOpenBossCards(0), '0 Mistake Boss cards open');
  assert.equal(formatOpenBossCards(1), '1 Mistake Boss card open');
  assert.equal(formatOpenBossCards(3), '3 Mistake Boss cards open');
  assert.equal(formatProfileCountLabel(8), 'Alle 8 Profile');

  const engSchema = getSubjectSchema('english');
  assert.equal(engSchema.hasNumericGrade, false);
  assert.equal(engSchema.supportsRechenweg, false);
  assert.ok(!engSchema.sillyErrorDrill.title.toLowerCase().includes('formula'));

  const subjects = createInitialAppState().subjects;
  const english = subjects.find((s) => s.id === 'english');
  assert.ok(english && english.flashcards.length >= 3);

  const history = subjects.find((s) => s.id === 'history');
  assert.ok(history);
  assert.ok(history.predictorTopics.filter((t) => t.tier === 'high').length >= 2);
  assert.ok(history.predictorTopics.filter((t) => t.tier === 'wildcard').length >= 1);
});



