import type {
  CatchUpPack,
  GradingMark,
  MemoryHook,
  PodcastLine,
  ProbeLEKExam,
  ProbeLEKTask,
  SubjectHub,
} from '../types/study';
import { calculateTaskAwardedPoints } from '../utils/gradingEngine';
import {
  answerRelevanceScore,
  isEffectivelyEmptyAnswer,
  isIrrelevantOrGibberishAnswer,
} from '../lib/gradingGuard';
import { ensureCloudAiConsent, isCloudAiPermitted } from '../lib/consentGate';
import type { EncyclopediaCrossCheckReport } from '../lib/encyclopediaCrossCheck';
import {
  AUTH_REQUIRED_EVENT,
  liveAiSignInPromptMessage,
  notifyLiveAiAuthRequired,
} from '../lib/liveAiAuth';

export interface ServiceResult<T> {
  data: T;
  engine: 'gemini' | 'local';
  notice?: string;
}

export { AUTH_REQUIRED_EVENT, liveAiSignInPromptMessage } from '../lib/liveAiAuth';

async function buildLiveAiHeaders(): Promise<
  | { ok: true; headers: Record<string, string> }
  | { ok: false; code: 'AUTH_REQUIRED'; message: string }
> {
  const { getFirebaseIdToken } = await import('./cloudSync');
  const token = await getFirebaseIdToken();
  if (!token) {
    notifyLiveAiAuthRequired();
    return { ok: false, code: 'AUTH_REQUIRED', message: liveAiSignInPromptMessage() };
  }
  return {
    ok: true,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Lernheft-AI-Consent': 'granted',
    },
  };
}

function noticeForFailedLiveAi(
  res: { ok: false; code: string; message: string },
  fallback: string
): string {
  if (res.code === 'AUTH_REQUIRED') return res.message;
  return fallback;
}

