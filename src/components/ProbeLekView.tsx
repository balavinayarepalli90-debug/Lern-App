import React, { useEffect, useState } from 'react';
import {
  Printer,
  Share2,
  Lock,
  Unlock,
  RotateCw,
  Upload,
  Check,
  AlertTriangle,
  FilePlus2,
  Wind,
  Zap,
  Clock,
  Layers,
  PenTool,
  X,
  Calculator,
  FileSpreadsheet,
  ClipboardCheck,
  ShieldCheck,
  Globe,
  BookOpen,
  ChevronDown,
} from 'lucide-react';
import type {
  CountryCode,
  GradingMark,
  LanguageMode,
  ProbeLEKExam,
  ProbeLEKTask,
  SubjectHub,
  UserProfile,
} from '../types/study';
import {
  OPERATOR_GUIDE,
  calculateExamSummary,
  computeCountryGrade,
  computeCrossSubjectHabits,
  formatGermanNumber,
  getPacingStatus,
  runCoherenceGate,
} from '../utils/gradingEngine';
import { generatePredictedProbeLek, gradeExamPages } from '../services/geminiService';
import { PencilCanvas } from './PencilCanvas';
import { MistakeReviewPanel } from './MistakeReviewPanel';
import { useLocalProfile } from '../hooks/useLocalProfile';
import { isEffectivelyEmptyAnswer } from '../lib/gradingGuard';
import { safeArray } from '../lib/safeArray';
import { getSubjectSchema } from '../data/subjectSchemas';
import { getProbeLekStrings, getStrictExamPlaceholder } from '../lib/i18n/probeLekDict';
import { StudyPal } from './study-pal/StudyPal';
import { useStudyPal } from '../context/StudyPalContext';
import { STUDY_PAL_META, getStudyPalGradeLine } from '../lib/studyPal';

interface ProbeLekViewProps {
  subject: SubjectHub;
  allSubjects: SubjectHub[];
  languageMode: LanguageMode;
  strictExamLocked: boolean;
  onSetStrictExamLocked: (locked: boolean) => void;
  onUpdateExam: (exam: ProbeLEKExam, addToArchive?: boolean) => void;
  userProfile?: UserProfile;
  onOpenMistakePodcast?: () => void;
  onAutoRebuildPlan?: (missedTopics: string[]) => void;
}

type ExamSubTab = 'red_pen_review' | 'strict_exam' | 'auto_stitcher';

interface StitchedPage {
  id: string;
  fileName: string;
  detectedPage: number;
  detectedAufgaben: string;
  rotationDeg: number;
  mappedAnswerSnippet: string;
  dataUrl?: string;
}

const COUNTRY_OPTIONS: { code: CountryCode; label: string; short: string }[] = [
  { code: 'DE', label: 'DE 1-6', short: 'DE' },
  { code: 'US', label: 'US A-F', short: 'US' },
  { code: 'UK', label: 'UK 9-1', short: 'UK' },
  { code: 'FR', label: 'FR 20-0', short: 'FR' },
  { code: 'CH', label: 'CH 6-1', short: 'CH' },
  { code: 'IN', label: 'IN A1-E', short: 'IN' },
];

/** Strip a leading operator from the prompt body and keep readable spacing. */
function promptBodyWithoutOperator(prompt: string, operator: string): string {
  const escaped = operator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stripped = prompt.replace(new RegExp(`^${escaped}\\s*`, 'i'), '').trim();
  return stripped.length > 0 ? stripped : prompt.trim();
}

function getDefaultStitchedPages(subject: SubjectHub): StitchedPage[] {
  const id = subject.id.toLowerCase();
  if (id === 'biology') {
    return [
      {
        id: 'pg-bio-2',
        fileName: 'IMG_Bio_Seite2_Sideways.jpg',
        detectedPage: 2,
        detectedAufgaben: 'Aufgabe 2b, 3',
        rotationDeg: 90,
        mappedAnswerSnippet:
          'Pepsin spaltet Eiweiße im sauren Magenmilieu; Galle emulgiert Fette in kleine Tröpfchen ...',
      },
      {
        id: 'pg-bio-1',
        fileName: 'IMG_Bio_Seite1.jpg',
        detectedPage: 1,
        detectedAufgaben: 'Aufgabe 1, 2a',
        rotationDeg: 0,
        mappedAnswerSnippet:
          'Kohlenhydrate -> Einfachzucker; Iodprobe färbt Stärke blauschwarz ...',
      },
      {
        id: 'pg-bio-3',
        fileName: 'IMG_Bio_Seite3_Rotated.jpg',
        detectedPage: 3,
        detectedAufgaben: 'Aufgabe 4 (Blut & Gerinnung)',
        rotationDeg: 180,
        mappedAnswerSnippet:
          'Rote Blutzellen enthalten Hämoglobin (ohne Zellkern); Fibrinnetz bildet den Schorf.',
      },
    ];
  }
  if (id === 'german') {
    return [
      {
        id: 'pg-de-2',
        fileName: 'IMG_Deutsch_Seite2_Sideways.jpg',
        detectedPage: 2,
        detectedAufgaben: 'Aufgabe 2 (3-B-Argument)',
        rotationDeg: 90,
        mappedAnswerSnippet:
          'Behauptung: Musik lenkt ab. Begründung: Gedanken bleiben beim Liedtext. Beispiel: ...',
      },
      {
        id: 'pg-de-1',
        fileName: 'IMG_Deutsch_Seite1.jpg',
        detectedPage: 1,
        detectedAufgaben: 'Aufgabe 1 (Unterm Birnbaum)',
        rotationDeg: 0,
        mappedAnswerSnippet: 'Auktorialer Erzähler (Z. 50–55); Birnbaum als Dingsymbol ...',
      },
      {
        id: 'pg-de-3',
        fileName: 'IMG_Deutsch_Seite3.jpg',
        detectedPage: 3,
        detectedAufgaben: 'Aufgabe 3 (Innerer Monolog)',
        rotationDeg: 180,
        mappedAnswerSnippet:
          'Ich-Form, Präsens: Hoffentlich finden sie nur den Soldaten unter dem Birnbaum ...',
      },
    ];
  }
  if (id === 'english') {
    return [
      {
        id: 'pg-en-2',
        fileName: 'IMG_English_Page2_Sideways.jpg',
        detectedPage: 2,
        detectedAufgaben: 'Task 2 (for / since)',
        rotationDeg: 90,
        mappedAnswerSnippet: 'She has been living in Queens since 2019 / for seven years ...',
      },
      {
        id: 'pg-en-1',
        fileName: 'IMG_English_Page1.jpg',
        detectedPage: 1,
        detectedAufgaben: 'Task 1 (Civil Rights)',
        rotationDeg: 0,
        mappedAnswerSnippet:
          'Little Rock Nine (1957, Central High School, Arkansas) - President Eisenhower sent troops ...',
      },
      {
        id: 'pg-en-3',
        fileName: 'IMG_English_Page3.jpg',
        detectedPage: 3,
        detectedAufgaben: 'Task 3 (Past Perfect)',
        rotationDeg: 180,
        mappedAnswerSnippet:
          'Before Ezra moved to Savannah, his family had lived in a small apartment.',
      },
    ];
  }
  if (id === 'math') {
    return [
      {
        id: 'pg-ma-2',
        fileName: 'IMG_Mathe_Seite2_Sideways.jpg',
        detectedPage: 2,
        detectedAufgaben: 'Aufgabe 2b, 3',
        rotationDeg: 90,
        mappedAnswerSnippet: 'h(t) = 15000 - 300t; h(16) = 10200 m; Nullstelle t = 50 min ...',
      },
      {
        id: 'pg-ma-1',
        fileName: 'IMG_Mathe_Seite1.jpg',
        detectedPage: 1,
        detectedAufgaben: 'Aufgabe 1, 2a',
        rotationDeg: 0,
        mappedAnswerSnippet: 'm = (y2 - y1)/(x2 - x1); Punktprobe P(8|5): 3,2 · 8 = 25,6 ≠ 5 ...',
      },
      {
        id: 'pg-ma-3',
        fileName: 'IMG_Mathe_Seite3.jpg',
        detectedPage: 3,
        detectedAufgaben: 'Aufgabe 4 (Kreis & Dreieck)',
        rotationDeg: 180,
        mappedAnswerSnippet: 'U = 2 · pi · r; Dreiecksungleichung a + b > c prüfen.',
      },
    ];
  }
  if (id === 'history' || id === 'politische_bildung') {
    return [
      {
        id: 'pg-hi-2',
        fileName: 'IMG_Seite2_Sideways.jpg',
        detectedPage: 2,
        detectedAufgaben: 'Aufgabe 2 (Analyse)',
        rotationDeg: 90,
        mappedAnswerSnippet: 'Quellenbeleg und Einordnung der Perspektive ...',
      },
      {
        id: 'pg-hi-1',
        fileName: 'IMG_Seite1.jpg',
        detectedPage: 1,
        detectedAufgaben: 'Aufgabe 1 (Darstellung)',
        rotationDeg: 0,
        mappedAnswerSnippet: 'Wichtige Ursachen, Daten und Fachbegriffe aus dem Unterricht ...',
      },
      {
        id: 'pg-hi-3',
        fileName: 'IMG_Seite3.jpg',
        detectedPage: 3,
        detectedAufgaben: 'Aufgabe 3 (Urteil)',
        rotationDeg: 180,
        mappedAnswerSnippet: 'Abwägendes Sach- und Werturteil mit Gegenargument.',
      },
    ];
  }
  return [
    {
      id: 'pg-b',
      fileName: 'IMG_4822_Sideways.jpg',
      detectedPage: 2,
      detectedAufgaben: 'Aufgabe 2b, 3a, 3b',
      rotationDeg: 90,
      mappedAnswerSnippet: 'F_G = 360 N, F_Zug = 90 N, l₂ = (45 · 40) / 60 = 28 cm ...',
    },
    {
      id: 'pg-a',
      fileName: 'IMG_4821_Page1.jpg',
      detectedPage: 1,
      detectedAufgaben: 'Aufgabe 1, 2a',
      rotationDeg: 0,
      mappedAnswerSnippet: 'Geg: D = 20 N/cm, s = 5 cm -> F = 20 · 5 = 100 ...',
    },
    {
      id: 'pg-c',
      fileName: 'IMG_4823_UpsideDown.jpg',
      detectedPage: 3,
      detectedAufgaben: 'Skizze / Nachtrag 3b',
      rotationDeg: 180,
      mappedAnswerSnippet: 'Da 28 cm > 25 cm reicht der Balken nicht aus.',
    },
  ];
}