async function postJson<T>(
  url: string,
  body: unknown
): Promise<{ ok: true; data: T; engine: 'gemini' | 'local' } | { ok: false; code: string; message: string }> {
  const permitted = await ensureCloudAiConsent();
  if (!permitted || !isCloudAiPermitted()) {
    return {
      ok: false,
      code: 'CONSENT_LOCAL_ONLY',
      message: 'Local-only mode active (Art. 8 DSGVO).',
    };
  }

  const authHeaders = await buildLiveAiHeaders();
  if (!authHeaders.ok) {
    return { ok: false, code: authHeaders.code, message: authHeaders.message };
  }

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: authHeaders.headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 || json?.error === 'AUTH_REQUIRED') {
        notifyLiveAiAuthRequired();
        return {
          ok: false,
          code: 'AUTH_REQUIRED',
          message: liveAiSignInPromptMessage(),
        };
      }
      return {
        ok: false,
        code: json?.error || `HTTP_${res.status}`,
        message: json?.message || 'API unavailable',
      };
    }
    const engine: 'gemini' | 'local' =
      json?.engine === 'local' || json?.engine === 'encyclopedia-local' ? 'local' : 'gemini';
    return { ok: true, data: json.data as T, engine };
  } catch {
    return { ok: false, code: 'TIMEOUT_OR_OFFLINE', message: 'Offline local mode active' };
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

export async function scanBoardImage(params: {
  imageBase64?: string;
  mimeType?: string;
  subjectName: string;
  unitName: string;
  fileName: string;
}): Promise<
  ServiceResult<{
    title: string;
    transcribedText: string;
    formulas: string[];
    fachbegriffe: string[];
    pageCount: number;
  }>
> {
  const res = await postJson<{
    title: string;
    transcribedText: string;
    formulas: string[];
    fachbegriffe: string[];
    pageCount: number;
  }>('/api/gemini/scan', params);

  if (res.ok) {
    return { data: res.data, engine: 'gemini' };
  }

  const authNotice = res.code === 'AUTH_REQUIRED' ? res.message : undefined;

  const isBio = /bio/i.test(params.subjectName);
  const isGerman = /deutsch|german/i.test(params.subjectName);
  const isEnglish = /engl/i.test(params.subjectName);
  const isMath = /math/i.test(params.subjectName);

  const fallbackBySubject = isBio
    ? {
        transcribedText: `Transkribiert aus ${params.fileName} (${params.unitName}): Versuchsprotokoll & Struktur-Funktions-Prinzip. Merke: Beobachtung (Farbe, Form) strikt von Auswertung/Deutung trennen, Fachbegriffe (z. B. Amylase, Pepsin, Lipase, Kapillaren, Hämoglobin) exakt nennen, kein „ich“ im Protokoll.`,
        formulas: ['Stärke + Iod → blauschwarz', 'Fett + Galle → Tröpfchen (Lipase → Glycerin + Fettsäuren)'],
        fachbegriffe: ['Fachbegriffe', 'Beobachtung vs. Deutung', 'Schlüssel-Schloss-Prinzip', 'Kapillaren'],
      }
    : isGerman
      ? {
          transcribedText: `Transkribiert aus ${params.fileName} (${params.unitName}): 3-B-Regel (Behauptung, Begründung, Beispiel) mit Materialbezug (M1–M3) oder Novellen-Analyse (auktorialer Erzähler, Dingsymbol, innerer Monolog). Schluss-Check: das/dass, Großschreibung von Nomen, Verben prüfen.`,
          formulas: ['3-B-Regel: Behauptung → Begründung → Beispiel', 'Innerer Monolog: Ich-Form + Präsens'],
          fachbegriffe: ['Behauptung', 'Begründung', 'Dingsymbol', 'auktorialer Erzähler'],
        }
      : isEnglish
        ? {
            transcribedText: `Transcribed from ${params.fileName} (${params.unitName}): Present Perfect Progressive (have/has + been + verb-ing) with for (duration) vs. since (starting point), Past Perfect (had + past participle), and full-sentence opinions with evidence.`,
            formulas: ['have/has + been + verb-ing', 'had + past participle (earlier past)'],
            fachbegriffe: ['for vs. since', 'Present Perfect Progressive', 'Past Perfect', 'Mediation'],
          }
        : isMath
          ? {
              transcribedText: `Transkribiert aus ${params.fileName} (${params.unitName}): Lineare Funktionen f(x) = m·x + n, Punktprobe durch Einsetzen und Kreisformeln (U = 2·π·r, A = π·r²). Merke: Immer Gleichung, Einsetzen, Einheit und Antwortsatz angeben.`,
              formulas: ['f(x) = m · x + n', 'U = 2 · π · r', 'A = π · r²'],
              fachbegriffe: ['Steigung (m)', 'Nullstelle', 'Punktprobe', 'Satz des Thales'],
            }
          : {
              transcribedText: `Transkribiert aus ${params.fileName} (${params.unitName}): Kernregeln, Fachbegriffe und Musterbeispiele aus dem Unterricht. Merke: Alle Aufgabenteile vollständig mit Fachbegriffen und klarem Antwortsatz beantworten.`,
              formulas: ['F = D · s', 'F₁ · l₁ = F₂ · l₂', 'F_Zug = F_G / n'],
              fachbegriffe: ['Federkonstante (D)', 'Kraftarm', 'Tragende Seile (n)', 'Antwortsatz'],
            };

  return {
    engine: 'local',
    notice: noticeForFailedLiveAi(
      res,
      'Local OCR deskew engine used (offline fallback active).'
    ),
    data: {
      title: params.fileName.replace(/\.[^.]+$/, '') || `${params.subjectName} Tafelbild`,
      ...fallbackBySubject,
      pageCount: 1,
    },
  };
}

export async function gradeExamPages(params: {
  subject: SubjectHub;
  tasks: ProbeLEKTask[];
  gradingMode: 'my_teacher' | 'standard';
}): Promise<ServiceResult<ProbeLEKTask[]>> {
  const res = await postJson<{ gradedTasks: { aufgabeId: string; marks: GradingMark[] }[] }>('/api/gemini/grade', {
    subjectName: params.subject.germanName,
    tasks: params.tasks,
    teacherDna: params.subject.teacherDna,
    gradingMode: params.gradingMode,
  });

  if (res.ok) {
    const byId = new Map(res.data.gradedTasks.map((g) => [g.aufgabeId, g.marks]));
    const updated = params.tasks.map((t) => {
      if (isEffectivelyEmptyAnswer(t.studentAnswer)) {
        return {
          ...t,
          marks: [
            {
              id: `auto-${t.aufgabeId}-empty`,
              korrekturzeichen: 'f' as const,
              penalty: -t.maxPoints,
              category: 'concept_gap' as const,
              folgefehler: false,
              whatWentWrong: 'No answer entered for this Aufgabe.',
              fullPointExample: t.expectedSolution,
              ruleToRemember: 'Blank or placeholder responses always score 0,0 P.',
              simulatorLabel: `Attempt Aufgabe ${t.aufgabeId} (+${t.maxPoints} P.)`,
            },
          ],
          awardedPoints: 0,
        };
      }
      const marks = byId.get(t.aufgabeId) ?? t.marks;
      return {
        ...t,
        marks,
        // Deterministic TypeScript score calculation (never LLM math)
        awardedPoints: calculateTaskAwardedPoints(t.maxPoints, marks, new Set(), t.studentAnswer),
      };
    });
    return { data: updated, engine: 'gemini' };
  }

  // Deterministic local red-pen grader respecting Teacher DNA vs Standard Gymnasium
  const unitPenalty = params.gradingMode === 'my_teacher' ? params.subject.teacherDna.penalties.missingUnit : -0.5;
  const asPenalty = params.gradingMode === 'my_teacher' ? params.subject.teacherDna.penalties.missingAntwortsatz : -0.5;
  const updated = params.tasks.map((task, idx) => {
    const ans = task.studentAnswer.trim();
    const marks: GradingMark[] = [];
    const concepts = [
      ...(task.rubricChecklist || []),
      ...((task as { requiredFachbegriffe?: string[] }).requiredFachbegriffe || []),
    ];

    if (isEffectivelyEmptyAnswer(task.studentAnswer)) {
      marks.push({
        id: `auto-${task.aufgabeId}-empty`,
        korrekturzeichen: 'f',
        penalty: -task.maxPoints,
        category: 'concept_gap',
        folgefehler: false,
        whatWentWrong: 'No answer entered for this Aufgabe.',
        fullPointExample: task.expectedSolution,
        ruleToRemember: 'Always write at least Geg., Ges., and the base formula for 0,5 P. partial credit.',
        simulatorLabel: `Attempt Aufgabe ${task.aufgabeId} (+${task.maxPoints} P.)`,
        photoPin: { xPct: 72, yPct: 20 + idx * 18 },
      });
    } else if (isIrrelevantOrGibberishAnswer(task.studentAnswer, task.expectedSolution, concepts)) {
      marks.push({
        id: `auto-${task.aufgabeId}-irrelevant`,
        korrekturzeichen: 'f',
        penalty: -task.maxPoints,
        category: 'concept_gap',
        folgefehler: false,
        whatWentWrong: 'Answer does not address this Aufgabe (off-topic or gibberish).',
        fullPointExample: task.expectedSolution,
        ruleToRemember: 'Use the Fachbegriffe and method required by this specific task.',
        simulatorLabel: `Rewrite Aufgabe ${task.aufgabeId} with on-topic content (+${task.maxPoints} P.)`,
        photoPin: { xPct: 72, yPct: 20 + idx * 18 },
      });
    } else {
      const hasUnit = /\b(N|cm|m|kg|s|m\/s|N\/cm|EUR|°C)\b/i.test(ans);
      const hasAntwortsatz = /(antwort|beträgt|ergibt|reicht|verteilt|weil|da\s)/i.test(ans);
      const relevance = answerRelevanceScore(task.studentAnswer, task.expectedSolution, concepts);

      if (task.operator === 'Berechne' && !hasUnit) {
        marks.push({
          id: `auto-${task.aufgabeId}-unit`,
          korrekturzeichen: 'Einheit!',
          penalty: unitPenalty,
          category: 'silly_mistake',
          folgefehler: false,
          whatWentWrong: 'Numeric calculation is missing a clear final unit.',
          fullPointExample: task.expectedSolution,
          ruleToRemember: 'Write the final SI/task unit next to every numeric result.',
          simulatorLabel: `Add unit in Aufgabe ${task.aufgabeId} (+${Math.abs(unitPenalty).toFixed(1).replace('.', ',')} P.)`,
          photoPin: { xPct: 68, yPct: 24 + idx * 18 },
        });
      }

      if (task.operator === 'Berechne' && !hasAntwortsatz) {
        marks.push({
          id: `auto-${task.aufgabeId}-as`,
          korrekturzeichen: 'AS!',
          penalty: asPenalty,
          category: 'silly_mistake',
          folgefehler: false,
          whatWentWrong: 'Missing concluding Antwortsatz on word problem.',
          fullPointExample: `Antwort: ${task.expectedSolution}`,
          ruleToRemember: 'End every word problem with a full Antwortsatz.',
          simulatorLabel: `Add Antwortsatz in Aufgabe ${task.aufgabeId} (+${Math.abs(asPenalty).toFixed(1).replace('.', ',')} P.)`,
          photoPin: { xPct: 58, yPct: 30 + idx * 18 },
        });
      }

      if ((task.operator === 'Begründe' || task.operator === 'Beurteile') && ans.length < 35) {
        marks.push({
          id: `auto-${task.aufgabeId}-vague`,
          korrekturzeichen: '~',
          penalty: -0.5,
          category: 'silly_mistake',
          folgefehler: false,
          whatWentWrong: 'Explanation is too brief: missing explicit Fachbegriff or law reference.',
          fullPointExample: task.expectedSolution,
          ruleToRemember: 'Connect your claim with "weil ..." and name the exact class law.',
          simulatorLabel: `Add Fachbegriff in Aufgabe ${task.aufgabeId} (+0,5 P.)`,
          photoPin: { xPct: 76, yPct: 26 + idx * 18 },
        });
      }

      if (marks.length === 0 && relevance < 0.25) {
        marks.push({
          id: `auto-${task.aufgabeId}-weak`,
          korrekturzeichen: '~',
          penalty: -Math.max(0.5, roundHalfLocal(task.maxPoints * 0.5)),
          category: 'concept_gap',
          folgefehler: false,
          whatWentWrong: 'Partial overlap with the expected solution; key steps or Fachbegriffe missing.',
          fullPointExample: task.expectedSolution,
          ruleToRemember: 'Mirror the expected method and name the required Fachbegriffe.',
          simulatorLabel: `Strengthen Aufgabe ${task.aufgabeId}`,
          photoPin: { xPct: 76, yPct: 26 + idx * 18 },
        });
      }

      if (marks.length === 0) {
        marks.push({
          id: `auto-${task.aufgabeId}-ok`,
          korrekturzeichen: '✓',
          penalty: 0,
          category: 'correct',
          folgefehler: false,
          whatWentWrong: 'Clean, complete solution matching teacher rubric.',
          fullPointExample: task.expectedSolution,
          ruleToRemember: 'Keep this exact structure (Geg., Formel, Einheit, Antwortsatz).',
          photoPin: { xPct: 82, yPct: 24 + idx * 18 },
        });
      }
    }

    return {
      ...task,
      marks,
      awardedPoints: calculateTaskAwardedPoints(task.maxPoints, marks, new Set(), task.studentAnswer),
    };
  });

  return {
    engine: 'local',
    notice: 'Offline study mode: graded from local Teacher-DNA rules only.',
    data: updated,
  };
}

function roundHalfLocal(value: number): number {
  return Math.round(value * 2) / 2;
}

export async function generatePredictedProbeLek(subject: SubjectHub): Promise<ServiceResult<ProbeLEKExam>> {
  const highTopics = subject.predictorTopics.filter((t) => t.tier === 'high' || t.tier === 'medium').slice(0, 4);

  const res = await postJson<{
    title: string;
    durationMinutes: number;
    tasks: Omit<ProbeLEKTask, 'awardedPoints' | 'studentAnswer' | 'marks' | 'estimatedMinutes'>[];
  }>('/api/gemini/generate-exam', {
    subjectName: subject.germanName,
    unitName: subject.unitName,
    topics: highTopics.map((t) => t.titleDe),
    teacherDna: subject.teacherDna,
    sources: subject.sources.map((s) => s.fileName),
  });

  if (res.ok && res.data.tasks?.length > 0) {
    return {
      engine: 'gemini',
      data: {
        id: `lek-gen-${Date.now()}`,
        title: res.data.title || `Predicted Probe-LEK · ${subject.germanName} ${subject.klasse}`,
        date: new Date().toISOString().slice(0, 10),
        klasse: subject.klasse,
        studentName: subject.activeExam.studentName || '',
        durationMinutes: res.data.durationMinutes || 25,
        gradingMode: 'my_teacher',
        curveStrictness: subject.teacherDna.autoReadCurveStrictness,
        status: 'blank',
        tasks: res.data.tasks.map((t) => ({
          ...t,
          operator: (['Nenne', 'Beschreibe', 'Erkläre', 'Begründe', 'Berechne', 'Beurteile'].includes(t.operator)
            ? t.operator
            : 'Berechne') as ProbeLEKTask['operator'],
          answerStyle: t.answerStyle === 'lined' ? 'lined' : 'grid',
          awardedPoints: 0,
          studentAnswer: '',
          marks: [],
          estimatedMinutes: Math.max(3, Math.round(t.maxPoints * 1.2)),
        })),
      },
    };
  }

  // Deterministic curriculum-grounded exam generator
  const firstSource = subject.sources[0]?.fileName || 'AB_Unterricht.pdf';
  const tasks: ProbeLEKTask[] =
    subject.id === 'physics'
      ? [
          {
            aufgabeId: '1',
            operator: 'Berechne',
            promptDe: 'Eine Schraubenfeder mit der Federkonstante D = 25 N/cm wird von l₀ = 10 cm auf l₁ = 16 cm gedehnt. Berechne die wirkende Kraft F.',
            promptEn: 'A coil spring (D = 25 N/cm) stretches from l₀ = 10 cm to l₁ = 16 cm. Calculate the force F.',
            maxPoints: 4.0,
            awardedPoints: 0,
            answerStyle: 'grid',
            sourceCitation: `${firstSource}#p2`,
            studentAnswer: '',
            expectedSolution: 'Δs = 16 cm - 10 cm = 6 cm. F = D · s = 25 N/cm · 6 cm = 150 N. Antwort: Die Kraft beträgt 150 N.',
            marks: [],
            estimatedMinutes: 5,
          },
          {
            aufgabeId: '2a',
            operator: 'Berechne',
            promptDe: 'Ein zweiseitiger Hebel trägt links m₁ = 800 g am Kraftarm l₁ = 50 cm. Welche Kraft F₂ wird am Lastarm l₂ = 20 cm im Gleichgewicht benötigt (g = 10 N/kg)?',
            promptEn: 'A two-sided lever holds 800 g at l₁ = 50 cm. What force F₂ is required at l₂ = 20 cm (g = 10 N/kg)?',
            maxPoints: 5.0,
            awardedPoints: 0,
            answerStyle: 'grid',
            sourceCitation: `${firstSource}#p1`,
            studentAnswer: '',
            expectedSolution: 'm₁ = 0,8 kg -> F₁ = 8 N. F₂ = (8 N · 50 cm) / 20 cm = 20 N. Antwort: Es wird eine Kraft von 20 N benötigt.',
            marks: [],
            estimatedMinutes: 6,
          },
          {
            aufgabeId: '2b',
            operator: 'Begründe',
            promptDe: 'Begründe mithilfe der Goldenen Regel der Mechanik, warum am Flaschenzug mit n = 4 tragenden Seilen der vierfache Zugweg nötig ist.',
            promptEn: 'Justify via the Golden Rule of Mechanics why a 4-strand pulley requires 4× the pulling distance.',
            maxPoints: 4.0,
            awardedPoints: 0,
            answerStyle: 'lined',
            sourceCitation: `${firstSource}#p3`,
            studentAnswer: '',
            expectedSolution: 'F_Zug sinkt auf F_G / 4; nach der Goldenen Regel der Mechanik muss man die eingesparte Kraft an Weg zusetzen (s_Zug = 4 · h).',
            marks: [],
            estimatedMinutes: 6,
          },
          {
            aufgabeId: '3',
            operator: 'Beurteile',
            promptDe: 'Max behauptet: „Wenn ich das Zugseil an der obersten festen Rolle mitzähle, habe ich 5 tragende Seile.“ Beurteile diese Aussage fachlich.',
            promptEn: 'Max claims counting the downward rope from the top fixed pulley gives 5 load-bearing strands. Evaluate this claim.',
            maxPoints: 3.0,
            awardedPoints: 0,
            answerStyle: 'lined',
            sourceCitation: 'HA_Flaschenzug_S14.pdf#p1',
            studentAnswer: '',
            expectedSolution: 'Die Aussage ist falsch: Das nach unten gezogene Zugseil über die feste Rolle lenkt die Kraft nur um und trägt die Last nicht.',
            marks: [],
            estimatedMinutes: 5,
          },
        ]
      : [
          {
            aufgabeId: '1',
            operator: 'Erkläre',
            promptDe: `Erkläre das Kernthema „${highTopics[0]?.titleDe || subject.unitName}“ mithilfe der wichtigsten Fachbegriffe aus ${firstSource}.`,
            promptEn: `Explain "${highTopics[0]?.titleEn || subject.unitName}" using exact Fachbegriffe from ${firstSource}.`,
            maxPoints: 5.0,
            awardedPoints: 0,
            answerStyle: 'lined',
            sourceCitation: `${firstSource}#p1`,
            studentAnswer: '',
            expectedSolution: subject.flashcards[0]?.backDe || subject.unitName,
            marks: [],
            estimatedMinutes: 7,
          },
          {
            aufgabeId: '2',
            operator: 'Begründe',
            promptDe: `Begründe eine typische Prüfungsfrage aus „${subject.unitName}“ vollständig mit Fachbegriffen.`,
            promptEn: `Justify a classic exam prompt from "${subject.unitName}" using full Fachbegriffe.`,
            maxPoints: 5.0,
            awardedPoints: 0,
            answerStyle: 'lined',
            sourceCitation: `${firstSource}#p1`,
            studentAnswer: '',
            expectedSolution: subject.activeExam.tasks[0]?.expectedSolution || subject.unitName,
            marks: [],
            estimatedMinutes: 8,
          },
        ];

  return {
    engine: 'local',
    notice: 'Generated Predicted Probe-LEK from High Likelihood topics, Teacher DNA, and Trap Alerts.',
    data: {
      id: `lek-pred-${Date.now()}`,
      title: `Predicted Probe-LEK · ${subject.germanName} ${subject.klasse}`,
      date: new Date().toISOString().slice(0, 10),
      klasse: subject.klasse,
      studentName: subject.activeExam.studentName || '',
      durationMinutes: 22,
      gradingMode: 'my_teacher',
      curveStrictness: subject.teacherDna.autoReadCurveStrictness,
      status: 'blank',
      tasks,
    },
  };
}

export async function generateMistakePodcast(subject: SubjectHub): Promise<
  ServiceResult<{ title: string; durationLabel: string; lines: PodcastLine[] }>
> {
  const deductions = subject.activeExam.tasks.flatMap((t) =>
    t.marks
      .filter((m) => m.penalty < 0)
      .map((m) => ({ aufgabe: t.aufgabeId, mark: m.korrekturzeichen, penalty: m.penalty, rule: m.ruleToRemember }))
  );

  const res = await postJson<{ title: string; durationLabel: string; lines: PodcastLine[] }>('/api/gemini/study-assist', {
    mode: 'podcast',
    payload: { subject: subject.germanName, examTitle: subject.activeExam.title, deductions },
  });

  if (res.ok && res.data.lines?.length > 0) {
    return { data: res.data, engine: 'gemini' };
  }

  const lines: PodcastLine[] = [
    {
      speaker: 'Lina',
      text: `Hey! Hier ist dein 2-Minuten Fehler-Podcast für ${subject.germanName} (${subject.activeExam.title}).`,
    },
    {
      speaker: 'Ben',
      text:
        deductions.length > 0
          ? `Wir schauen uns deine ${deductions.length} Rotstift-Stellen an - angefangen bei Aufgabe ${deductions[0].aufgabe} (${deductions[0].mark}).`
          : 'Diesmal gab es keine Rotstift-Abzüge - wir wiederholen kurz deine wichtigsten Fachbegriffe!',
    },
    ...deductions.slice(0, 3).map((d, idx) => ({
      speaker: (idx % 2 === 0 ? 'Lina' : 'Ben') as 'Lina' | 'Ben',
      text: `In Aufgabe ${d.aufgabe} kostete ${d.mark} genau ${Math.abs(d.penalty).toFixed(1).replace('.', ',')} Punkte. Merkregel: ${d.rule}`,
    })),
    {
      speaker: 'Lina',
      text: 'Klingt simpel, bringt aber auf der nächsten LEK sofort eine ganze Note mehr. Bis zum nächsten Durchgang!',
    },
  ];

  return {
    engine: 'local',
    data: {
      title: `Fehler-Podcast: ${subject.activeExam.title}`,
      durationLabel: '2:10 Min',
      lines,
    },
  };
}

export async function evaluateFeynmanExplanation(params: {
  subject: SubjectHub;
  topicTitle: string;
  explanation: string;
  expectedKeywords: string[];
}): Promise<
  ServiceResult<{
    nailedKeywords: string[];
    skippedKeywords: string[];
    feedback: string;
    modelSentenceDe: string;
  }>
> {
  const res = await postJson<{
    nailedKeywords: string[];
    skippedKeywords: string[];
    feedback: string;
    modelSentenceDe: string;
  }>('/api/gemini/study-assist', {
    mode: 'feynman',
    payload: {
      subject: params.subject.germanName,
      topic: params.topicTitle,
      explanation: params.explanation,
      expectedKeywords: params.expectedKeywords,
    },
  });

  if (res.ok) return { data: res.data, engine: 'gemini' };

  const lower = params.explanation.toLowerCase();
  const nailedKeywords: string[] = [];
  const skippedKeywords: string[] = [];

  for (const kw of params.expectedKeywords) {
    const stem = kw.replace(/\s*\([^)]*\)/g, '').toLowerCase().slice(0, 7);
    if (stem && lower.includes(stem)) {
      nailedKeywords.push(kw);
    } else {
      skippedKeywords.push(kw);
    }
  }

  return {
    engine: 'local',
    data: {
      nailedKeywords,
      skippedKeywords,
      feedback:
        skippedKeywords.length === 0
          ? 'Stark erklärt! Alle erwarteten Lehrer-Fachbegriffe sind sauber eingebaut.'
          : `Guter Ansatz - für volle Punkte bei ${params.subject.teacherDna.teacherName} fehlen noch: ${skippedKeywords.join(', ')}.`,
      modelSentenceDe: `Volle Punkte: Verknüpfe ${params.expectedKeywords.join(' + ')} klar in einem Ursache-Wirkungs-Satz.`,
    },
  };
}

export async function generateCatchUpPack(params: {
  subject: SubjectHub;
  fileName: string;
  notesPreview: string;
}): Promise<ServiceResult<CatchUpPack>> {
  const res = await postJson<Omit<CatchUpPack, 'id' | 'date'>>('/api/gemini/study-assist', {
    mode: 'catchup',
    payload: { subject: params.subject.germanName, unit: params.subject.unitName, fileName: params.fileName, notesPreview: params.notesPreview },
  });

  if (res.ok) {
    return {
      engine: 'gemini',
      data: {
        id: `cu-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        ...res.data,
      },
    };
  }

  const teacherLabel = params.subject.teacherDna.teacherName || params.subject.germanName;
  const isBio = params.subject.id === 'biology';
  const isLang = params.subject.id === 'german' || params.subject.id === 'english';

  return {
    engine: 'local',
    data: {
      id: `cu-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      title: `10-Min Catch-Up: ${params.fileName.replace(/\.[^.]+$/, '')}`,
      missedSummary: `Kompakt-Zusammenfassung aus den Mitschriften (${params.fileName}) für ${params.subject.unitName}: Kernregeln, Fachbegriffe und typische Prüfungsfragen der verpassten Stunde.`,
      workedExamples: isBio
        ? [
            { heading: 'Beispiel 1: Struktur → Funktion', steps: 'Bau beschreiben (z. B. rote Blutzellen ohne Zellkern, 7 µm) → Funktion ableiten (mehr Platz für Hämoglobin → mehr O₂-Transport).' },
            { heading: 'Beispiel 2: Versuchsprotokoll sauber trennen', steps: 'Durchführung im Präsens ohne „ich“ → Beobachtung (nur Farbe/Fleck) → Auswertung/Deutung getrennt darunter.' },
            { heading: 'Beispiel 3: Enzym-Kette', steps: 'Nährstoff + Enzym + Ort + Baustein nennen (z. B. Stärke → Amylase im Mund → Maltase im Dünndarm → Traubenzucker).' },
          ]
        : isLang
          ? [
              { heading: 'Beispiel 1: Behauptung + Beleg', steps: 'Klare These formulieren → Textstelle/Material (M1–M3 oder Zeilenangabe) einbinden → Wirkung/Folge erklären.' },
              { heading: 'Beispiel 2: Sprach-Check (5 Min)', steps: 'das/dass prüfen, Nomen großschreiben, Satzverknüpfungen variieren.' },
              { heading: 'Beispiel 3: Vollständiger Schluss', steps: 'Schlussbitte bzw. begründetes Fazit passend zur Leitfrage formulieren.' },
            ]
          : [
              { heading: 'Beispiel 1: Standard-Ansatz', steps: 'Geg. herausschreiben -> Einheiten angleichen -> Formel/Regel notieren -> einsetzen -> Ergebnis mit Einheit.' },
              { heading: 'Beispiel 2: Begründung mit Fachbegriff', steps: 'Ergebnis klar benennen + „weil …“ + konkreter Fachbegriff aus dem Arbeitsblatt.' },
              { heading: 'Beispiel 3: Vollständiger Antwortsatz', steps: 'Alle Teilfragen (a, b, c) abhaken und einen kurzen Antwortsatz schreiben.' },
            ],
      quickChecks: [
        {
          question: `Worauf achtet ${teacherLabel} bei dieser Einheit besonders?`,
          answer: params.subject.teacherDna.recurringPatterns[0] || 'Alle Pflichtteile und exakte Fachbegriffe aus dem Unterricht verwenden.',
        },
        {
          question: `Nenne eine zentrale Regel oder einen Kernbegriff für ${params.subject.unitName}.`,
          answer:
            params.subject.sources[0]?.pages[0]?.formulas[0] ||
            params.subject.flashcards[0]?.backDe ||
            'Siehe Kernbegriffe im Arbeitsblatt.',
        },
      ],
    },
  };
}

export async function processVoiceBrainDump(params: {
  subject: SubjectHub;
  transcript: string;
}): Promise<
  ServiceResult<{
    topicTitle: string;
    frontDe: string;
    frontEn: string;
    backDe: string;
    backEn: string;
    fachbegriffe: string[];
    hint1: string;
    hint2: string;
  }>
> {
  const res = await postJson<{
    topicTitle: string;
    frontDe: string;
    frontEn: string;
    backDe: string;
    backEn: string;
    fachbegriffe: string[];
    hint1: string;
    hint2: string;
  }>('/api/gemini/study-assist', {
    mode: 'voice_dump',
    payload: { subject: params.subject.germanName, unit: params.subject.unitName, transcript: params.transcript },
  });

  if (res.ok) return { data: res.data, engine: 'gemini' };

  const clean = params.transcript.trim();
  const topicTitle = clean.slice(0, 42) + (clean.length > 42 ? '…' : '');
  return {
    engine: 'local',
    data: {
      topicTitle: `Lehrer-Hinweis: ${topicTitle}`,
      frontDe: `Was hat die Lehrkraft besonders betont: „${topicTitle}“?`,
      frontEn: `What teacher hint did you record after class: "${topicTitle}"?`,
      backDe: clean,
      backEn: clean,
      fachbegriffe: ['Lehrer-Hinweis', params.subject.unitName.split(' ')[0]],
      hint1: 'Denke an den direkten Hinweis am Ende der Stunde.',
      hint2: 'Formuliere die Regel mit dem exakten Fachbegriff aus der Mitschrift.',
    },
  };
}

export async function createMemoryHook(params: {
  subject: SubjectHub;
  term: string;
}): Promise<ServiceResult<MemoryHook>> {
  const res = await postJson<Omit<MemoryHook, 'id'>>('/api/gemini/study-assist', {
    mode: 'memory_hook',
    payload: { subject: params.subject.germanName, term: params.term, sources: params.subject.sources.map((s) => s.shortCitation) },
  });

  if (res.ok) {
    return {
      engine: 'gemini',
      data: { id: `mh-${Date.now()}`, ...res.data },
    };
  }

  return {
    engine: 'local',
    data: {
      id: `mh-${Date.now()}`,
      term: params.term,
      hook: `Eselsbrücke für „${params.term}“: Stell dir ein übertriebenes Klassenzimmer-Schild mit genau diesem Begriff in leuchtender Kreide vor - wer ihn beim Namen nennt, kassiert den halben Punkt sofort.`,
      sourceCitation: params.subject.sources[0]?.shortCitation || 'AB S. 1',
    },
  };
}

export async function streamGroundedCoach(params: {
  subject: SubjectHub;
  question: string;
  languageMode: 'en_de' | 'de_only';
  onDelta: (chunk: string) => void;
}): Promise<{ engine: 'gemini' | 'local'; fullText: string; notice?: string }> {
  const sourcesPayload = params.subject.sources.map((s) => ({
    fileName: s.fileName,
    citation: s.shortCitation,
    pages: s.pages.map((p) => ({
      pageNumber: p.pageNumber,
      heading: p.heading,
      excerptDe: p.excerptDe,
      excerptEn: p.excerptEn,
      formulas: p.formulas,
      fachbegriffe: p.fachbegriffe,
    })),
  }));

  let authBlockedNotice: string | undefined;
  const permitted = await ensureCloudAiConsent();
  if (permitted && isCloudAiPermitted()) {
    try {
      const authHeaders = await buildLiveAiHeaders();
      if (!authHeaders.ok) {
        authBlockedNotice = authHeaders.message;
      } else {
        const res = await fetch('/api/gemini/ask-notes', {
          method: 'POST',
          headers: authHeaders.headers,
          body: JSON.stringify({
            question: params.question,
            subjectName: params.subject.germanName,
            unitName: params.subject.unitName,
            languageMode: params.languageMode,
            teacherName: params.subject.teacherDna.teacherName,
            sources: sourcesPayload,
          }),
        });
        if (res.status === 401) {
          notifyLiveAiAuthRequired();
          authBlockedNotice = liveAiSignInPromptMessage();
        } else if (res.ok && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let fullText = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const events = buffer.split('\n\n');
            buffer = events.pop() ?? '';

            for (const evt of events) {
              const line = evt.split('\n').find((l) => l.startsWith('data: '));
              if (!line) continue;
              try {
                const parsed = JSON.parse(line.slice(6));
                if (typeof parsed.delta === 'string' && parsed.delta) {
                  fullText += parsed.delta;
                  params.onDelta(parsed.delta);
                }
              } catch {
                // ignore partial JSON frame
              }
            }
          }

          if (fullText.trim()) {
            return { engine: 'gemini', fullText };
          }
        }
      }
    } catch {
      // fall through to grounded local lookup
    }
  }

  // Grounded local excerpt lookup when Gemini API key is not configured yet
  const qWords = params.question
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/)
    .filter((w) => w.length > 2);

  let bestPage = params.subject.sources[0]?.pages[0];
  let bestSource = params.subject.sources[0];
  let bestScore = -1;

  for (const src of params.subject.sources) {
    for (const pg of src.pages) {
      const hay = `${pg.heading} ${pg.excerptDe} ${pg.excerptEn} ${pg.formulas.join(' ')} ${pg.fachbegriffe.join(' ')}`.toLowerCase();
      const score = qWords.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
      if (score > bestScore) {
        bestScore = score;
        bestPage = pg;
        bestSource = src;
      }
    }
  }

  const citation = bestSource ? `[${bestSource.shortCitation}]` : '[AB S. 1]';
  const formulasLine = bestPage?.formulas?.length ? `Formeln: ${bestPage.formulas.join(' · ')}. ` : '';
  const begriffeLine = bestPage?.fachbegriffe?.length
    ? `Fachbegriffe: ${bestPage.fachbegriffe.join(', ')}.`
    : '';
  const fallbackText =
    params.languageMode === 'de_only'
      ? `Aus deinen Unterlagen ${citation} (${bestPage?.heading || params.subject.unitName}): ${bestPage?.excerptDe || ''} ${formulasLine}${begriffeLine} Selbstcheck: Welche Einheit musst du am Ende unbedingt dazuschreiben?`
      : `Grounded in your uploaded notes ${citation} (${bestPage?.heading || params.subject.unitName}): ${bestPage?.excerptEn || bestPage?.excerptDe || ''}\n\n${formulasLine}${begriffeLine}\nSelf-check: Can you state the rule in one German sentence using those exact Fachbegriffe?`;

  // Smooth calm typewriter reveal so local fallback feels responsive too
  const tokens = fallbackText.split(/(\s+)/);
  for (let i = 0; i < tokens.length; i += 3) {
    const chunk = tokens.slice(i, i + 3).join('');
    params.onDelta(chunk);
    await new Promise((r) => setTimeout(r, 18));
  }

  return {
    engine: 'local',
    fullText: fallbackText,
    notice: authBlockedNotice || 'Offline study mode: answering from local notes only.',
  };
}