function renderAnswerWithInlineRedPen(
  answer: string,
  marks: GradingMark[],
  selectedMarkId: string | undefined,
  onSelectMark: (mark: GradingMark) => void,
  getMarkTitle?: (mark: GradingMark) => string
): React.ReactNode {
  if (!answer) return null;
  const negativeMarks = marks.filter(
    (m) => m.penalty < 0 && m.targetSnippet && m.targetSnippet.trim().length > 1
  );
  if (negativeMarks.length === 0) return answer;

  type Span = { start: number; end: number; mark: GradingMark };
  const spans: Span[] = [];
  const lowerAnswer = answer.toLowerCase();

  for (const mark of negativeMarks) {
    const snippet = mark.targetSnippet!.trim();
    const idx = lowerAnswer.indexOf(snippet.toLowerCase());
    if (idx >= 0) {
      const end = idx + snippet.length;
      const overlaps = spans.some((s) => !(end <= s.start || idx >= s.end));
      if (!overlaps) {
        spans.push({ start: idx, end, mark });
      }
    }
  }

  if (spans.length === 0) return answer;
  spans.sort((a, b) => a.start - b.start);

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  spans.forEach((span, idx) => {
    if (span.start > cursor) {
      nodes.push(<React.Fragment key={`txt-${idx}`}>{answer.slice(cursor, span.start)}</React.Fragment>);
    }
    const isSelected = selectedMarkId === span.mark.id;
    nodes.push(
      <button
        key={`red-${span.mark.id}`}
        type="button"
        onClick={() => onSelectMark(span.mark)}
        title={
          getMarkTitle
            ? getMarkTitle(span.mark)
            : `${span.mark.korrekturzeichen} (${formatGermanNumber(span.mark.penalty)} P.)`
        }
        className={`red-pen-wavy inline font-semibold text-[#B4432E] px-0.5 rounded-sm transition-colors cursor-pointer ${
          isSelected ? 'bg-[#B4432E]/15' : 'hover:bg-[#B4432E]/10'
        }`}
      >
        {answer.slice(span.start, span.end)}
      </button>
    );
    cursor = span.end;
  });

  if (cursor < answer.length) {
    nodes.push(<React.Fragment key="txt-tail">{answer.slice(cursor)}</React.Fragment>);
  }

  return nodes;
}