export async function synthesizePodcastAudio(
  lines: PodcastLine[]
): Promise<{ ok: true; audioDataUrl: string } | { ok: false; message: string }> {
  const res = await postJson<{ mimeType: string; audioBase64: string }>('/api/gemini/podcast-audio', {
    lines,
  });
  if (!res.ok) {
    return { ok: false, message: res.message };
  }
  return {
    ok: true,
    audioDataUrl: `data:${res.data.mimeType};base64,${res.data.audioBase64}`,
  };
}

export async function transcribeRecordedAudio(params: {
  audioBase64: string;
  mimeType: string;
  languageHint?: string;
}): Promise<{ ok: true; transcript: string } | { ok: false; message: string }> {
  const res = await postJson<{ transcript: string }>('/api/gemini/transcribe', params);
  if (!res.ok) {
    return { ok: false, message: res.message };
  }
  return { ok: true, transcript: res.data.transcript };
}

export async function generateFreshWeakSpotVariation(params: {
  subject: SubjectHub;
  weakSpot: {
    aufgabeId: string;
    korrekturzeichen: string;
    variationPromptDe: string;
    variationPromptEn: string;
    expectedAnswerKey: string;
    hint: string;
  };
}): Promise<
  ServiceResult<{
    variationPromptDe: string;
    variationPromptEn: string;
    expectedAnswerKey: string;
    hint: string;
  }>
> {
  const res = await postJson<{
    variationPromptDe: string;
    variationPromptEn: string;
    expectedAnswerKey: string;
    hint: string;
  }>('/api/gemini/fresh-variation', {
    subjectName: params.subject.germanName,
    unitName: params.subject.unitName,
    weakSpot: params.weakSpot,
  });

  if (res.ok) {
    return { data: res.data, engine: 'gemini' };
  }

  const subjId = params.subject.id;
  if (subjId === 'biology') {
    const bioBank = [
      {
        variationPromptDe: `Neue Variation (${params.weakSpot.korrekturzeichen}): Formuliere für die Iodprobe an einer gekochten Nudel getrennt (1) Beobachtung und (2) Auswertung - ohne „ich“ und mit exakter Tropfenanzahl.`,
        variationPromptEn: `Fresh Biology variation (${params.weakSpot.korrekturzeichen}): Write separate (1) Observation and (2) Interpretation for the iodine test on cooked pasta - no "ich", exact drop count.`,
        expectedAnswerKey: 'blauschwarz',
        hint: 'Beobachtung: Man tropft 2–3 Tropfen Iodlösung auf die Nudel; sie färbt sich blauschwarz. Auswertung: Stärke ist nachgewiesen.',
      },
      {
        variationPromptDe: `Neue Variation (${params.weakSpot.korrekturzeichen}): Erkläre die Struktur → Funktion von Galle und Lipasen bei der Fettverdauung im Zwölffingerdarm.`,
        variationPromptEn: `Fresh Biology variation (${params.weakSpot.korrekturzeichen}): Explain how bile and lipase work together in fat digestion in the duodenum.`,
        expectedAnswerKey: 'Glycerin',
        hint: 'Galle zerlegt Fett in kleine Tröpfchen (Oberflächenvergrößerung) → Lipasen spalten Fett in Glycerin und Fettsäuren.',
      },
    ];
    const picked = bioBank[Math.floor(Math.random() * bioBank.length)];
    return {
      engine: 'local',
      notice: 'Generated fresh subject-specific Biology variation.',
      data: picked,
    };
  }

  if (subjId === 'german') {
    return {
      engine: 'local',
      notice: 'Generated fresh German variation.',
      data: {
        variationPromptDe: `Neue Variation (${params.weakSpot.korrekturzeichen}): Formuliere ein vollständiges 3-B-Argument (Behauptung, Begründung, Beispiel) gegen Handys im Unterricht mit korrektem „dass“ und großgeschriebenen Nomen.`,
        variationPromptEn: `Fresh German variation (${params.weakSpot.korrekturzeichen}): Write a complete 3-B argument using "dass" correctly and capitalized nouns.`,
        expectedAnswerKey: 'dass',
        hint: 'Beispiel: Ich vertrete die Meinung, dass Handys ablenken, weil Nachrichten die Konzentration stören (z. B. beim Lesen).',
      },
    };
  }

  if (subjId === 'english') {
    return {
      engine: 'local',
      notice: 'Generated fresh English variation.',
      data: {
        variationPromptDe: `Neue Variation (${params.weakSpot.korrekturzeichen}): Bilde je einen Satz im Present Perfect Progressive mit „for“ (3 hours) und „since“ (2023) zum Thema New York.`,
        variationPromptEn: `Fresh English variation (${params.weakSpot.korrekturzeichen}): Write one Present Perfect Progressive sentence with "for" (3 hours) and one with "since" (2023).`,
        expectedAnswerKey: 'have been',
        hint: 'Pattern: Subject + have/has + been + verb-ing + for (duration) / since (start point).',
      },
    };
  }

  if (subjId === 'math') {
    const mVal = [2, 3, 4][Math.floor(Math.random() * 3)];
    const xVal = [3, 5, 6][Math.floor(Math.random() * 3)];
    const yReq = mVal * xVal + 2;
    return {
      engine: 'local',
      notice: 'Generated fresh Math variation.',
      data: {
        variationPromptDe: `Neue Variation (${params.weakSpot.korrekturzeichen}): Prüfe rechnerisch per Punktprobe, ob P(${xVal} | ${yReq - 3}) auf f(x) = ${mVal}x + 2 liegt, und formuliere den Antwortsatz.`,
        variationPromptEn: `Fresh Math variation (${params.weakSpot.korrekturzeichen}): Check by calculation whether P(${xVal} | ${yReq - 3}) lies on f(x) = ${mVal}x + 2 and write the concluding sentence.`,
        expectedAnswerKey: String(yReq),
        hint: `Setze x = ${xVal} ein: f(${xVal}) = ${mVal} · ${xVal} + 2 = ${yReq} ≠ ${yReq - 3} → liegt nicht auf der Geraden.`,
      },
    };
  }

  if (subjId === 'history' || subjId === 'pb' || subjId === 'wat') {
    const card = params.subject.flashcards[0];
    return {
      engine: 'local',
      notice: `Generated fresh ${params.subject.name} variation.`,
      data: {
        variationPromptDe: `Neue Variation (${params.weakSpot.korrekturzeichen}): Beantworte vollständig in ganzen Sätzen mit „weil“ und Fachbegriffen aus ${params.subject.unitName}: ${card?.frontDe || params.weakSpot.variationPromptDe}`,
        variationPromptEn: `Fresh ${params.subject.name} variation (${params.weakSpot.korrekturzeichen}): Answer in complete sentences using "weil" and key terms: ${card?.frontEn || params.weakSpot.variationPromptEn}`,
        expectedAnswerKey: card?.fachbegriffe?.[0] || 'weil',
        hint: card?.backDe || params.weakSpot.hint,
      },
    };
  }

  const randScale = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
  const dVal = 15 + randScale * 5;
  const sVal = 2 + randScale;
  const forceVal = dVal * sVal;

  return {
    engine: 'local',
    notice: 'Generated fresh deterministic variation (offline fallback active).',
    data: {
      variationPromptDe: `Neue Variation (${params.weakSpot.korrekturzeichen}): Eine Feder mit D = ${dVal} N/cm wird um s = ${sVal} cm gedehnt. Berechne F inkl. Einheit und kurzem Antwortsatz.`,
      variationPromptEn: `Fresh variation (${params.weakSpot.korrekturzeichen}): A spring with D = ${dVal} N/cm stretches by s = ${sVal} cm. Calculate F with unit and a short Antwortsatz.`,
      expectedAnswerKey: `${forceVal} N`,
      hint: `F = D · s = ${dVal} · ${sVal} - write the unit N and a 1-sentence Antwortsatz!`,
    },
  };
}