export const ProbeLekView: React.FC<ProbeLekViewProps> = ({
  subject,
  allSubjects,
  languageMode,
  strictExamLocked,
  onSetStrictExamLocked,
  onUpdateExam,
  userProfile,
  onOpenMistakePodcast,
  onAutoRebuildPlan,
}) => {
  const { pal, calmMode } = useStudyPal();
  const palLang = languageMode === 'de_only' ? 'de' : 'en';
  const [miniQuizOpen, setMiniQuizOpen] = useState(false);
  const [miniQuizIdx, setMiniQuizIdx] = useState(0);
  const [miniQuizChoice, setMiniQuizChoice] = useState<number | null>(null);
  const t = getProbeLekStrings(languageMode);
  const exam = subject.activeExam;
  const examTasks = safeArray(exam.tasks);
  const { examNameDisplay } = useLocalProfile();
  const subjectSchema = getSubjectSchema(subject.id);
  const [subTab, setSubTab] = useState<ExamSubTab>(
    strictExamLocked ? 'strict_exam' : 'red_pen_review'
  );
  const [sheetViewMode, setSheetViewMode] = useState<'clean' | 'raw_photo'>('clean');
  const [selectedMark, setSelectedMark] = useState<{ taskId: string; mark: GradingMark } | null>(
    () => {
      const firstMark = safeArray(examTasks[0]?.marks)[0];
      return firstMark && examTasks[0] ? { taskId: examTasks[0].aufgabeId, mark: firstMark } : null;
    }
  );
  const [fixedMarkIds, setFixedMarkIds] = useState<Set<string>>(new Set());
  const [curveStrictness, setCurveStrictness] = useState<number>(exam.curveStrictness);
  const [activeCountry, setActiveCountry] = useState<CountryCode>(userProfile?.country ?? 'DE');
  const [cleanShareMode, setCleanShareMode] = useState(false);
  const [printPackMode, setPrintPackMode] = useState(false);
  const [showPencilForTask, setShowPencilForTask] = useState<string | null>(null);
  const [showRubricPreview, setShowRubricPreview] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [serviceNotice, setServiceNotice] = useState<string | null>(null);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [a4FrameOn, setA4FrameOn] = useState(false);
  const [allowFolgefehler, setAllowFolgefehler] = useState<boolean>(
    subject.teacherDna.folgefehlerFriendly ?? true
  );
  const [guardMessage, setGuardMessage] = useState<string | null>(null);
  const moreMenuRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreMenuOpen]);

  // Strict Exam Mode state
  const [showBreathReset, setShowBreathReset] = useState(false);
  const [breathSecondsLeft, setBreathSecondsLeft] = useState(30);
  const [showMomentumOpener, setShowMomentumOpener] = useState(false);
  const [momentumAnswered, setMomentumAnswered] = useState(false);
  const [examSecondsElapsed, setExamSecondsElapsed] = useState(0);
  const [activeTaskId, setActiveTaskId] = useState<string>(exam.tasks[0]?.aufgabeId ?? '1');
  const [taskSeconds, setTaskSeconds] = useState<Record<string, number>>({});
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const t of exam.tasks) map[t.aufgabeId] = t.studentAnswer;
    return map;
  });

  // Multi-Page Photo Auto-Stitcher state (subject-aware)
  const [stitchedPages, setStitchedPages] = useState<StitchedPage[]>(() =>
    getDefaultStitchedPages(subject)
  );
  const [stitchComplete, setStitchComplete] = useState(false);

  useEffect(() => {
    if (userProfile?.country) {
      setActiveCountry(userProfile.country);
    }
  }, [userProfile?.country]);

  useEffect(() => {
    setCurveStrictness(exam.curveStrictness);
    setFixedMarkIds(new Set());
    const firstMark = exam.tasks[0]?.marks[0];
    setSelectedMark(firstMark ? { taskId: exam.tasks[0].aufgabeId, mark: firstMark } : null);
    const map: Record<string, string> = {};
    for (const t of exam.tasks) map[t.aufgabeId] = t.studentAnswer;
    setDraftAnswers(map);
    setActiveTaskId(exam.tasks[0]?.aufgabeId ?? '1');
    setStitchedPages(getDefaultStitchedPages(subject));
    setStitchComplete(false);
  }, [exam.id, subject.id]);

  useEffect(() => {
    if (!showBreathReset) return;
    if (breathSecondsLeft <= 0) {
      setShowBreathReset(false);
      return;
    }
    const timer = window.setInterval(() => {
      setBreathSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [showBreathReset, breathSecondsLeft]);

  useEffect(() => {
    if (!strictExamLocked) return;
    const timer = window.setInterval(() => {
      setExamSecondsElapsed((s) => s + 1);
      setTaskSeconds((prev) => ({
        ...prev,
        [activeTaskId]: (prev[activeTaskId] ?? 0) + 1,
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [strictExamLocked, activeTaskId]);

  const liveExam: ProbeLEKExam = {
    ...exam,
    curveStrictness,
  };

  const baseSummary = calculateExamSummary(liveExam, curveStrictness);
  const simulatedSummary = calculateExamSummary(liveExam, curveStrictness, fixedMarkIds);
  const isAllUnanswered = baseSummary.answeredCount === 0;
  const isQualitativeSheet =
    !subjectSchema.hasNumericGrade || Boolean(exam.noOverallGradeEstimate);

  const countryOptions = {
    classGrade: userProfile?.classGrade ?? 8,
    useOberstufePoints: userProfile?.useOberstufePoints,
    useUkALevel: userProfile?.useUkALevel,
    customDeTable: exam.customCurveTable,
  };

  const baseCountryGrade = computeCountryGrade(
    baseSummary.totalAwarded,
    baseSummary.totalMax,
    activeCountry,
    curveStrictness,
    countryOptions
  );
  const simCountryGrade = computeCountryGrade(
    simulatedSummary.totalAwarded,
    simulatedSummary.totalMax,
    activeCountry,
    curveStrictness,
    countryOptions
  );

  const coherenceReports = examTasks.map((task) => runCoherenceGate(task, []));
  // Empty exams must never pass the Coherence Gate (Array#every on [] is true).
  const allCoherent =
    examTasks.length > 0 &&
    (exam.durationMinutes ?? 0) > 0 &&
    coherenceReports.every((r) => r.passed);

  const fixableDeductions = examTasks.flatMap((t) => {
    if (isEffectivelyEmptyAnswer(t.studentAnswer)) return [];
    return safeArray(t.marks)
      .filter((m) => m.penalty < 0)
      .map((m) => ({
        taskId: t.aufgabeId,
        mark: m,
      }));
  });

  const crossHabits = computeCrossSubjectHabits(allSubjects);
  const topHabitReminder =
    crossHabits[0]?.preExamReminder ?? t.habitReminderFallback;

  const toggleFixedMark = (markId: string) => {
    setFixedMarkIds((prev) => {
      const next = new Set(prev);
      if (next.has(markId)) next.delete(markId);
      else next.add(markId);
      return next;
    });
  };

  const handleToggleGradingMode = (mode: 'my_teacher' | 'standard') => {
    const nextCurve = mode === 'my_teacher' ? subject.teacherDna.autoReadCurveStrictness : 85;
    setCurveStrictness(nextCurve);
    onUpdateExam({
      ...exam,
      gradingMode: mode,
      curveStrictness: nextCurve,
    });
  };

  const handlePrint = (clean: boolean, pack = false) => {
    setCleanShareMode(clean);
    setPrintPackMode(pack);
    window.setTimeout(() => {
      window.print();
    }, 90);
  };

  const handleCleanSheet = () => {
    const emptyDrafts: Record<string, string> = {};
    const clearedTasks = exam.tasks.map((t) => {
      emptyDrafts[t.aufgabeId] = '';
      return { ...t, studentAnswer: '', marks: [], awardedPoints: 0 };
    });
    setDraftAnswers(emptyDrafts);
    setFixedMarkIds(new Set());
    setSelectedMark(null);
    setGuardMessage(null);
    setCleanShareMode(false);
    setSubTab('red_pen_review');
    onUpdateExam({ ...exam, status: 'blank', tasks: clearedTasks }, false);
  };

  const handleTestBlankGuard = async () => {
    const emptyDrafts: Record<string, string> = {};
    const clearedTasks = exam.tasks.map((t) => {
      emptyDrafts[t.aufgabeId] = '';
      return { ...t, studentAnswer: '', marks: [], awardedPoints: 0 };
    });
    setDraftAnswers(emptyDrafts);
    setFixedMarkIds(new Set());
    setCleanShareMode(false);
    setSubTab('red_pen_review');
    const result = await gradeExamPages({
      subject,
      tasks: clearedTasks,
      gradingMode: exam.gradingMode,
    });
    const gradedSummary = calculateExamSummary({ ...liveExam, tasks: result.data }, curveStrictness);
    const gradeRes = computeCountryGrade(
      gradedSummary.totalAwarded,
      gradedSummary.totalMax,
      activeCountry,
      curveStrictness,
      countryOptions
    );
    onUpdateExam({ ...exam, status: 'graded', tasks: result.data }, false);
    setGuardMessage(
      t.blankGuardTriggered(gradedSummary.totalMax.toFixed(1), gradeRes.label)
    );
  };

  const handleGenerateFreshExam = async () => {
    setBusyMessage(t.busyGenerating);
    setServiceNotice(null);
    try {
      const freshRes = await generatePredictedProbeLek(subject);
      const fresh = freshRes.data;
      onUpdateExam({
        ...fresh,
        studentName: userProfile?.name?.trim() || '',
        klasse: userProfile ? `Grade ${userProfile.classGrade}` : fresh.klasse,
      });
      setSubTab('strict_exam');
      setServiceNotice(t.noticeFreshExam);
    } catch {
      setServiceNotice(t.noticeLocalFallback);
    } finally {
      setBusyMessage(null);
    }
  };

  const handleStartStrictExam = () => {
    const tasks = liveExam.tasks ?? [];
    const minutes = liveExam.durationMinutes ?? 0;
    if (tasks.length === 0 || minutes <= 0) {
      setServiceNotice(t.strictExamNeedsTasks);
      return;
    }
    setExamSecondsElapsed(0);
    setTaskSeconds({});
    setSubTab('strict_exam');
    onSetStrictExamLocked(true);
  };

  const handleSubmitAndGradeExam = async () => {
    setBusyMessage(t.busyGrading);
    setServiceNotice(null);
    onSetStrictExamLocked(false);

    const examWithDrafts: ProbeLEKExam = {
      ...liveExam,
      tasks: liveExam.tasks.map((t) => ({
        ...t,
        studentAnswer: draftAnswers[t.aufgabeId] ?? t.studentAnswer,
      })),
    };

    try {
      const result = await gradeExamPages({
        subject: {
          ...subject,
          teacherDna: {
            ...subject.teacherDna,
            folgefehlerFriendly: allowFolgefehler,
          },
        },
        tasks: examWithDrafts.tasks,
        gradingMode: examWithDrafts.gradingMode,
      });
      onUpdateExam({ ...examWithDrafts, status: 'graded', tasks: result.data }, true);
      setSubTab('red_pen_review');
      setSheetViewMode('clean');
      if (result.notice) setServiceNotice(result.notice);
    } finally {
      setBusyMessage(null);
    }
  };

  const handleUploadPages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        setStitchedPages((prev) => [
          ...prev,
          {
            id: `pg-up-${Date.now()}-${idx}`,
            fileName: file.name,
            detectedPage: prev.length + 1,
            detectedAufgaben: `Aufgabe ${prev.length + 1}`,
            rotationDeg: idx % 2 === 0 ? 90 : 0,
            mappedAnswerSnippet: t.scannedPageReady(file.name),
            dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
          },
        ]);
        setStitchComplete(false);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAutoStitchOrder = () => {
    setStitchedPages((prev) =>
      [...prev]
        .map((p) => ({ ...p, rotationDeg: 0 }))
        .sort((a, b) => a.detectedPage - b.detectedPage)
    );
    setStitchComplete(true);
  };

  const handleMapStitchedToExam = async () => {
    handleAutoStitchOrder();
    const mappedDrafts = { ...draftAnswers };
    exam.tasks.forEach((task, idx) => {
      const page = stitchedPages[idx % stitchedPages.length];
      if (!mappedDrafts[task.aufgabeId]?.trim() && page) {
        mappedDrafts[task.aufgabeId] = page.mappedAnswerSnippet;
      }
    });
    setDraftAnswers(mappedDrafts);
    await handleSubmitAndGradeExam();
  };

  const currentTaskObj =
    exam.tasks.find((t) => t.aufgabeId === activeTaskId) ?? exam.tasks[0];
  const pacingStatus = currentTaskObj
    ? getPacingStatus(
        currentTaskObj,
        baseSummary.totalMax,
        exam.durationMinutes,
        taskSeconds[currentTaskObj.aufgabeId] ?? 0
      )
    : { budgetSeconds: 300, overBudget: false, message: null };

  const remainingSeconds = Math.max(0, exam.durationMinutes * 60 - examSecondsElapsed);
  const formatClock = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const masteredSampleCard =
    subject.flashcards.find((c) => c.mastery === 'exam_ready' || c.mastery === 'solid') ??
    subject.flashcards[0];

  const breathPhase =
    breathSecondsLeft % 10 >= 6
      ? t.breathIn
      : breathSecondsLeft % 10 >= 4
      ? t.breathHold
      : t.breathOut;

  const renderTaskToolBadges = (task: ProbeLEKTask) => {
    if (!task.toolsAllowed) return null;
    return (
      <div className="flex flex-wrap items-center gap-1.5 mt-1">
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono ${
            task.toolsAllowed.calculator
              ? 'border-[#3A5F4C]/35 text-[#3A5F4C] bg-[#3A5F4C]/5'
              : 'border-[#EAE2D8] text-[#6B655F] line-through'
          }`}
        >
          <Calculator className="w-2.5 h-2.5" />
          <span>{task.toolsAllowed.calculator ? 'Taschenrechner OK' : 'Kein TR'}</span>
        </span>
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono ${
            task.toolsAllowed.formulaSheet
              ? 'border-[#3A5F4C]/35 text-[#3A5F4C] bg-[#3A5F4C]/5'
              : 'border-[#EAE2D8] text-[#6B655F] line-through'
          }`}
        >
          <FileSpreadsheet className="w-2.5 h-2.5" />
          <span>{task.toolsAllowed.formulaSheet ? 'Formelsammlung OK' : 'Ohne Formelsammlung'}</span>
        </span>
      </div>
    );
  };

  return (
    <div className="probe-lek-root max-w-6xl mx-auto space-y-5 animate-page-enter py-4">
      {/* Top World B Toolbar: grading modes stay on a dedicated row so they never collide with sheet chrome */}
      <div className="toolbar no-print probe-lek-toolbar rounded-[12px] border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              handleToggleGradingMode('my_teacher');
              setSubTab('red_pen_review');
            }}
            className={`lh-btn sm ${exam.gradingMode === 'my_teacher' ? 'primary' : ''}`}
          >
            {t.myTeacher}
          </button>
          <button
            type="button"
            onClick={() => {
              handleToggleGradingMode('standard');
              setSubTab('red_pen_review');
            }}
            className={`lh-btn sm ${exam.gradingMode === 'standard' ? 'primary' : ''}`}
          >
            {t.standard}
          </button>
          <button
            type="button"
            disabled={strictExamLocked}
            onClick={handleCleanSheet}
            className="lh-btn sm"
          >
            {t.cleanSheet}
          </button>
          <div className="relative ml-auto" ref={moreMenuRef}>
            <button
              type="button"
              aria-expanded={moreMenuOpen}
              aria-haspopup="menu"
              onClick={() => setMoreMenuOpen((open) => !open)}
              className="lh-btn sm"
            >
              <span>{t.moreActions}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

          {moreMenuOpen && (
            <div className="drop-menu" role="menu" aria-label={t.moreActionsMenuLabel}>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setA4FrameOn((v) => !v);
                  setMoreMenuOpen(false);
                }}
              >
                {a4FrameOn ? t.a4FrameOn : t.a4FrameToggle}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreMenuOpen(false);
                  handlePrint(false, false);
                }}
              >
                {t.printRealA4}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreMenuOpen(false);
                  void handleTestBlankGuard();
                }}
              >
                {t.testBlankGuard}
              </button>
              <div className="my-1 border-t" style={{ borderColor: 'var(--border)' }} />
              <button
                type="button"
                role="menuitem"
                disabled={strictExamLocked || Boolean(busyMessage)}
                onClick={() => {
                  setMoreMenuOpen(false);
                  void handleGenerateFreshExam();
                }}
              >
                {t.generateNewProbeLek}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSubTab('strict_exam');
                  setMoreMenuOpen(false);
                }}
              >
                {t.strictExamTimerLock}
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={strictExamLocked}
                onClick={() => {
                  setSubTab('auto_stitcher');
                  setMoreMenuOpen(false);
                }}
              >
                {t.photoAutoStitcher}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreMenuOpen(false);
                  handlePrint(true, false);
                }}
              >
                {t.cleanSharePrint}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreMenuOpen(false);
                  handlePrint(true, true);
                }}
              >
                {t.printCompletePack}
              </button>
            </div>
          )}
          </div>
        </div>
      </div>

      {guardMessage && (
        <div
          role="status"
          data-testid="blank-guard-notice"
          className="no-print rounded-md border px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-2"
          style={{
            borderColor: 'var(--red)',
            background: 'var(--red-soft)',
            color: 'var(--red)',
          }}
        >
          <span>{guardMessage}</span>
          <button
            type="button"
            data-compact-target="true"
            onClick={() => setGuardMessage(null)}
            className="mini-act"
            style={{ color: 'var(--red)' }}
          >
            {t.dismiss}
          </button>
        </div>
      )}

      {busyMessage && (
        <div className="no-print rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] px-4 py-2.5 text-xs text-[#292524] dark:text-[#FFF8F0] flex items-center gap-2">
          <FilePlus2 className="w-3.5 h-3.5 text-[#B4432E] dark:text-[#E05252]" />
          <span>{busyMessage}</span>
        </div>
      )}

      {serviceNotice && !busyMessage && (
        <div className="no-print rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#332F2D] px-4 py-2 text-xs text-[#6B655F] dark:text-[#C8BFB5] flex items-center justify-between">
          <span>{serviceNotice}</span>
          <button
            type="button"
            onClick={() => setServiceNotice(null)}
            className="text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* SUB-TAB 1: WORLD B RED-PEN GRADED EXAM PAPER + COUNTRY GRADE CARD + SIMULATOR + MISTAKE REVIEW */}
      {subTab === 'red_pen_review' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: WORLD B EXAM PAPER SHEET */}
            <div className="lg:col-span-8 space-y-3">
              <div className="no-print probe-lek-sheet-chrome space-y-2">
                <div
                  className="probe-lek-sheet-toggle flex flex-wrap gap-1 rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-1 text-xs"
                  role="group"
                  aria-label={t.sheetViewAria}
                >
                  <button
                    type="button"
                    onClick={() => setSheetViewMode('clean')}
                    className={`px-3 py-1.5 rounded font-medium shrink-0 ${
                      sheetViewMode === 'clean'
                        ? 'bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524]'
                        : 'text-[#6B655F] dark:text-[#C8BFB5]'
                    }`}
                  >
                    {t.cleanMarkedSheet}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetViewMode('raw_photo')}
                    className={`px-3 py-1.5 rounded font-medium shrink-0 ${
                      sheetViewMode === 'raw_photo'
                        ? 'bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524]'
                        : 'text-[#6B655F] dark:text-[#C8BFB5]'
                    }`}
                  >
                    {t.rawPhotoPins}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <span
                    title={t.coherenceGateTitle}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono shrink-0 ${
                      allCoherent
                        ? 'border-[#3A5F4C]/35 text-[#3A5F4C] dark:text-[#86C79C] bg-[#3A5F4C]/5'
                        : 'border-[#8B6D38]/40 text-[#8B6D38] dark:text-[#E2B866]'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>{allCoherent ? t.coherenceGateOk : t.reviewVariation}</span>
                  </span>
                  <span className="text-[#6B655F] dark:text-[#C8BFB5] min-w-0">
                    {t.clickRedMarkHint}
                  </span>
                </div>
              </div>

              {!cleanShareMode && !calmMode && (() => {
                const missedTask = examTasks.find((tk) => safeArray(tk.marks).length > 0) ?? examTasks[0];
                const missedTopic = missedTask?.aufgabeId || subject.germanName || subject.name;
                const miniQuestions = [
                  {
                    q: palLang === 'de'
                      ? `Was ist der erste Schritt bei "${missedTopic}"?`
                      : `What is the first step for "${missedTopic}"?`,
                    opts: palLang === 'de'
                      ? ['Gegebene Größen & Operator zuerst klären', 'Sofort ohne Einheiten rechnen', 'Aufgabe überspringen']
                      : ['Clarify given values and operator first', 'Calculate immediately without units', 'Skip the task'],
                    correct: 0,
                  },
                  {
                    q: palLang === 'de'
                      ? `Wie vermeidest du typische Punktabzüge bei "${missedTopic}"?`
                      : `How do you avoid common point deductions on "${missedTopic}"?`,
                    opts: palLang === 'de'
                      ? ['Nur Endzahl hinschreiben', 'Jeden Rechen- oder Begründungsschritt kurz notieren', 'Antwort verkürzen']
                      : ['Write only the final number', 'Show each short step and reasoning clearly', 'Shorten the explanation'],
                    correct: 1,
                  },
                  {
                    q: palLang === 'de'
                      ? `Kurzcheck vor Abgabe bei "${missedTopic}":`
                      : `Quick check before handing in "${missedTopic}":`,
                    opts: palLang === 'de'
                      ? ['Einheiten, Vorzeichen und Operator prüfen', 'Direkt zuklappen', 'Alles neu schreiben']
                      : ['Check units, signs, and operator requirement', 'Close the paper immediately', 'Rewrite everything'],
                    correct: 0,
                  },
                ];
                const activeMq = miniQuestions[miniQuizIdx % miniQuestions.length]!;
                return (
                  <div className="no-print mb-3.5">
                    <div className="pal-probe-banner" style={{ marginBottom: 0 }} role="status" aria-live="polite">
                      <div className="pal-probe-banner-left">
                        <StudyPal
                          pose={
                            !isAllUnanswered && baseSummary.totalMax > 0 && (baseSummary.totalAwarded / baseSummary.totalMax) * 100 >= 85
                              ? 'celebrating'
                              : 'grading'
                          }
                          size={52}
                          variant="svg"
                          decorative
                        />
                        <div>
                          <div className="font-mono text-[11px] uppercase tracking-wider text-[#F06449] font-semibold">
                            {STUDY_PAL_META[pal].name} · {palLang === 'de' ? 'Probe-LEK Rückblick' : 'Probe-LEK Review'}
                          </div>
                          <p className="text-sm text-[#292524] dark:text-[#FFF8F0] m-0">
                            {getStudyPalGradeLine(
                              pal,
                              palLang,
                              isAllUnanswered || baseSummary.totalMax <= 0
                                ? 0
                                : (baseSummary.totalAwarded / baseSummary.totalMax) * 100
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#F06449] text-white hover:bg-[#DC543A] transition-colors shrink-0"
                          onClick={() => {
                            setMiniQuizOpen((v) => !v);
                            setMiniQuizIdx(0);
                            setMiniQuizChoice(null);
                          }}
                        >
                          {palLang === 'de' ? '3-Fragen-Mini-Quiz üben' : 'Practice 3-Q Mini-Quiz'}
                        </button>
                      </div>
                    </div>
                    {miniQuizOpen && (
                      <div className="pal-miniquiz-card">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[#F06449] font-semibold">
                            {palLang === 'de' ? 'Mini-Quiz' : '3-Q Mini-Quiz'} · {(miniQuizIdx % 3) + 1} / 3
                          </span>
                          <button
                            type="button"
                            className="text-xs text-[#6B655F] dark:text-[#C8BFB5] hover:underline"
                            onClick={() => setMiniQuizOpen(false)}
                          >
                            {palLang === 'de' ? 'Schließen' : 'Close'}
                          </button>
                        </div>
                        <p className="text-sm font-medium mt-1.5 mb-0">{activeMq.q}</p>
                        <div className="pal-miniquiz-opts">
                          {activeMq.opts.map((opt, idx) => {
                            const cls =
                              miniQuizChoice === null
                                ? 'pal-miniquiz-opt'
                                : idx === activeMq.correct
                                  ? 'pal-miniquiz-opt is-correct'
                                  : idx === miniQuizChoice
                                    ? 'pal-miniquiz-opt is-wrong'
                                    : 'pal-miniquiz-opt';
                            return (
                              <button
                                key={opt}
                                type="button"
                                className={cls}
                                disabled={miniQuizChoice !== null}
                                onClick={() => setMiniQuizChoice(idx)}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {miniQuizChoice !== null && (
                          <div className="flex items-center justify-between gap-2 mt-3">
                            <span className="text-xs text-[#5C5650] dark:text-[#D4CBC2]">
                              {miniQuizChoice === activeMq.correct
                                ? palLang === 'de'
                                  ? 'Sauber gelöst.'
                                  : 'Clean solve.'
                                : palLang === 'de'
                                  ? 'Schau dir den markierten Schritt an.'
                                  : 'Check the highlighted step.'}
                            </span>
                            <div className="flex items-center gap-2">
                              {miniQuizChoice !== activeMq.correct && (
                                <button
                                  type="button"
                                  className="px-2.5 py-1 rounded-full text-xs border border-[#EAE2D8] dark:border-[#443E3A]"
                                  onClick={() => setMiniQuizChoice(null)}
                                >
                                  {palLang === 'de' ? 'Nochmal' : 'Try again'}
                                </button>
                              )}
                              <button
                                type="button"
                                className="px-3 py-1 rounded-full text-xs font-medium bg-[#F06449] text-white"
                                onClick={() => {
                                  if (miniQuizIdx >= 2) {
                                    setMiniQuizOpen(false);
                                    onAutoRebuildPlan?.([missedTopic]);
                                  } else {
                                    setMiniQuizIdx((i) => i + 1);
                                    setMiniQuizChoice(null);
                                  }
                                }}
                              >
                                {miniQuizIdx >= 2
                                  ? palLang === 'de'
                                    ? 'Fertig'
                                    : 'Done'
                                  : palLang === 'de'
                                    ? 'Nächste Frage'
                                    : 'Next question'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              <article
                className={`print-container paper-sheet ${a4FrameOn ? 'a4-frame' : ''} rounded-[8px] border border-[#EAE2D8] exam-paper-surface bg-[#FFFEFC] text-[#292524] p-6 sm:p-8 shadow-[0_1px_2px_rgba(28,27,25,0.04)]`}
              >
                <header className="border-b-2 border-[#292524] pb-4 mb-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-wider text-[#6B655F] leading-relaxed">
                        <span className="block sm:inline">
                          {exam.gradingMode === 'my_teacher' ? t.myTeacherStyle : t.standardRubric}
                        </span>
                        <span className="hidden sm:inline"> · </span>
                        <span className="block sm:inline">{subject.germanName || subject.name}</span>
                        <span className="hidden sm:inline"> · </span>
                        <span className="block sm:inline">{exam.durationMinutes} Min.</span>
                      </div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#292524] mt-0.5">
                        {exam.title}
                      </h2>
                    </div>

                    {!cleanShareMode && (
                      <div className="flex items-center gap-3">
                        <span className="red-stamp" data-testid="probe-red-stamp">
                          {isAllUnanswered
                            ? `0.0 / ${baseSummary.totalMax.toFixed(1)} P.`
                            : `${baseSummary.totalAwarded.toFixed(1)} / ${baseSummary.totalMax.toFixed(1)} P.`}
                        </span>
                        <div className="text-right font-mono tabular-nums text-[11px] font-semibold text-[#B4432E]">
                          {isAllUnanswered
                            ? t.blankGuard
                            : isQualitativeSheet && activeCountry === 'DE'
                            ? t.keineNote
                            : exam.languageBucket?.overallOverrideNote && activeCountry === 'DE'
                            ? `Note ${exam.languageBucket.overallOverrideNote}`
                            : baseCountryGrade.label}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-[#EAE2D8] font-serif text-xs text-[#292524]">
                    <div>
                      <span className="text-[#6B655F]">Name: </span>
                      <span className="border-b border-[#292524]/40 inline-block min-w-[90px] font-medium">
                        {cleanShareMode ? '____________' : exam.studentName?.trim() || examNameDisplay}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6B655F]">Datum: </span>
                      <span className="border-b border-[#292524]/40 inline-block min-w-[70px]">
                        {cleanShareMode ? '' : exam.date}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6B655F]">Klasse: </span>
                      <span className="border-b border-[#292524]/40 inline-block min-w-[40px]">
                        {cleanShareMode ? '____' : exam.klasse}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6B655F]">Punkte: </span>
                      <span className="border-b border-[#292524]/40 inline-block min-w-[60px] font-mono tabular-nums">
                        {cleanShareMode
                          ? `___ / ${formatGermanNumber(baseSummary.totalMax)}`
                          : `${formatGermanNumber(baseSummary.totalAwarded)} / ${formatGermanNumber(baseSummary.totalMax)}`}
                      </span>
                    </div>
                  </div>
                </header>

                {sheetViewMode === 'raw_photo' && !cleanShareMode ? (
                  <div className="space-y-4">
                    <div className="text-xs text-[#6B655F] font-mono">
                      {t.stitchedBookletHint(exam.stitchedPagesCount ?? 2)}
                    </div>
                    <div className="relative rounded-[6px] border border-[#EAE2D8] exam-grid-paper p-5 min-h-[460px] bg-white">
                      <div className="space-y-6 pr-16 font-mono text-xs text-[#2B3D54] leading-relaxed">
                        {exam.tasks.map((task) => (
                          <div
                            key={task.aufgabeId}
                            className="border-l-2 border-[#3B5B7A]/30 pl-3 py-1"
                          >
                            <div className="font-bold text-[#292524] mb-1">
                              Aufgabe {task.aufgabeId})
                            </div>
                            <div className="whitespace-pre-line">
                              {task.studentAnswer || '(Leer)'}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="absolute top-0 right-0 bottom-0 w-24 border-l-2 border-[#B4432E]/40 bg-[#FFFDFC]/90">
                        {exam.tasks.flatMap((task, tIdx) =>
                          task.marks.map((mark, mIdx) => {
                            const topPct = mark.photoPin?.yPct ?? 12 + tIdx * 20 + mIdx * 7;
                            const isSelected = selectedMark?.mark.id === mark.id;
                            return (
                              <button
                                key={mark.id}
                                type="button"
                                onClick={() => setSelectedMark({ taskId: task.aufgabeId, mark })}
                                style={{ top: `${Math.min(90, topPct)}%` }}
                                className={`absolute left-2 right-2 -translate-y-1/2 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border text-center transition-colors ${
                                  mark.penalty < 0
                                    ? isSelected
                                      ? 'bg-[#B4432E] text-white border-[#B4432E]'
                                      : 'bg-white text-[#B4432E] border-[#B4432E]'
                                    : mark.folgefehler
                                    ? 'bg-white text-[#3B5B7A] border-[#3B5B7A]'
                                    : 'bg-white text-[#3A5F4C] border-[#3A5F4C]'
                                }`}
                              >
                                {mark.korrekturzeichen}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {examTasks.map((task) => {
                      const taskUnanswered =
                        baseSummary.perTaskUnanswered?.[task.aufgabeId] ??
                        isEffectivelyEmptyAnswer(task.studentAnswer);
                      const taskScore = taskUnanswered
                        ? 0
                        : baseSummary.perTaskAwarded[task.aufgabeId] ?? task.awardedPoints;
                      const taskMarks = safeArray(task.marks);
                      const opGuide = OPERATOR_GUIDE[task.operator];

                      return (
                        <section
                          key={task.aufgabeId}
                          className="aufgabe-block pb-5 border-b border-[#EAE2D8] last:border-b-0"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1.5 flex-1">
                              <div className="font-serif text-[15px] text-[#292524] leading-relaxed flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                <span className="font-bold shrink-0">
                                  Aufgabe {task.aufgabeId}:
                                </span>
                                <span
                                  title={`${task.operator}: ${languageMode === 'de_only' ? opGuide.fullPointTipDe : opGuide.fullPointTipEn}`}
                                  className="inline-block font-mono text-xs font-semibold px-1.5 py-0.5 rounded border border-[#292524]/30 bg-[#FFF8F0] text-[#292524] align-baseline shrink-0"
                                >
                                  {task.operator}
                                </span>
                                <span className="min-w-0">
                                  {promptBodyWithoutOperator(task.promptDe, task.operator)}
                                </span>
                              </div>

                              {languageMode === 'en_de' && !cleanShareMode && (
                                <p className="text-xs text-[#6B655F] no-print">
                                  {task.promptEn}{' '}
                                  <span className="font-mono text-[10px]">
                                    [{task.sourceCitation}]
                                  </span>
                                </p>
                              )}

                              {renderTaskToolBadges(task)}

                              {!cleanShareMode && (
                                <div className="no-print text-[11px] text-[#6B655F]">
                                  <span className="font-semibold text-[#292524]">
                                    {t.operatorsCoach(task.operator)}
                                  </span>{' '}
                                  {languageMode === 'de_only'
                                    ? opGuide.fullPointTipDe
                                    : opGuide.fullPointTipEn}
                                </div>
                              )}
                            </div>

                            <div className="shrink-0 text-right font-mono tabular-nums">
                              {cleanShareMode ? (
                                <div className="text-xs text-[#292524] border border-[#EAE2D8] px-2 py-1 rounded">
                                  ___ / {formatGermanNumber(task.maxPoints)} P.
                                </div>
                              ) : (
                                <div
                                  className={`text-xs font-bold px-2 py-1 rounded border ${
                                    taskUnanswered || taskScore < task.maxPoints
                                      ? 'text-[#B4432E] border-[#B4432E]/40 bg-[#FFFFFF]'
                                      : 'text-[#3A5F4C] border-[#3A5F4C]/40 bg-[#FDFCF9]'
                                  }`}
                                >
                                  {formatGermanNumber(taskScore)} /{' '}
                                  {formatGermanNumber(task.maxPoints)} P.
                                </div>
                              )}
                            </div>
                          </div>

                          <div
                            className={`mt-3 rounded-[6px] border border-[#EAE2D8] p-4 min-h-[88px] ${
                              task.answerStyle === 'grid'
                                ? 'exam-grid-paper'
                                : 'exam-ruled-lines'
                            }`}
                          >
                            {cleanShareMode ? (
                              <div className="h-24" />
                            ) : (
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                <div className="font-mono text-xs text-[#292524] whitespace-pre-line leading-6 flex-1">
                                  {!taskUnanswered && task.studentAnswer ? (
                                    renderAnswerWithInlineRedPen(
                                      task.studentAnswer,
                                      taskMarks,
                                      selectedMark?.mark.id,
                                      (mark) =>
                                        setSelectedMark({ taskId: task.aufgabeId, mark }),
                                      (mark) =>
                                        t.redPenClickTitle(
                                          mark.korrekturzeichen,
                                          formatGermanNumber(mark.penalty)
                                        )
                                    )
                                  ) : (
                                    <span className="text-[#6B655F] italic">
                                      {task.studentAnswer?.trim() || '(keine Antwort eingetragen)'}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap sm:flex-col items-end gap-1.5 shrink-0">
                                  {taskUnanswered ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-bold border border-[#B4432E]/50 bg-white text-[#B4432E]">
                                      Keine Antwort · 0 P.
                                    </span>
                                  ) : (
                                    taskMarks.map((mark) => {
                                      const isSelected = selectedMark?.mark.id === mark.id;
                                      const isFixed = fixedMarkIds.has(mark.id);
                                      const isDeduction = mark.penalty < 0;

                                      return (
                                        <button
                                          key={mark.id}
                                          type="button"
                                          onClick={() =>
                                            setSelectedMark({ taskId: task.aufgabeId, mark })
                                          }
                                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-bold border transition-colors ${
                                            isFixed
                                              ? 'border-[#3A5F4C] text-[#3A5F4C] bg-[#FDFCF9] line-through'
                                              : isDeduction
                                              ? isSelected
                                                ? 'bg-[#B4432E] text-white border-[#B4432E]'
                                                : 'bg-white text-[#B4432E] border-[#B4432E]/60 hover:bg-[#FFF5F5]'
                                              : mark.folgefehler
                                              ? isSelected
                                                ? 'bg-[#3B5B7A] text-white border-[#3B5B7A]'
                                                : 'bg-white text-[#3B5B7A] border-[#3B5B7A]/50'
                                              : 'bg-white text-[#3A5F4C] border-[#3A5F4C]/40'
                                          }`}
                                        >
                                          <span>{mark.korrekturzeichen}</span>
                                          {mark.penalty < 0 && (
                                            <span className="tabular-nums">
                                              ({formatGermanNumber(mark.penalty)} P.)
                                            </span>
                                          )}
                                          {mark.folgefehler && mark.penalty === 0 && (
                                            <span>FF OK</span>
                                          )}
                                        </button>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          {!cleanShareMode && task.layoutWarnings && task.layoutWarnings.length > 0 && (
                            <div className="no-print mt-2 flex flex-wrap items-center gap-1.5">
                              {task.layoutWarnings.map((warn, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#8B6D38]/35 bg-[#FDFCF9] text-[10px] text-[#8B6D38]"
                                >
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                  <span>Layout / Ordnungspunkte: {warn}</span>
                                </span>
                              ))}
                            </div>
                          )}

                          {!cleanShareMode && (
                            <div className="no-print mt-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  setShowPencilForTask(
                                    showPencilForTask === task.aufgabeId ? null : task.aufgabeId
                                  )
                                }
                                className="inline-flex items-center gap-1 text-[11px] text-[#6B655F] hover:text-[#292524]"
                              >
                                <PenTool className="w-3 h-3" />
                                <span>
                                  {showPencilForTask === task.aufgabeId
                                    ? t.hidePencilScratchpad
                                    : t.practiceCorrection}
                                </span>
                              </button>
                            </div>
                          )}

                          {showPencilForTask === task.aufgabeId && !cleanShareMode && (
                            <div className="no-print mt-2">
                              <PencilCanvas
                                height={130}
                                defaultColor="#B4432E"
                                backgroundStyle={task.answerStyle === 'grid' ? 'grid' : 'lined'}
                                placeholderLabel={t.rewriteAufgabe(task.aufgabeId)}
                                inkLabel={t.inkPen}
                                redPenLabel={t.redPen}
                              />
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                )}

                {printPackMode && (
                  <div className="hidden print:block mt-10 pt-8 border-t-2 border-[#292524] space-y-8 break-before-page">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#292524]">
                        {t.onePageSpickzettel(subject.germanName, subject.unitName)}
                      </h3>
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        {subject.flashcards.slice(0, 6).map((c) => (
                          <div key={c.id} className="border border-[#EAE2D8] p-2.5 text-xs">
                            <div className="font-bold text-[#292524]">{c.frontDe}</div>
                            <div className="text-[#6B655F] mt-1">{c.backDe}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="break-before-page">
                      <h3 className="font-serif text-lg font-bold text-[#292524]">
                        {t.printAnswerKey(exam.title)}
                      </h3>
                      <div className="space-y-3 mt-3">
                        {exam.tasks.map((taskRow) => (
                          <div key={taskRow.aufgabeId} className="border-b border-[#EAE2D8] pb-2 text-xs">
                            <div className="font-bold">
                              Aufgabe {taskRow.aufgabeId} ({formatGermanNumber(taskRow.maxPoints)} P.):
                            </div>
                            <div className="font-mono mt-1">{taskRow.expectedSolution}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {!cleanShareMode && (
                  <div className="no-print mt-6 pt-5 border-t border-dashed border-[#D5D0C6] space-y-4 probe-lek-grade-actions">
                    <label className="inline-flex items-start gap-2 text-xs text-[#6B655F] cursor-pointer max-w-prose">
                      <input
                        type="checkbox"
                        checked={allowFolgefehler}
                        onChange={(e) => setAllowFolgefehler(e.target.checked)}
                        className="accent-[#B4432E] mt-0.5 shrink-0"
                      />
                      <span>{t.allowFolgefehler}</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleSubmitAndGradeExam()}
                      className="lh-btn red sm w-full sm:w-auto"
                    >
                      {t.gradeFullExam(baseSummary.totalMax.toFixed(1))}
                    </button>

                    <PencilCanvas
                      height={148}
                      defaultColor="#292524"
                      backgroundStyle="grid"
                      placeholderLabel={t.scratchPad}
                      inkLabel={t.inkPen}
                      redPenLabel={t.redPen}
                      className="probe-lek-scratchpad"
                    />
                  </div>
                )}
              </article>

              {selectedMark && !cleanShareMode && (
                <div className="no-print rounded-lg border border-[#B4432E]/40 dark:border-[#E05252]/40 bg-white dark:bg-[#332F2D] p-4 space-y-2.5 animate-ink-reveal">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#B4432E] dark:bg-[#E05252] text-white">
                        {selectedMark.mark.korrekturzeichen}
                      </span>
                      <span className="text-xs font-semibold text-[#292524] dark:text-[#FFF8F0]">
                        {t.redPenNote(selectedMark.taskId)}
                      </span>
                    </div>
                    <span className="font-mono text-xs tabular-nums font-semibold text-[#B4432E] dark:text-[#E05252]">
                      {selectedMark.mark.penalty < 0
                        ? `${formatGermanNumber(selectedMark.mark.penalty)} P.`
                        : selectedMark.mark.folgefehler
                        ? t.folgefehlerCredit
                        : t.fullCredit}
                    </span>
                  </div>

                  {selectedMark.mark.whatWentWrong && (
                    <p className="text-xs text-[#292524] dark:text-[#FFF8F0]">
                      <strong className="text-[#6B655F] dark:text-[#C8BFB5]">{t.whatWentWrong}</strong>
                      {selectedMark.mark.whatWentWrong}
                    </p>
                  )}

                  <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-2.5 font-mono text-xs text-[#292524] dark:text-[#FFF8F0]">
                    <div className="text-[10px] uppercase tracking-wider text-[#3A5F4C] dark:text-[#86C79C] font-sans font-semibold mb-0.5">
                      {t.fullPointVersion}
                    </div>
                    {(() => {
                      const boundTask = exam.tasks.find(
                        (t) => t.aufgabeId === selectedMark.taskId
                      );
                      // Prefer the task's expectedSolution so the panel stays bound to
                      // the selected Aufgabe (never a leftover model answer from another task).
                      return (
                        boundTask?.expectedSolution?.trim() ||
                        selectedMark.mark.fullPointExample
                      );
                    })()}
                  </div>

                  <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">
                    <strong className="text-[#292524] dark:text-[#FFF8F0]">{t.ruleToRemember}</strong>
                    {selectedMark.mark.ruleToRemember}
                  </p>
                </div>
              )}
            </div>

            {/* RIGHT: COUNTRY-AWARE GRADE CARD, ZWEI KASSEN, CURVE SLIDER & WHAT-IF SIMULATOR */}
            <aside className="no-print lg:col-span-4 space-y-4">
              <div className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#6B655F] dark:text-[#C8BFB5] inline-flex items-center gap-1">
                      <Globe className="w-3 h-3" />
                      <span>{t.countryGradeCard}</span>
                    </div>
                    <div
                      data-testid="german-grade-note"
                      className="text-3xl font-bold tracking-tight text-[#292524] dark:text-[#FFF8F0] mt-0.5 tabular-nums"
                    >
                      {isAllUnanswered
                        ? t.unanswered
                        : activeCountry === 'DE' && isQualitativeSheet
                        ? t.keineNote
                        : activeCountry === 'DE' && exam.languageBucket?.overallOverrideNote
                        ? `Note ${exam.languageBucket.overallOverrideNote}`
                        : baseCountryGrade.label}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-bold text-[#292524] dark:text-[#FFF8F0]">
                      {formatGermanNumber(baseSummary.totalAwarded)} /{' '}
                      {formatGermanNumber(baseSummary.totalMax)} P.
                    </div>
                    <div className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">
                      {isAllUnanswered ? '0%' : `${baseCountryGrade.percent}%`}
                    </div>
                  </div>
                </div>

                <div className="probe-lek-country-pills grid grid-cols-3 gap-1.5 sm:grid-cols-3">
                  {COUNTRY_OPTIONS.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      title={c.label}
                      onClick={() => setActiveCountry(c.code)}
                      className={`min-h-[36px] px-1.5 py-1 rounded border text-[10px] font-mono transition-colors text-center leading-tight ${
                        activeCountry === c.code
                          ? 'bg-[#292524] text-white border-[#292524] dark:bg-[#FFF8F0] dark:text-[#292524] dark:border-[#FFF8F0]'
                          : 'border-[#EAE2D8] dark:border-[#443E3A] text-[#6B655F] dark:text-[#C8BFB5]'
                      }`}
                    >
                      <span className="sm:hidden">{c.short}</span>
                      <span className="hidden sm:inline">{c.label}</span>
                    </button>
                  ))}
                </div>

                <div
                  data-testid="exam-grade-banner"
                  className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] px-3 py-2 text-xs"
                >
                  {isAllUnanswered ? (
                    <span className="text-[#6B655F] dark:text-[#C8BFB5] font-medium">
                      {t.isDe ? baseSummary.examBanner.labelDe : baseSummary.examBanner.label}
                    </span>
                  ) : activeCountry === 'DE' && isQualitativeSheet ? (
                    <span className="text-[#292524] dark:text-[#FFF8F0] font-medium">
                      {subjectSchema.qualitativeNotice || t.qualitativeNoticeFallback}
                    </span>
                  ) : baseSummary.unansweredCount === 0 && baseCountryGrade.isTopGrade ? (
                    <span className="text-[#3A5F4C] dark:text-[#86C79C] font-semibold inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.topGradeAchieved(activeCountry, activeCountry === 'DE')}</span>
                    </span>
                  ) : (
                    <span className="text-[#292524] dark:text-[#FFF8F0]">
                      {t.gapToNextGrade}{' '}
                      <strong className="font-mono text-[#B4432E] dark:text-[#E05252] tabular-nums">
                        +{formatGermanNumber(baseCountryGrade.gapToNext)} P.
                      </strong>
                    </span>
                  )}
                  {!isAllUnanswered && baseCountryGrade.scaleNote && (
                    <div className="text-[10px] text-[#6B655F] dark:text-[#C8BFB5] mt-0.5 font-mono">
                      {baseCountryGrade.scaleNote}
                    </div>
                  )}
                </div>

                {exam.languageBucket && (
                  <div
                    data-testid="zwei-kassen-breakdown"
                    className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-3 space-y-2 text-xs"
                  >
                    <div className="font-semibold text-[#292524] dark:text-[#FFF8F0]">
                      {t.zweiKassen(exam.languageBucket.contentLabel)}
                    </div>
                    <div className="space-y-1">
                      {exam.languageBucket.rows.map((r, i) => (
                        <div key={i} className="flex items-center justify-between gap-2">
                          <span className="text-[#6B655F] dark:text-[#C8BFB5]">{r.label}</span>
                          <span
                            className={`font-mono font-semibold ${
                              r.highlightRed
                                ? 'text-[#B4432E] dark:text-[#E05252]'
                                : 'text-[#292524] dark:text-[#FFF8F0]'
                            }`}
                          >
                            {r.value}
                            {r.noteLabel ? ` · ${r.noteLabel}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5] leading-relaxed border-t border-[#EAE2D8] dark:border-[#443E3A] pt-1.5">
                      {exam.languageBucket.explanation}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:justify-between">
                    <label
                      htmlFor="curve-slider"
                      className="font-medium text-[#292524] dark:text-[#FFF8F0] leading-snug"
                    >
                      {t.gradeCurveStrictness}
                    </label>
                    <span className="font-mono text-[11px] text-[#6B655F] dark:text-[#C8BFB5] tabular-nums shrink-0">
                      {t.topGradeAtLeast(curveStrictness)}
                    </span>
                  </div>
                  <input
                    id="curve-slider"
                    type="range"
                    min={80}
                    max={98}
                    step={1}
                    value={curveStrictness}
                    onChange={(e) => setCurveStrictness(Number(e.target.value))}
                    className="w-full accent-[#292524] dark:accent-[#FFF8F0]"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[#6B655F] dark:text-[#C8BFB5]">
                    <span>{t.mildCurve}</span>
                    <span>{t.standardCurve}</span>
                    <span>{t.strictCurve}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EAE2D8] dark:border-[#443E3A] grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-2.5">
                    <div className="text-[10px] font-mono uppercase text-[#6B655F] dark:text-[#C8BFB5]">
                      {t.sillyMistakeGuard}
                    </div>
                    <div className="font-mono font-bold text-[#B4432E] dark:text-[#E05252] mt-0.5 tabular-nums">
                      {Math.abs(baseSummary.sillyPointsLost) < 0.05
                        ? '0,0 P.'
                        : `−${formatGermanNumber(Math.abs(baseSummary.sillyPointsLost))} P.`}
                    </div>
                    <div className="text-[10px] text-[#6B655F] dark:text-[#C8BFB5]">
                      {t.sillyMistakeSub}
                    </div>
                  </div>
                  <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-2.5">
                    <div className="text-[10px] font-mono uppercase text-[#6B655F] dark:text-[#C8BFB5]">
                      {t.conceptGaps}
                    </div>
                    <div className="font-mono font-bold text-[#292524] dark:text-[#FFF8F0] mt-0.5 tabular-nums">
                      {Math.abs(baseSummary.conceptPointsLost) < 0.05
                        ? '0,0 P.'
                        : `−${formatGermanNumber(Math.abs(baseSummary.conceptPointsLost))} P.`}
                    </div>
                    <div className="text-[10px] text-[#6B655F] dark:text-[#C8BFB5]">
                      {t.conceptGapsSub}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5 space-y-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
                    {t.whatIfSimulator}
                  </h3>
                  <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5] mt-0.5">
                    {t.whatIfSimulatorHint}
                  </p>
                </div>

                {fixableDeductions.length === 0 ? (
                  isAllUnanswered ? (
                    <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">
                      {t.noTasksToSimulate}
                    </p>
                  ) : (
                    <p className="text-xs text-[#3A5F4C] dark:text-[#86C79C] font-medium inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.zeroDeductions}</span>
                    </p>
                  )
                ) : (
                  <div className="space-y-2">
                    {fixableDeductions.map(({ taskId, mark }) => {
                      const checked = fixedMarkIds.has(mark.id);
                      return (
                        <label
                          key={mark.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-md border cursor-pointer transition-colors ${
                            checked
                              ? 'border-[#3A5F4C] dark:border-[#86C79C] bg-[#FDFCF9] dark:bg-[#3D3835]'
                              : 'border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] hover:border-[#292524]/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFixedMark(mark.id)}
                            className="mt-0.5 accent-[#3A5F4C]"
                          />
                          <div className="flex-1 min-w-0 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-[#292524] dark:text-[#FFF8F0]">
                                {mark.simulatorLabel ?? `Aufgabe ${taskId} (${mark.korrekturzeichen})`}
                              </span>
                              <span className="font-mono font-semibold text-[#3A5F4C] dark:text-[#86C79C] shrink-0 tabular-nums">
                                +{formatGermanNumber(Math.abs(mark.penalty))} P.
                              </span>
                            </div>
                            <div className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5] truncate">
                              {mark.whatWentWrong ?? mark.ruleToRemember}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}

                <div
                  data-testid="simulator-result-box"
                  className="rounded-md border border-[#292524]/20 dark:border-[#FFF8F0]/20 bg-[#FFF8F0] dark:bg-[#3D3835] p-3.5 space-y-1"
                >
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#6B655F] dark:text-[#C8BFB5]">
                    {t.simulatedResult(activeCountry)}
                  </div>
                  <div className="flex items-baseline justify-between font-mono tabular-nums">
                    <span className="text-lg font-bold text-[#292524] dark:text-[#FFF8F0]">
                      {isAllUnanswered
                        ? t.unanswered
                        : isQualitativeSheet && activeCountry === 'DE'
                        ? t.keineNote
                        : simCountryGrade.label}
                    </span>
                    <span className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
                      {formatGermanNumber(simulatedSummary.totalAwarded)} /{' '}
                      {formatGermanNumber(simulatedSummary.totalMax)} P. (
                      {isAllUnanswered ? '0%' : `${simCountryGrade.percent}%`})
                    </span>
                  </div>
                  {fixedMarkIds.size > 0 && (
                    <div className="text-xs text-[#3A5F4C] dark:text-[#86C79C] font-medium flex items-center gap-1.5 pt-0.5">
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {t.pointsRecovered(
                          formatGermanNumber(simulatedSummary.totalAwarded - baseSummary.totalAwarded),
                          baseCountryGrade.label,
                          simCountryGrade.label,
                          simCountryGrade.label !== baseCountryGrade.label
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>

          {!cleanShareMode && (
            <div className="no-print">
              <MistakeReviewPanel
                exam={exam}
                subjectName={subject.name}
                languageMode={languageMode}
                onOpenMistakePodcast={() => onOpenMistakePodcast?.()}
                onAutoRebuildPlan={(topics) => onAutoRebuildPlan?.(topics)}
              />
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: STRICT EXAM MODE */}
      {subTab === 'strict_exam' && (
        <div className="space-y-4">
          {!strictExamLocked && (
            <div className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <h2 className="text-base font-semibold text-[#292524] dark:text-[#FFF8F0]">
                    {t.strictExamTitle(exam.durationMinutes)}
                  </h2>
                  <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5] leading-relaxed">
                    {t.strictExamIntro}
                  </p>
                  <div className="pt-1 space-y-1">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#6B655F] dark:text-[#C8BFB5]">
                      {t.preExamReminder}
                    </div>
                    {crossHabits.length > 0 ? (
                      <ol className="list-decimal list-inside space-y-0.5 text-xs text-[#292524] dark:text-[#FFF8F0]">
                        {crossHabits.slice(0, 3).map((habit, idx) => (
                          <li key={idx} className="leading-snug">
                            <span className="font-semibold">{habit.title}:</span>{' '}
                            <span className="text-[#6B655F] dark:text-[#C8BFB5]">
                              {habit.preExamReminder}
                            </span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-xs text-[#B4432E] dark:text-[#E05252] font-medium">
                        {topHabitReminder}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRubricPreview((r) => !r)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835] text-xs font-medium text-[#292524] dark:text-[#FFF8F0]"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>{t.preTaskRubric}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBreathSecondsLeft(30);
                      setShowBreathReset(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835] text-xs font-medium text-[#292524] dark:text-[#FFF8F0]"
                  >
                    <Wind className="w-3.5 h-3.5" />
                    <span>{t.preExamReset30}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMomentumAnswered(false);
                      setShowMomentumOpener(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835] text-xs font-medium text-[#292524] dark:text-[#FFF8F0]"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>{t.momentumOpener60}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartStrictExam}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#B4432E] dark:bg-[#E05252] text-white text-xs font-semibold hover:bg-[#963522]"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{t.lockPaperStart}</span>
                  </button>
                </div>
              </div>

              {showRubricPreview && (
                <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 space-y-2.5 animate-ink-reveal">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#292524] dark:text-[#FFF8F0]">
                      {t.rubricPreviewTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowRubricPreview(false)}
                      className="text-xs text-[#6B655F] dark:text-[#C8BFB5]"
                    >
                      {t.close}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {exam.tasks.map((task) => (
                      <div
                        key={task.aufgabeId}
                        className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-3 space-y-1"
                      >
                        <div className="font-mono font-semibold text-[#292524] dark:text-[#FFF8F0]">
                          Aufgabe {task.aufgabeId} ({task.operator} · {formatGermanNumber(task.maxPoints)} P.)
                        </div>
                        <ul className="list-disc list-inside text-[11px] text-[#6B655F] dark:text-[#C8BFB5] space-y-0.5">
                          {(task.rubricChecklist && task.rubricChecklist.length > 0
                            ? task.rubricChecklist
                            : [
                                languageMode === 'de_only'
                                  ? OPERATOR_GUIDE[task.operator].fullPointTipDe
                                  : OPERATOR_GUIDE[task.operator].fullPointTipEn,
                                t.rubricFallbackTip,
                              ]
                          ).map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {showBreathReset && (
                <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-5 flex flex-wrap items-center justify-between gap-4 animate-ink-reveal">
                  <div className="flex items-center gap-4">
                    <div className="relative w-14 h-14 flex items-center justify-center">
                      <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90">
                        <circle
                          cx="28"
                          cy="28"
                          r="24"
                          fill="none"
                          stroke="currentColor"
                          className="text-[#EAE2D8] dark:text-[#443E3A]"
                          strokeWidth="2"
                        />
                        <circle
                          cx="28"
                          cy="28"
                          r={breathSecondsLeft % 10 >= 4 ? 22 : 14}
                          fill="none"
                          stroke="currentColor"
                          className="text-[#292524] dark:text-[#FFF8F0]"
                          strokeWidth="2"
                          style={{ transition: 'r 950ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                        />
                      </svg>
                      <span className="absolute font-mono tabular-nums text-xs font-semibold text-[#292524] dark:text-[#FFF8F0]">
                        {breathSecondsLeft}s
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
                        {t.breathResetTitle}
                      </div>
                      <div className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">{breathPhase}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBreathReset(false)}
                    className="text-xs font-medium text-[#6B655F] dark:text-[#C8BFB5]"
                  >
                    {t.done}
                  </button>
                </div>
              )}

              {showMomentumOpener && masteredSampleCard && (
                <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#3A5F4C] dark:text-[#86C79C]">
                      {t.momentumTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMomentumOpener(false)}
                      className="text-xs text-[#6B655F] dark:text-[#C8BFB5]"
                    >
                      {t.close}
                    </button>
                  </div>
                  <p className="text-sm font-medium text-[#292524] dark:text-[#FFF8F0]">
                    {languageMode === 'de_only'
                      ? masteredSampleCard.frontDe
                      : masteredSampleCard.frontEn}
                  </p>
                  {!momentumAnswered ? (
                    <button
                      type="button"
                      onClick={() => setMomentumAnswered(true)}
                      className="px-3 py-1.5 rounded bg-[#292524] dark:bg-[#FFF8F0] text-white dark:text-[#292524] text-xs font-medium"
                    >
                      {t.checkQuickAnswer}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-[#3A5F4C] dark:text-[#86C79C] font-medium">
                      <Check className="w-4 h-4" />
                      <span>{t.momentumReady(masteredSampleCard.backDe)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {strictExamLocked && (
            <div className="rounded-lg border border-[#B4432E]/40 dark:border-[#E05252]/50 bg-white dark:bg-[#332F2D] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Lock className="w-4 h-4 text-[#B4432E] dark:text-[#E05252]" />
                <span className="text-xs font-semibold text-[#292524] dark:text-[#FFF8F0]">
                  {t.paperLockActive}
                </span>
                <span className="font-mono tabular-nums text-sm font-bold text-[#292524] dark:text-[#FFF8F0] px-2 py-0.5 rounded bg-[#FFF8F0] dark:bg-[#3D3835] border border-[#EAE2D8] dark:border-[#443E3A] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {formatClock(remainingSeconds)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSetStrictExamLocked(false)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#EAE2D8] dark:border-[#443E3A] text-xs font-medium text-[#6B655F] dark:text-[#C8BFB5]"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{t.unlock}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSubmitAndGradeExam}
                  className="px-4 py-1.5 rounded bg-[#B4432E] dark:bg-[#E05252] text-white text-xs font-semibold hover:bg-[#963522]"
                >
                  {t.submitRedPenGrade}
                </button>
              </div>
            </div>
          )}

          {strictExamLocked && pacingStatus.overBudget && pacingStatus.message && (
            <div className="rounded-md border border-[#8B6D38]/50 bg-[#FDFCF9] dark:bg-[#3D3835] px-4 py-2.5 text-xs text-[#8B6D38] dark:text-[#E2B866] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{pacingStatus.message}</span>
            </div>
          )}

          <div className="rounded-[8px] border border-[#EAE2D8] exam-paper-surface bg-[#FFFEFC] text-[#292524] p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-[#292524] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#292524]">
                {exam.title}
              </h3>
              <span className="font-mono text-xs text-[#6B655F]">
                {t.activeFocus(activeTaskId)}
              </span>
            </div>

            {exam.tasks.map((task) => {
              const opGuide = OPERATOR_GUIDE[task.operator];
              const spent = taskSeconds[task.aufgabeId] ?? 0;
              return (
                <div
                  key={task.aufgabeId}
                  onFocus={() => setActiveTaskId(task.aufgabeId)}
                  className={`aufgabe-block rounded-[6px] border p-4 bg-white space-y-3 ${
                    activeTaskId === task.aufgabeId
                      ? 'border-[#292524]'
                      : 'border-[#EAE2D8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-serif text-sm text-[#292524] leading-relaxed flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="font-bold shrink-0">Aufgabe {task.aufgabeId}:</span>
                        <span className="inline-block font-mono text-xs font-semibold px-1.5 py-0.5 rounded border border-[#292524]/30 bg-[#FFF8F0] text-[#292524] align-baseline shrink-0">
                          {task.operator}
                        </span>
                        <span className="min-w-0">
                          {promptBodyWithoutOperator(task.promptDe, task.operator)}
                        </span>
                      </p>
                      {renderTaskToolBadges(task)}
                      {!strictExamLocked && (
                        <div className="text-[11px] text-[#6B655F]">
                          {t.operatorsCoachShort}{' '}
                          {languageMode === 'de_only' ? opGuide.fullPointTipDe : opGuide.fullPointTipEn}
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                      <div className="font-bold text-[#292524]">
                        {formatGermanNumber(task.maxPoints)} P.
                      </div>
                      {strictExamLocked && (
                        <div className="text-[10px] text-[#6B655F]">
                          {formatClock(spent)}
                        </div>
                      )}
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    value={draftAnswers[task.aufgabeId] ?? ''}
                    onFocus={() => setActiveTaskId(task.aufgabeId)}
                    onChange={(e) =>
                      setDraftAnswers((prev) => ({ ...prev, [task.aufgabeId]: e.target.value }))
                    }
                    placeholder={getStrictExamPlaceholder(subject.id, languageMode)}
                    aria-label={t.answerAria(task.aufgabeId)}
                    className={`w-full rounded-[6px] border border-[#EAE2D8] p-3 font-mono text-xs text-[#292524] placeholder:text-[#6B655F]/70 bg-white focus:outline-none focus:border-[#292524] ${
                      task.answerStyle === 'grid' ? 'exam-grid-paper' : 'exam-ruled-lines'
                    }`}
                  />

                  <PencilCanvas
                    height={110}
                    defaultColor="#292524"
                    backgroundStyle={task.answerStyle === 'grid' ? 'grid' : 'lined'}
                    placeholderLabel={t.optionalSketch(task.aufgabeId)}
                    inkLabel={t.inkPen}
                    redPenLabel={t.redPen}
                  />
                </div>
              );
            })}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubTab('auto_stitcher')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] border border-[#EAE2D8] bg-white text-xs font-medium text-[#292524] hover:bg-[#FFF8F0]"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.uploadPhotosInstead}</span>
              </button>
              <button
                type="button"
                onClick={handleSubmitAndGradeExam}
                className="px-4 py-2 rounded-[6px] bg-[#B4432E] text-white text-xs font-semibold hover:bg-[#963522]"
              >
                {t.finishRedPenGrader}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: MULTI-PAGE PHOTO AUTO-STITCHER */}
      {subTab === 'auto_stitcher' && (
        <div className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#292524] dark:text-[#FFF8F0]">
                {t.stitcherTitle}
              </h2>
              <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5] mt-0.5">
                {t.stitcherIntro}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835] text-xs font-medium text-[#292524] dark:text-[#FFF8F0] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{t.addExamPhotos}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  capture="environment"
                  onChange={handleUploadPages}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleAutoStitchOrder}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#292524] dark:bg-[#FFF8F0] text-white dark:text-[#292524] text-xs font-semibold"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{t.autoRotateStitch}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {stitchedPages.map((pg, idx) => (
              <div
                key={pg.id}
                className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#292524] dark:text-[#FFF8F0]">
                    {t.detectedPage(pg.detectedPage)}
                  </span>
                  <span className="font-mono text-[11px] text-[#6B655F] dark:text-[#C8BFB5]">
                    {t.slotRotation(idx + 1, pg.rotationDeg)}
                  </span>
                </div>

                <div className="h-32 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#1A1916] flex items-center justify-center overflow-hidden p-3">
                  <div
                    className="w-full h-full exam-grid-paper border border-[#EAE2D8] dark:border-[#443E3A] p-2 transition-transform duration-200 flex flex-col justify-between"
                    style={{
                      transform: `rotate(${pg.rotationDeg}deg) scale(${
                        pg.rotationDeg === 90 || pg.rotationDeg === 270 ? 0.78 : 1
                      })`,
                    }}
                  >
                    <div className="text-[10px] font-mono font-semibold text-[#292524] dark:text-[#FFF8F0]">
                      {pg.detectedAufgaben}
                    </div>
                    <div className="text-[10px] font-mono text-[#6B655F] dark:text-[#C8BFB5] line-clamp-2">
                      {pg.mappedAnswerSnippet}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#6B655F] dark:text-[#C8BFB5] truncate">{pg.fileName}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setStitchedPages((prev) =>
                        prev.map((item) =>
                          item.id === pg.id
                            ? { ...item, rotationDeg: (item.rotationDeg + 90) % 360 }
                            : item
                        )
                      )
                    }
                    className="inline-flex items-center gap-1 text-[#292524] dark:text-[#FFF8F0] font-medium hover:underline shrink-0"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>{t.rotate}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-[#EAE2D8] dark:border-[#443E3A] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">
              {stitchComplete ? (
                <span className="text-[#3A5F4C] dark:text-[#86C79C] font-medium inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  {t.stitchReady(stitchedPages.length)}
                </span>
              ) : (
                <span>{t.stitchClickFirst}</span>
              )}
            </div>
            <button
              type="button"
              onClick={handleMapStitchedToExam}
              className="px-4 py-2 rounded-md bg-[#B4432E] dark:bg-[#E05252] text-white text-xs font-semibold hover:bg-[#963522]"
            >
              {t.mapAndGrade}
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