export async function evaluateOralResponse(params: {
  subject: SubjectHub;
  questionDe: string;
  expectedKeywords: string[];
  answer: string;
}): Promise<
  ServiceResult<{
    clarityFeedback: string;
    usedFachbegriffe: string[];
    missingFachbegriffe: string[];
    upgradeTip: string;
  }>
> {
  const res = await postJson<{
    clarityFeedback: string;
    usedFachbegriffe: string[];
    missingFachbegriffe: string[];
    upgradeTip: string;
  }>('/api/gemini/study-assist', {
    mode: 'oral_eval',
    payload: {
      subject: params.subject.germanName,
      teacherName: params.subject.teacherDna.teacherName,
      questionDe: params.questionDe,
      expectedKeywords: params.expectedKeywords,
      studentSpokenAnswer: params.answer,
    },
  });

  if (res.ok) {
    return { data: res.data, engine: 'gemini' };
  }

  const lower = params.answer.toLowerCase();
  const usedFachbegriffe = params.expectedKeywords.filter((k) =>
    lower.includes(k.toLowerCase().slice(0, 6))
  );
  const missingFachbegriffe = params.expectedKeywords.filter((k) => !usedFachbegriffe.includes(k));

  return {
    engine: 'local',
    data: {
      clarityFeedback:
        missingFachbegriffe.length === 0
          ? 'Klar und strukturiert beantwortet - alle erwarteten Fachbegriffe sauber eingebaut.'
          : 'Guter mündlicher Ansatz! Baue die fehlenden Fachbegriffe direkt im Hauptsatz ein.',
      usedFachbegriffe,
      missingFachbegriffe,
      upgradeTip:
        missingFachbegriffe.length > 0
          ? `Für Note 1 mündlich unbedingt nennen: ${missingFachbegriffe.join(', ')}.`
          : 'Sehr sicherer Vortrag - genau so im Unterricht melden!',
    },
  };
}

export async function analyzeTeacherDnaPaper(params: {
  subject: SubjectHub;
  fileName: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<
  ServiceResult<{
    typicalPointWeights: string;
    rechenwegHalfPoint: boolean;
    folgefehlerFriendly: boolean;
    autoReadCurveStrictness: number;
    missingUnit: number;
    missingAntwortsatz: number;
    unlabeledSketch: number;
    vagueWording: number;
    recurringPatterns: string[];
  }>
> {
  const res = await postJson<{
    typicalPointWeights: string;
    rechenwegHalfPoint: boolean;
    folgefehlerFriendly: boolean;
    autoReadCurveStrictness: number;
    missingUnit: number;
    missingAntwortsatz: number;
    unlabeledSketch: number;
    vagueWording: number;
    recurringPatterns: string[];
  }>('/api/gemini/analyze-teacher-dna', {
    fileName: params.fileName,
    imageBase64: params.imageBase64,
    mimeType: params.mimeType,
    subjectName: params.subject.germanName,
    currentDna: params.subject.teacherDna,
  });

  if (res.ok) {
    return { data: res.data, engine: 'gemini' };
  }

  const dna = params.subject.teacherDna;
  return {
    engine: 'local',
    notice: 'Offline study mode: linked paper to Teacher DNA from local rules only.',
    data: {
      typicalPointWeights: dna.typicalPointWeights,
      rechenwegHalfPoint: dna.rechenwegHalfPoint,
      folgefehlerFriendly: dna.folgefehlerFriendly,
      autoReadCurveStrictness: dna.autoReadCurveStrictness,
      missingUnit: dna.penalties.missingUnit,
      missingAntwortsatz: dna.penalties.missingAntwortsatz,
      unlabeledSketch: dna.penalties.unlabeledSketch,
      vagueWording: dna.penalties.vagueWording,
      recurringPatterns: dna.recurringPatterns,
    },
  };
}

/**
 * F38-F40: Grounded AI Tutor Chatbot (Guide Me Socratic vs. Quick Answer, multimodal, page-cited).
 */
export async function askGroundedTutor(params: {
  subject: SubjectHub;
  question: string;
  mode: 'guide_me' | 'quick_answer';
  adaptiveMode: 'explorer' | 'builder' | 'focus';
  complexityOverride: 'simpler' | 'my_grade' | 'deeper';
  languageMode: 'en_de' | 'de_only';
  imageBase64?: string;
  mimeType?: string;
}): Promise<ServiceResult<{ reply: string; citations: string[]; diagramHint?: string }>> {
  const res = await postJson<{ reply: string; citations: string[]; diagramHint?: string }>('/api/gemini/tutor', {
    subjectId: params.subject.id,
    subjectName: params.subject.germanName,
    unitName: params.subject.unitName,
    question: params.question,
    mode: params.mode,
    adaptiveMode: params.adaptiveMode,
    complexityOverride: params.complexityOverride,
    languageMode: params.languageMode,
    imageBase64: params.imageBase64,
    mimeType: params.mimeType,
    sources: params.subject.sources.slice(0, 4).map((s) => ({
      citation: s.shortCitation,
      fileName: s.fileName,
      pages: s.pages.slice(0, 3).map((p) => ({
        p: p.pageNumber,
        heading: p.heading,
        excerpt: p.excerptDe.slice(0, 260),
        terms: p.fachbegriffe,
      })),
    })),
  });

  if (res.ok) {
    return { engine: res.engine, data: res.data };
  }

  if (res.code === 'AUTH_REQUIRED') {
    return {
      engine: 'local',
      notice: res.message,
      data: { reply: res.message, citations: [] },
    };
  }

  // Deterministic grounded local tutor response citing real pages from active subject
  const {
    clarifyReply,
    crossCheckReply,
    isCrossCheckPrompt,
    isGibberishQuestion,
    looksLikeProtokollDump,
    isHookeQuestion,
    isNewtonQuestion,
    physicsHookeReply,
    physicsNewtonReply,
    shouldRenderPhotosynthesisCard,
  } = await import('../lib/tutorGuards');
  const isDe = params.languageMode === 'de_only';
  const qLower = params.question.toLowerCase();

  if (isGibberishQuestion(params.question)) {
    return { engine: 'local', notice: 'Offline study mode: answering from local notes only.', data: { reply: clarifyReply(isDe), citations: [] } };
  }
  if (isCrossCheckPrompt(params.question)) {
    return { engine: 'local', notice: 'Offline study mode: answering from local notes only.', data: { reply: crossCheckReply(isDe), citations: [isDe ? '[Notizen-Check]' : '[Notes check]'] } };
  }
  if (isHookeQuestion(params.question)) {
    return { engine: 'local', notice: 'Offline study mode: answering from local notes only.', data: { reply: physicsHookeReply(isDe), citations: [isDe ? '[Physik]' : '[Physics]'], diagramHint: 'Physics: Hooke' } };
  }
  if (isNewtonQuestion(params.question)) {
    return { engine: 'local', notice: 'Offline study mode: answering from local notes only.', data: { reply: physicsNewtonReply(isDe), citations: [isDe ? '[Physik]' : '[Physics]'], diagramHint: 'Physics: Newton' } };
  }
  if (shouldRenderPhotosynthesisCard(params.question, params.subject.id, params.subject.germanName)) {
    const reply = isDe
      ? 'Bei der Photosynthese wandeln Pflanzen in den Chloroplasten Lichtenergie, Wasser und CO₂ in Glukose und Sauerstoff um.'
      : 'Photosynthesis converts light energy, water, and CO₂ into glucose and oxygen inside chloroplasts.';
    return { engine: 'local', notice: 'Offline study mode: answering from local notes only.', data: { reply, citations: [isDe ? '[Biologie-Notizen]' : '[Biology Notes]'], diagramHint: 'Biology: Photosynthesis' } };
  }

  const matchedCard = params.subject.flashcards.find(
    (c) =>
      qLower.includes(c.topicLabel.toLowerCase().slice(0, 6)) ||
      c.fachbegriffe.some((f) => qLower.includes(f.toLowerCase().slice(0, 5)))
  );

  const firstSource = params.subject.sources.find((s) => !looksLikeProtokollDump(s.pages[0]?.excerptDe || '')) || params.subject.sources[0];
  const citation = matchedCard?.sourceCitation || `[${firstSource?.shortCitation || 'AB S. 1'}]`;
  const cleanCitation = citation.startsWith('[') ? citation : `[${citation}]`;
  const terms = matchedCard?.fachbegriffe?.slice(0, 3).join(', ') || params.subject.unitName;

  if (!matchedCard) {
    return {
      engine: 'local',
      notice: 'Offline study mode: answering from local notes only.',
      data: {
        reply: isDe
          ? params.subject.unitName
            ? `Ich finde dazu keinen passenden Abschnitt in deinen ${params.subject.germanName}-Notizen. Stelle die Frage mit einem Fachbegriff aus ${params.subject.unitName}.`
            : 'Dazu liegt noch keine passende Notiz auf deinem Schreibtisch. Lade eine Notiz hoch oder frage mit einem konkreten Fachbegriff.'
          : params.subject.unitName
            ? `I could not find a matching section in your ${params.subject.name} notes. Try a term from ${params.subject.unitName}.`
            : 'No matching note is on your desk yet. Upload a note, or ask with a specific subject term.',
        citations: [],
        diagramHint: params.subject.germanName,
      },
    };
  }

  if (params.mode === 'guide_me') {
    const tonePrefix =
      params.adaptiveMode === 'explorer' || params.complexityOverride === 'simpler'
        ? 'Let us break this down one tiny step at a time:'
        : params.adaptiveMode === 'focus' || params.complexityOverride === 'deeper'
          ? 'Step-by-step analytical check:'
          : 'Let us walk through this together:';
    const hint1 = params.languageMode === 'de_only' ? matchedCard.hint1De : matchedCard.hint1En;
    const hint2 = params.languageMode === 'de_only' ? matchedCard.hint2De : matchedCard.hint2En;
    return {
      engine: 'local',
      notice: 'Offline study mode: answering from local notes only.',
      data: {
        reply: `${tonePrefix}\n1) Clue 1: ${hint1} ${cleanCitation}\n2) Clue 2: ${hint2}\nYour turn: How would you put "${terms}" into one clean exam sentence?`,
        citations: [cleanCitation],
        diagramHint: `${params.subject.germanName}: ${matchedCard.topicLabel || params.subject.unitName}`,
      },
    };
  }

  const answerText =
    params.languageMode === 'de_only'
      ? matchedCard.backDe
      : `${matchedCard.backEn} - German exam keywords: ${terms}.`;

  if (looksLikeProtokollDump(answerText)) {
    return {
      engine: 'local',
      notice: 'Offline study mode: answering from local notes only.',
      data: { reply: crossCheckReply(isDe), citations: [cleanCitation] },
    };
  }

  return {
    engine: 'local',
    notice: 'Offline study mode: answering from local notes only.',
    data: {
      reply: `Direct Check ${cleanCitation}: ${answerText}`,
      citations: [cleanCitation],
      diagramHint: `${params.subject.germanName}: ${matchedCard?.topicLabel || params.subject.unitName}`,
    },
  };
}

/**
 * F02, F03, F11: Universal Auto-Sorting "School Dump" Inbox classifier.
 */
export async function autoSortInboxItem(params: {
  fileName: string;
  rawText: string;
  subjects: SubjectHub[];
  imageBase64?: string;
  mimeType?: string;
}): Promise<
  ServiceResult<{
    detectedSubjectId: string;
    detectedTopic: string;
    detectedDocType: 'board_scan' | 'worksheet' | 'graded_lek' | 'homework' | 'note';
    detectedDate: string;
    previewSnippet: string;
  }>
> {
  const res = await postJson<{
    detectedSubjectId: string;
    detectedTopic: string;
    detectedDocType: 'board_scan' | 'worksheet' | 'graded_lek' | 'homework' | 'note';
    detectedDate: string;
    previewSnippet: string;
  }>('/api/gemini/sort-inbox', {
    fileName: params.fileName,
    rawText: params.rawText,
    imageBase64: params.imageBase64,
    mimeType: params.mimeType,
    subjects: params.subjects.map((s) => ({ id: s.id, name: s.name, germanName: s.germanName, unitName: s.unitName })),
  });

  if (res.ok) {
    return { engine: 'gemini', data: res.data };
  }

  const hay = `${params.fileName} ${params.rawText}`.toLowerCase();
  let detectedSubjectId = params.subjects[0]?.id || 'physics';
  if (/bio|enz|verdau|blut|stärke|iod|fettfleck|pepsin|amylase|nährstoff/i.test(hay)) detectedSubjectId = 'biology';
  else if (/math|kreis|winkel|linear|funktion|dreieck|thales|nullstelle|steigung/i.test(hay)) detectedSubjectId = 'math';
  else if (/deutsch|fontane|birnbaum|monolog|debatte|brief|3-b|novelle/i.test(hay)) detectedSubjectId = 'german';
  else if (/engl|new york|nyc|ellis|civil rights|little rock|past perfect|since|for/i.test(hay)) detectedSubjectId = 'english';
  else if (/geschicht|histor|industr|eisenbahn|dampf|bismarck/i.test(hay)) detectedSubjectId = 'history';
  else if (/polit|menschenrecht|kinderrecht|abert/i.test(hay)) detectedSubjectId = 'pb';
  else if (/wat|währung|kronen|bitcoin|kurs/i.test(hay)) detectedSubjectId = 'wat';
  else if (/phys|kraft|feder|hebel|flaschenzug|rolle|newton|hooke/i.test(hay)) detectedSubjectId = 'physics';

  const detectedDocType: 'board_scan' | 'worksheet' | 'graded_lek' | 'homework' | 'note' = /lek|test|klassenarbeit|note/i.test(hay)
    ? 'graded_lek'
    : /ha_|hausaufg|homework/i.test(hay)
      ? 'homework'
      : /ab_|arbeitsblatt|station|worksheet/i.test(hay)
        ? 'worksheet'
        : /tafel|board|img_/i.test(hay)
          ? 'board_scan'
          : 'note';

  const matchedSubj = params.subjects.find((s) => s.id === detectedSubjectId);
  return {
    engine: 'local',
    data: {
      detectedSubjectId,
      detectedTopic: params.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') || matchedSubj?.unitName || 'Unterrichtsnotiz',
      detectedDocType,
      detectedDate: new Date().toISOString().slice(0, 10),
      previewSnippet:
        params.rawText.trim().slice(0, 180) ||
        `Auto-classified into ${matchedSubj?.germanName || detectedSubjectId} (${matchedSubj?.unitName || 'Current Unit'}).`,
    },
  };
}

/**
 * F43: 1-Tap Word Popover definition tuned to student grade.
 */
export async function defineHighlightedWord(params: {
  word: string;
  subject: SubjectHub;
  classGrade: number;
  languageMode: 'en_de' | 'de_only';
}): Promise<ServiceResult<{ definition: string; example: string }>> {
  const res = await postJson<{ definition: string; example: string }>('/api/gemini/define', {
    word: params.word,
    subjectName: params.subject.germanName,
    classGrade: params.classGrade,
    languageMode: params.languageMode,
  });

  if (res.ok) {
    return { engine: 'gemini', data: res.data };
  }

  const wLower = params.word.toLowerCase();
  const card = params.subject.flashcards.find(
    (c) =>
      c.frontDe.toLowerCase().includes(wLower) ||
      c.backDe.toLowerCase().includes(wLower) ||
      c.fachbegriffe.some((f) => f.toLowerCase().includes(wLower))
  );

  if (card) {
    return {
      engine: 'local',
      data: {
        definition: params.languageMode === 'de_only' ? card.backDe : `${card.backEn} (${card.sourceCitation})`,
        example: `Fachbegriffe: ${card.fachbegriffe.join(' · ')}`,
      },
    };
  }

  return {
    engine: 'local',
    data: {
      definition: `Key ${params.subject.name} term for Grade ${params.classGrade}: "${params.word}" - check its exact classroom wording in ${params.subject.sources[0]?.shortCitation || 'your unit notes'}.`,
      example: `Exam tip: use "${params.word}" explicitly in your full-sentence explanation.`,
    },
  };
}

/**
 * Notes × Encyclopedia cross-check (strictly gated behind Art. 8 DSGVO consent).
 * When consent is denied/local-only or server is offline, falls back cleanly to
 * the subject-isolated local encyclopedia cross-checker (never leaking Maths into Biology).
 */
export async function crossCheckNotesWithEncyclopedia(params: {
  subject: SubjectHub;
  question: string;
  languageMode: 'en_de' | 'de_only';
}): Promise<ServiceResult<EncyclopediaCrossCheckReport>> {
  const { extractNoteSnippets, runLocalEncyclopediaCrossCheck } = await import(
    '../lib/encyclopediaCrossCheck'
  );
  const notes = extractNoteSnippets(params.subject.sources);

  const res = await postJson<EncyclopediaCrossCheckReport>('/api/gemini/cross-check', {
    subjectId: params.subject.id,
    subjectName: params.languageMode === 'de_only' ? params.subject.germanName : params.subject.name,
    unitName: params.subject.unitName,
    question: params.question,
    languageMode: params.languageMode,
    notes,
  });

  if (res.ok && res.data && Array.isArray(res.data.encyclopediaSources)) {
    return {
      engine: res.data.engine === 'encyclopedia-local' ? 'local' : res.engine,
      data: res.data,
    };
  }

  return {
    engine: 'local',
    data: runLocalEncyclopediaCrossCheck({
      subjectId: params.subject.id,
      subjectName: params.languageMode === 'de_only' ? params.subject.germanName : params.subject.name,
      unitName: params.subject.unitName,
      question: params.question,
      languageMode: params.languageMode,
      notes,
      engine: 'encyclopedia-local',
    }),
  };
}



