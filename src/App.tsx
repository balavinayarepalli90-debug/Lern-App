import React, { Suspense, useEffect, useState } from 'react';
import { BookOpen, FileCheck2, FolderOpen, Home, Layers, Minimize2 } from 'lucide-react';
import type {
  AccessibilityPrefs,
  AppState,
  CatchUpPack,
  ComplexityOverride,
  DriveBackupState,
  EnergyLevel,
  Flashcard,
  GroundedSource,
  HomeworkEstimateItem,
  InboxItem,
  LanguageMode,
  LernzettelLock,
  MainView,
  MasteryLevel,
  MemoryHook,
  PlanTier,
  PodcastLine,
  ProbeLEKExam,
  RealTeacherCardProfile,
  StudyRoom,
  SubjectHub,
  TeacherDnaProfile,
  TutorMessage,
  UserProfile,
} from './types/study';
import type { ActiveModeId } from './components/ActiveLearningView';
import { createInitialAppState } from './data/seedData';
import {
  applyHomeworkStruggleBump,
  applyPostTestFeedback,
  calculateExamSummary,
  deduplicateFavoredOperators,
  deriveAdaptiveMode,
  getGradeCurveThresholds,
  shouldAutoTriggerSurvivalMode,
} from './utils/gradingEngine';
import { generatePredictedProbeLek } from './services/geminiService';
import { TopBar } from './components/TopBar';
import { SubjectSidebar } from './components/SubjectSidebar';
import { SimpleHomeView } from './components/SimpleHomeView';
import { QuickJumpModal } from './components/QuickJumpModal';
import { WordDefinitionPopover } from './components/WordDefinitionPopover';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { safeArray } from './lib/safeArray';
import { DEMO_GAPS } from './data/demoSeeds/sources';
import type { GapSuggestion } from './types/sources';
import {
  canAddAiSource,
  markStaleIfCovered,
  resetSkipsAfterUpload,
} from './lib/gapRules';
import { gapToGroundedSource, hubGroundedToSources, toF101Subject } from './lib/hubSources';
import { subjectById } from './types/subjects';
import { readDsgvoConsent, type DsgvoConsentState } from './components/ConsentGateModal';
import type { CreateAction } from './components/CreateLauncherModal';

const StudyWorkspaceView = React.lazy(() =>
  import('./components/StudyWorkspaceView').then((m) => ({ default: m.StudyWorkspaceView }))
);
const ProbeLekView = React.lazy(() =>
  import('./components/ProbeLekView').then((m) => ({ default: m.ProbeLekView }))
);
const TeacherDnaView = React.lazy(() =>
  import('./components/TeacherDnaView').then((m) => ({ default: m.TeacherDnaView }))
);
const LekPredictorView = React.lazy(() =>
  import('./components/LekPredictorView').then((m) => ({ default: m.LekPredictorView }))
);
const ActiveLearningView = React.lazy(() =>
  import('./components/ActiveLearningView').then((m) => ({ default: m.ActiveLearningView }))
);
const DailyFlowView = React.lazy(() =>
  import('./components/DailyFlowView').then((m) => ({ default: m.DailyFlowView }))
);
const WhiteboardView = React.lazy(() =>
  import('./components/WhiteboardView').then((m) => ({ default: m.WhiteboardView }))
);
const StudyPlanWizardView = React.lazy(() =>
  import('./components/StudyPlanWizardView').then((m) => ({ default: m.StudyPlanWizardView }))
);
const FocusedQuizRunner = React.lazy(() =>
  import('./components/FocusedQuizRunner').then((m) => ({ default: m.FocusedQuizRunner }))
);
const LegalPagesView = React.lazy(() =>
  import('./components/LegalPagesView').then((m) => ({ default: m.LegalPagesView }))
);
const ConsentGateModal = React.lazy(() =>
  import('./components/ConsentGateModal').then((m) => ({ default: m.ConsentGateModal }))
);
const CreateLauncherModal = React.lazy(() =>
  import('./components/CreateLauncherModal').then((m) => ({ default: m.CreateLauncherModal }))
);
const ChatHistoryDrawer = React.lazy(() =>
  import('./components/ChatHistoryDrawer').then((m) => ({ default: m.ChatHistoryDrawer }))
);
const BoardScannerModal = React.lazy(() =>
  import('./components/BoardScannerModal').then((m) => ({ default: m.BoardScannerModal }))
);
const SourcePreviewModal = React.lazy(() =>
  import('./components/SourcePreviewModal').then((m) => ({ default: m.SourcePreviewModal }))
);
const MorningWarmupModal = React.lazy(() =>
  import('./components/MorningWarmupModal').then((m) => ({ default: m.MorningWarmupModal }))
);
const SchoolDumpInboxModal = React.lazy(() =>
  import('./components/SchoolDumpInboxModal').then((m) => ({ default: m.SchoolDumpInboxModal }))
);
const GroundedTutorDrawer = React.lazy(() =>
  import('./components/GroundedTutorDrawer').then((m) => ({ default: m.GroundedTutorDrawer }))
);
const AccountAndPlansModal = React.lazy(() =>
  import('./components/AccountAndPlansModal').then((m) => ({ default: m.AccountAndPlansModal }))
);
const ShortcutsModal = React.lazy(() =>
  import('./components/ShortcutsModal').then((m) => ({ default: m.ShortcutsModal }))
);
const SourcesDrawer = React.lazy(() =>
  import('./components/SourcesDrawer').then((m) => ({ default: m.SourcesDrawer }))
);

const PaperSkeleton: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Loading view"
    className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-4"
  >
    <div className="h-7 w-56 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B]" />
    <div className="h-36 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B]" />
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="h-28 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B]" />
      <div className="h-28 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B]" />
    </div>
  </div>
);

const STORAGE_KEY = 'lernheft_editorial_study_v8_hardened';
const THEME_STORAGE_KEY = 'lernheft_theme';
const SIDEBAR_PINNED_STORAGE_KEY = 'lernheft_sidebar_pinned';

function ensureBiologyPhotoSource(subjects: AppState['subjects']): AppState['subjects'] {
  const demoBio = createInitialAppState().subjects.find((subject) => subject.id === 'biology');
  const photo = demoBio?.sources.find((source) => source.id === 'src-bio-photo');
  if (!photo) return subjects;
  return subjects.map((subject) => {
    if (subject.id !== 'biology') return subject;
    if (subject.sources.some((source) => source.id === 'src-bio-photo')) return subject;
    return { ...subject, sources: [photo, ...subject.sources] };
  });
}

function loadPersistedState(): AppState {
  const defaults = createInitialAppState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
      return {
        ...defaults,
        ...parsed,
        subjects: ensureBiologyPhotoSource(parsed.subjects),
        userProfile: {
          ...defaults.userProfile,
          ...(parsed.userProfile ?? {}),
        },
        accessibility: {
          ...defaults.accessibility,
          ...(parsed.accessibility ?? {}),
        },
        lernzettelLock: {
          ...defaults.lernzettelLock,
          ...(parsed.lernzettelLock ?? {}),
        },
        driveBackup: {
          ...defaults.driveBackup,
          ...(parsed.driveBackup ?? {}),
        },
        inboxItems: Array.isArray(parsed.inboxItems) ? parsed.inboxItems : defaults.inboxItems,
        studyRooms: Array.isArray(parsed.studyRooms) ? parsed.studyRooms : defaults.studyRooms,
        homeworkEstimates: Array.isArray(parsed.homeworkEstimates)
          ? parsed.homeworkEstimates
          : defaults.homeworkEstimates,
        tutorHistoryBySubject:
          parsed.tutorHistoryBySubject && typeof parsed.tutorHistoryBySubject === 'object'
            ? parsed.tutorHistoryBySubject
            : defaults.tutorHistoryBySubject,
      };
    }
  } catch {
    // Ignore corrupted storage
  }
  return defaults;
}

function buildSubjectAwareHomeworkWeakSpot(subject: SubjectHub, src: GroundedSource) {
  const id = subject.id.toLowerCase();
  const base = {
    id: `ws-hw-${Date.now()}`,
    originExam: `Homework: ${src.fileName}`,
    aufgabeId: 'HA',
    cleared: false,
    attempts: 0,
  };

  if (id === 'biology' || subject.name.toLowerCase().includes('bio')) {
    return {
      ...base,
      korrekturzeichen: 'welche?' as const,
      originalMistake: 'Struktur → Funktion & Enzym-Spezifität nicht präzise verknüpft.',
      variationPromptDe:
        'Erkläre am Beispiel der Amylase (Mund) und des Pepsins (Magen), warum Enzyme substrat- und pH-spezifisch wirken (Schlüssel-Schloss-Prinzip).',
      variationPromptEn:
        'Explain using amylase (mouth) and pepsin (stomach) why enzymes are substrate- and pH-specific (lock-and-key principle).',
      expectedAnswerKey: 'Schlüssel-Schloss',
      expectedUnit: undefined,
      hint: 'Nenne das Schlüssel-Schloss-Prinzip, Biokatalysator und das saure Milieu (Magensäure) für Pepsin.',
    };
  }

  if (id === 'german' || subject.name.toLowerCase().includes('deutsch')) {
    return {
      ...base,
      korrekturzeichen: 'A' as const,
      originalMistake: '3-B-Regel unvollständig (Beispiel oder Textbeleg fehlt).',
      variationPromptDe:
        'Formuliere ein vollständiges Argument nach der 3-B-Regel (Behauptung, Begründung, Beispiel) zur Figur Abel Hradscheck oder zur Handy-Debatte.',
      variationPromptEn:
        'Write a complete argument using the 3-B rule (claim, reason, example) for Abel Hradscheck or the smartphone debate.',
      expectedAnswerKey: 'Beispiel',
      expectedUnit: undefined,
      hint: 'Achte auf alle drei Schritte: Behauptung -> weil (Begründung) -> konkretes Beispiel / Textstelle.',
    };
  }

  if (id === 'english' || subject.name.toLowerCase().includes('engl')) {
    return {
      ...base,
      korrekturzeichen: 'G' as const,
      originalMistake: 'Present Perfect / for vs. since oder Past Perfect vertauscht.',
      variationPromptDe:
        'Bilde zwei korrekte Sätze im Present Perfect Progressive (einmal mit "since", einmal mit "for") zum Thema New York / Civil Rights.',
      variationPromptEn:
        'Write two accurate Present Perfect Progressive sentences (one with "since", one with "for") about New York or Civil Rights.',
      expectedAnswerKey: 'have been',
      expectedUnit: undefined,
      hint: 'Bildung: have/has + been + verb-ing. "since" + Zeitpunkt, "for" + Zeitdauer.',
    };
  }

  if (id === 'math' || subject.name.toLowerCase().includes('math')) {
    return {
      ...base,
      korrekturzeichen: 'Rechenweg?' as const,
      originalMistake: 'Rechenweg oder Punktprobe bei linearer Funktion / Kreis ausgelassen.',
      variationPromptDe:
        'Prüfe rechnerisch, ob P(4 | 11) auf der Geraden f(x) = 2,5x + 1 liegt, und notiere einen Antwortsatz.',
      variationPromptEn:
        'Check by calculation whether P(4 | 11) lies on f(x) = 2.5x + 1 and write a conclusion sentence.',
      expectedAnswerKey: '11',
      expectedUnit: undefined,
      hint: 'x = 4 einsetzen: f(4) = 2,5 · 4 + 1 = 11 -> 11 = 11 -> Punkt liegt auf der Geraden.',
    };
  }

  if (
    id === 'history' ||
    id === 'politische_bildung' ||
    subject.name.toLowerCase().includes('geschicht') ||
    subject.name.toLowerCase().includes('polit')
  ) {
    return {
      ...base,
      korrekturzeichen: 'welche?' as const,
      originalMistake: 'Quellenbeleg oder abwägende Begründung im Urteil fehlt.',
      variationPromptDe:
        'Begründe mit zwei historischen bzw. politischen Argumenten aus deinen Unterlagen, warum Gewaltenteilung bzw. Quellenkritik zentral ist.',
      variationPromptEn:
        'Justify with two arguments from your notes why separation of powers or source criticism is central.',
      expectedAnswerKey: 'Begründung',
      expectedUnit: undefined,
      hint: 'Nenne Fachbegriff + konkretes Beispiel aus deinem Heft + klares Urteil.',
    };
  }

  return {
    ...base,
    korrekturzeichen: 'Einheit!' as const,
    originalMistake: 'Repeated homework struggle on formula setup & unit conversion.',
    variationPromptDe:
      'Fresh Variation: Ein 60 kg schwerer Sack wird mit einem Flaschenzug (n = 4 tragende Seilstücke) um 1,2 m gehoben. Berechne F_Zug und s_Zug.',
    variationPromptEn:
      'Fresh Variation: A 60 kg sack is lifted 1.2 m using a 4-strand pulley system. Calculate F_Zug and s_Zug.',
    expectedAnswerKey: '150',
    expectedUnit: 'N',
    hint: 'F_G = 60 kg · 10 N/kg = 600 N; F_Zug = 600 N / 4 = 150 N; s_Zug = 4 · 1,2 m = 4,8 m.',
  };
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadPersistedState());
  const [strictExamLocked, setStrictExamLocked] = useState(false);
  const [gapSuggestions, setGapSuggestions] = useState<GapSuggestion[]>(DEMO_GAPS);
  const [densityOverride, setDensityOverride] = useState<'explorer' | 'builder' | 'focus' | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_PINNED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_PINNED_STORAGE_KEY, sidebarPinned ? 'true' : 'false');
    } catch {
      // Ignore storage errors
    }
  }, [sidebarPinned]);

  // Distraction-Free Full-Screen (F87) & Reading Ruler (F86)
  const [distractionFree, setDistractionFree] = useState(false);
  const [rulerY, setRulerY] = useState<number>(300);
  const [dsgvoConsent, setDsgvoConsent] = useState<DsgvoConsentState | null>(() => readDsgvoConsent());
  const [consentOpen, setConsentOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [chatHistoryOpen, setChatHistoryOpen] = useState(false);

  // Sync <html lang="de" | "en"> dynamically for WCAG 2.1 AA
  useEffect(() => {
    document.documentElement.lang = state.languageMode === 'de_only' ? 'de' : 'en';
  }, [state.languageMode]);

  // Support direct routes /impressum, #/impressum, /datenschutz, #/datenschutz
  useEffect(() => {
    const syncLegalRoute = () => {
      const loc = `${window.location.pathname} ${window.location.hash}`.toLowerCase();
      if (loc.includes('impressum')) {
        setState((prev) => ({ ...prev, activeView: 'legal_impressum' }));
      } else if (loc.includes('datenschutz')) {
        setState((prev) => ({ ...prev, activeView: 'legal_datenschutz' }));
      }
    };
    syncLegalRoute();
    window.addEventListener('hashchange', syncLegalRoute);
    return () => window.removeEventListener('hashchange', syncLegalRoute);
  }, []);

  // Sync theme and accessibility classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('a11y-dyslexia', state.accessibility.dyslexiaSpacing);
    root.classList.toggle('a11y-high-contrast', state.accessibility.highContrastInk);
    root.classList.toggle('a11y-reduced-motion', state.accessibility.reducedMotion);
    root.classList.toggle('a11y-large-buttons', state.accessibility.largeButtons);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme, state.accessibility]);

  // Reading Ruler cursor tracker (F86)
  useEffect(() => {
    if (!state.accessibility.readingRulerActive) return;
    const onMove = (e: MouseEvent) => setRulerY(e.clientY);
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [state.accessibility.readingRulerActive]);

  // Study Workspace active card & 2-step hint ladder state
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);

  // Active Learning deep-link mode & Daily Flow / Tutor quick-action triggers
  const [activeLearningMode, setActiveLearningMode] = useState<ActiveModeId>('play_teacher');
  const [dailyFlowInitialTab, setDailyFlowInitialTab] = useState<
    'overview' | 'timetable' | 'spickzettel' | 'archive_map' | 'catchup_drive'
  >('overview');
  const [pendingTutorPrompt, setPendingTutorPrompt] = useState<string | null>(null);

  // 1-Hour Study Block Timer (15 min warm-up -> 30 min drill -> 15 min review)
  const [studyPhase, setStudyPhase] = useState<'warmup' | 'drill' | 'review'>('drill');
  const [studySecondsLeft, setStudySecondsLeft] = useState(24 * 60 + 10);
  const [studyRunning, setStudyRunning] = useState(false);

  // Modals & Drawers
  const [scannerOpen, setScannerOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [accountModal, setAccountModal] = useState<{ open: boolean; tab: 'account' | 'plans' }>({
    open: false,
    tab: 'account',
  });
  const [previewSource, setPreviewSource] = useState<{
    source: GroundedSource;
    pageNumber?: number;
  } | null>(null);
  const [morningWarmupOpen, setMorningWarmupOpen] = useState(false);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileSourcesOpen, setMobileSourcesOpen] = useState(false);
  const [generatingExam, setGeneratingExam] = useState(false);

  // Persist to localStorage on every state update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // 1-Hour Study Block countdown tick
  useEffect(() => {
    if (!studyRunning) return;
    const t = window.setInterval(() => {
      setStudySecondsLeft((sec) => {
        if (sec > 1) return sec - 1;
        if (studyPhase === 'warmup') {
          setStudyPhase('drill');
          return 30 * 60;
        }
        if (studyPhase === 'drill') {
          setStudyPhase('review');
          return 15 * 60;
        }
        setStudyRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [studyRunning, studyPhase]);

  const activeSubject =
    state.subjects.find((s) => s.id === state.activeSubjectId) ?? state.subjects[0];

  const adaptiveMode = densityOverride ?? deriveAdaptiveMode(state.userProfile.classGrade);
  const survivalModeAuto = shouldAutoTriggerSurvivalMode(activeSubject.upcomingLekDate);
  const survivalModeActive =
    state.survivalModeOverride !== null ? state.survivalModeOverride : survivalModeAuto;

  const inboxPendingCount = state.inboxItems.filter(
    (item) => item.status === 'needs_review' || item.status === 'duplicate_flagged'
  ).length;

  const subjectDiffAlerts = state.inboxItems
    .filter((i) => i.detectedSubjectId === activeSubject.id)
    .flatMap((i) => i.notesDiffAlerts ?? []);

  // Global Mac Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (!strictExamLocked) {
          e.preventDefault();
          setQuickJumpOpen((open) => !open);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
        return;
      }

      if (e.key === 'Escape') {
        if (distractionFree) setDistractionFree(false);
        if (shortcutsOpen) setShortcutsOpen(false);
        return;
      }

      const key = e.key.toLowerCase();

      if (key === 'g') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          languageMode: prev.languageMode === 'en_de' ? 'de_only' : 'en_de',
        }));
        return;
      }

      if (key === 'p') {
        e.preventDefault();
        window.print();
        return;
      }

      if (key === 'f' && !strictExamLocked) {
        e.preventDefault();
        setDistractionFree((prev) => !prev);
        return;
      }

      if (key === 't' && !strictExamLocked) {
        e.preventDefault();
        setTutorOpen((prev) => !prev);
        return;
      }

      if (state.activeView === 'workspace' && !strictExamLocked) {
        const cards = activeSubject.flashcards;
        if (cards.length === 0) return;
        if (e.code === 'Space') {
          e.preventDefault();
          setHintLevel((h) => (h === 3 ? 0 : 3));
        } else if (key === 'h') {
          e.preventDefault();
          setHintLevel((h) => (h < 3 ? ((h + 1) as 0 | 1 | 2 | 3) : 0));
        } else if (key === 'n') {
          e.preventDefault();
          setActiveCardIndex((idx) => (idx + 1) % cards.length);
          setHintLevel(0);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.activeView, activeSubject.flashcards, strictExamLocked, distractionFree, shortcutsOpen]);

  // Helper to update the active subject cleanly
  const updateActiveSubject = (updater: (subj: SubjectHub) => SubjectHub) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === prev.activeSubjectId ? updater(s) : s)),
    }));
  };

  const updateSubjectById = (subjectId: string, updater: (subj: SubjectHub) => SubjectHub) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === subjectId ? updater(s) : s)),
    }));
  };

  // --- Handlers ---
  const handleSelectSubject = (subjectId: string) => {
    if (strictExamLocked) return;
    setState((prev) => ({ ...prev, activeSubjectId: subjectId }));
    setActiveCardIndex(0);
    setHintLevel(0);
  };

  const handleSelectView = (view: MainView) => {
    if (strictExamLocked && view !== 'probe_lek') return;
    setState((prev) => ({ ...prev, activeView: view }));
  };

  const handleToggleLanguage = (mode?: LanguageMode) => {
    setState((prev) => ({
      ...prev,
      languageMode: mode ?? (prev.languageMode === 'en_de' ? 'de_only' : 'en_de'),
    }));
  };

  const handleUpdateAccessibility = (patch: Partial<AccessibilityPrefs>) => {
    setState((prev) => ({
      ...prev,
      accessibility: { ...prev.accessibility, ...patch },
    }));
  };

  const handleChangeComplexity = (override: ComplexityOverride) => {
    setState((prev) => ({ ...prev, complexityOverride: override }));
  };

  const handleChangeEnergy = (energy: EnergyLevel) => {
    setState((prev) => ({ ...prev, energyLevel: energy }));
  };

  const handleUpdateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, userProfile: { ...prev.userProfile, ...patch } }));
  };

  const handleSelectPlan = (tier: PlanTier) => {
    setState((prev) => ({ ...prev, planTier: tier }));
  };

  const handleAddSubject = (name: string, unitName: string, accentColor: string) => {
    const germanName = name;
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const newHub: SubjectHub = {
      id,
      name,
      germanName,
      unitName,
      klasse: `Grade ${state.userProfile.classGrade || 8}`,
      accentColor,
      upcomingLekDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      standardCurriculumTopics: [unitName, 'Grundbegriffe & Definitionen', 'Anwendungsaufgaben'],
      sources: [
        {
          id: `src-${id}-1`,
          fileName: `${germanName}_Einfuehrung_Notizen.pdf`,
          shortCitation: 'Heft S. 1',
          type: 'pdf',
          uploadedAt: new Date().toISOString().slice(0, 10),
          citedCount: 1,
          pages: [
            {
              pageNumber: 1,
              heading: unitName,
              excerptDe: `Startnotizen für ${germanName}: ${unitName}. Lade weitere Arbeitsblätter oder Tafelbilder im Posteingang hoch.`,
              excerptEn: `Starter notes for ${name}: ${unitName}. Drop more worksheets or board scans in School Dump.`,
              formulas: [],
              fachbegriffe: [unitName],
            },
          ],
        },
      ],
      flashcards: [
        {
          id: `fc-${id}-1`,
          topicId: `t-${id}-1`,
          topicLabel: unitName,
          type: 'concept',
          frontDe: `Was ist der Kerngedanke von "${unitName}" in ${germanName}?`,
          frontEn: `What is the core idea of "${unitName}" in ${name}?`,
          backDe: `Fasse die Hauptregel und ein Beispiel aus [Heft S. 1] zusammen.`,
          backEn: `Summarize the core rule and one concrete example from [Heft S. 1].`,
          fachbegriffe: [unitName],
          hint1De: 'Überlege dir zuerst die Grunddefinition.',
          hint1En: 'Start with the core definition.',
          hint2De: 'Ergänze dann ein konkretes Beispiel.',
          hint2En: 'Then add one concrete example.',
          sourceId: `src-${id}-1`,
          sourceCitation: 'Heft S. 1',
          mastery: 'new',
          reviewCount: 0,
          whyCare: `Helps you connect ${unitName} to everyday situations and upcoming tests.`,
        },
      ],
      compareTables: [],
      activeExam: {
        id: `exam-${id}-1`,
        title: `Probe-LEK: ${unitName}`,
        date: new Date().toLocaleDateString('de-DE'),
        klasse: `Grade ${state.userProfile.classGrade || 8}`,
        studentName: state.userProfile.name,
        durationMinutes: 25,
        gradingMode: 'my_teacher',
        curveStrictness: 88,
        status: 'blank',
        tasks: [
          {
            aufgabeId: '1',
            operator: 'Erkläre',
            promptDe: `Erkläre die wichtigsten Grundlagen zum Thema ${unitName} anhand eines Beispiels.`,
            promptEn: `Explain the core basics of ${unitName} using one clear example.`,
            maxPoints: 4,
            awardedPoints: 0,
            answerStyle: 'lined',
            sourceCitation: 'Heft S. 1',
            studentAnswer: '',
            expectedSolution: `Strukturierte Erklärung zu ${unitName} mit Fachbegriffen und Beispiel.`,
            marks: [],
            estimatedMinutes: 8,
            toolsAllowed: { calculator: false, formulaSheet: false },
            rubricChecklist: ['Fachbegriffe korrekt genannt', 'Klare Begründung mit Beispiel'],
          },
        ],
      },
      teacherDna: {
        teacherName: `${germanName} · Standard Gymnasium`,
        nameOnPaper: false,
        pastPapersUploaded: [],
        favoredOperators: deduplicateFavoredOperators([
          { operator: 'Erkläre', weight: 'high' },
          { operator: 'Begründe', weight: 'medium' },
          { operator: 'Nenne', weight: 'low' },
        ]),
        typicalPointWeights: '3–4 P. per task',
        partialCreditHabit: 'balanced',
        rechenwegHalfPoint: true,
        folgefehlerFriendly: true,
        penalties: {
          missingUnit: -0.5,
          missingAntwortsatz: -1.0,
          unlabeledSketch: -0.5,
          vagueWording: -0.5,
          missingRechenweg: -1.0,
        },
        autoReadCurveStrictness: 88,
        autoReadTable: getGradeCurveThresholds(88),
        recurringPatterns: [
          'Upload 1–2 past graded LEKs or worksheets to calibrate Teacher DNA automatically.',
        ],
      },
      returnedTestAudit: {
        paperTitle: `Erste Rückgabe (${germanName})`,
        teacherWrittenTotal: 4,
        items: [
          {
            aufgabeId: '1',
            maxPoints: 4,
            teacherAwarded: 4,
            hasValidRechenweg: true,
            dependsOnPreviousWrongResult: false,
            methodCorrectAfterPreviousError: false,
            note: 'Sample baseline item.',
          },
        ],
      },
      predictorTopics: [
        {
          id: `t-${id}-1`,
          titleDe: unitName,
          titleEn: unitName,
          tier: 'high',
          whyDe: 'Aktuelles Hauptthema aus deinem Heft.',
          whyEn: 'Current core unit in your notebook.',
          sourceHits: 2,
          teacherDnaMatch: true,
          curriculumCore: true,
          homeworkStruggles: 0,
          mastery: 'new',
          postTestAppeared: null,
          connectedTo: [`t-${id}-2`],
          mapPos: { x: 160, y: 120 },
        },
        {
          id: `t-${id}-2`,
          titleDe: 'Grundbegriffe & Anwendung',
          titleEn: 'Core Terms & Application',
          tier: 'medium',
          whyDe: 'Typische Transferfrage am Ende einer LEK.',
          whyEn: 'Typical transfer question at the end of a quiz.',
          sourceHits: 1,
          teacherDnaMatch: true,
          curriculumCore: true,
          homeworkStruggles: 0,
          mastery: 'new',
          postTestAppeared: null,
          connectedTo: [],
          mapPos: { x: 380, y: 120 },
        },
        {
          id: `t-${id}-3`,
          titleDe: 'Überraschungs-Vergleichsaufgabe',
          titleEn: 'Wildcard Comparison Question',
          tier: 'wildcard',
          whyDe: 'Seltene Zusatzfrage zum Vergleich zweier Fälle.',
          whyEn: 'Occasional bonus question comparing two cases.',
          sourceHits: 1,
          teacherDnaMatch: false,
          curriculumCore: false,
          homeworkStruggles: 0,
          mastery: 'new',
          postTestAppeared: null,
          connectedTo: [],
          mapPos: { x: 560, y: 120 },
        },
      ],
      trapAlerts: [
        {
          id: `trap-${id}-1`,
          titleDe: 'Operator genau lesen',
          titleEn: 'Read the Command Verb Carefully',
          twistDe: 'Zwischen "Nenne" und "Erkläre" liegen volle Punkte für die Begründung.',
          twistEn: 'Between "State" and "Explain", full points require a clear reason.',
          counterMoveDe: 'Immer mit "weil..." oder einem konkreten Beispiel abschließen.',
          counterMoveEn: 'Always close with "because..." or one concrete example.',
          sourceCitation: 'Heft S. 1',
        },
      ],
      weakSpots: [
        {
          id: `ws-${id}-1`,
          originExam: `Starter (${germanName})`,
          aufgabeId: '1',
          korrekturzeichen: 'f',
          originalMistake: 'Begriff ohne Begründung genannt (−1,0 P.)',
          variationPromptDe: `Erkläre den Kernbegriff aus "${unitName}" in zwei klaren Sätzen mit Fachbegriff.`,
          variationPromptEn: `Explain the core concept of "${unitName}" in two clear sentences using exact terminology.`,
          expectedAnswerKey: unitName,
          hint: 'Bei „Erkläre“ immer Ursache und Wirkung mit einem konkreten Beispiel verknüpfen.',
          cleared: false,
          attempts: 0,
        },
      ],
      playTeacherChallenges: [
        {
          id: `ptc-${id}-1`,
          titleDe: `Starter Rotstift-Check: ${unitName}`,
          titleEn: `Starter Red-Pen Check: ${unitName}`,
          promptDe: `Finde den fehlenden Fachbegriff in dieser Schülerantwort zu ${unitName}.`,
          workedLines: [
            {
              id: `ptc-${id}-l1`,
              text: `${unitName} passiert einfach so, ohne dass man ein Gesetz braucht.`,
              hasError: true,
              errorType: 'f',
              correctFix: `${unitName} folgt einer klaren Fachregel, die man mit einem Beispiel begründet.`,
              explanation: 'Alltagssprache ohne Fachbegriff und Begründung kostet halbe bis volle Punkte.',
            },
            {
              id: `ptc-${id}-l2`,
              text: `Ein konkretes Beispiel aus [Heft S. 1] macht die Regel nachvollziehbar.`,
              hasError: false,
              correctFix: '',
              explanation: 'Korrekter Verweis auf ein Beispiel aus dem Unterricht.',
            },
          ],
          sourceCitation: 'Heft S. 1',
        },
      ],
      diagramExercises: [],
      memoryHooks: [
        {
          id: `mh-${id}-1`,
          term: unitName,
          hook: `3-Schritt-Check: Definition → Fachbegriff → Beispiel (${unitName}).`,
          sourceCitation: 'Heft S. 1',
        },
      ],
      oralQuestions: [
        {
          id: `oq-${id}-1`,
          promptDe: `Stell dir vor, du erklärst "${unitName}" in 30 Sekunden vor der Klasse. Wie startest du?`,
          promptEn: `Imagine explaining "${unitName}" in 30 seconds in front of the class. How do you start?`,
          expectedKeywords: [unitName, 'Beispiel'],
          modelAnswerDe: `Zuerst nenne ich den Grundbegriff zu ${unitName}, erkläre die Hauptregel und gebe ein konkretes Beispiel aus dem Unterricht.`,
          sourceCitation: 'Heft S. 1',
        },
      ],
      archive: [],
      catchUpPacks: [],
    };

    setState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, newHub],
      activeSubjectId: id,
      activeView: 'workspace',
    }));
  };

  const handleRateCardMastery = (cardId: string, level: MasteryLevel) => {
    updateActiveSubject((subj) => {
      const updatedCards = subj.flashcards.map((c) =>
        c.id === cardId
          ? {
              ...c,
              mastery: level,
              reviewCount: c.reviewCount + 1,
              lastReviewed: new Date().toISOString().slice(0, 10),
            }
          : c
      );
      const card = subj.flashcards.find((c) => c.id === cardId);
      const updatedTopics = card
        ? subj.predictorTopics.map((t) => (t.id === card.topicId ? { ...t, mastery: level } : t))
        : subj.predictorTopics;

      return {
        ...subj,
        flashcards: updatedCards,
        predictorTopics: updatedTopics,
      };
    });
  };

  const handleAddSource = (source: GroundedSource, autoFlashcards?: Flashcard[]) => {
    updateActiveSubject((subj) => ({
      ...subj,
      sources: [source, ...subj.sources],
      flashcards: autoFlashcards ? [...autoFlashcards, ...subj.flashcards] : subj.flashcards,
    }));
  };

  const handleInspectCitation = (citation: string) => {
    const clean = citation.replace(/[\[\]]/g, '').trim();
    const matched =
      activeSubject.sources.find(
        (s) =>
          clean.toLowerCase().includes(s.shortCitation.toLowerCase()) ||
          s.shortCitation.toLowerCase().includes(clean.toLowerCase())
      ) ?? activeSubject.sources[0];

    if (matched) {
      const pageMatch = clean.match(/S\.\s*(\d+)/i);
      setPreviewSource({
        source: matched,
        pageNumber: pageMatch ? Number(pageMatch[1]) : matched.pages[0]?.pageNumber ?? 1,
      });
    }
  };

  const handleMarkHomeworkStruggle = (sourceId: string) => {
    updateActiveSubject((subj) => {
      let targetTopicId: string | undefined;
      let nextStruggleCount = 1;
      const updatedSources = subj.sources.map((src) => {
        if (src.id !== sourceId) return src;
        nextStruggleCount = (src.homeworkStruggleCount ?? 0) + 1;
        targetTopicId = src.homeworkTopicId ?? subj.predictorTopics[0]?.id;
        return { ...src, homeworkStruggleCount: nextStruggleCount };
      });

      const updatedTopics = targetTopicId
        ? applyHomeworkStruggleBump(subj.predictorTopics, targetTopicId)
        : subj.predictorTopics;

      const src = subj.sources.find((s) => s.id === sourceId);
      const updatedWeakSpots =
        nextStruggleCount >= 2 && src
          ? [buildSubjectAwareHomeworkWeakSpot(subj, src), ...subj.weakSpots]
          : subj.weakSpots;

      return {
        ...subj,
        sources: updatedSources,
        predictorTopics: updatedTopics,
        weakSpots: updatedWeakSpots,
      };
    });
  };

  const handleUpdateExam = (exam: ProbeLEKExam, addToArchive = false) => {
    updateActiveSubject((subj) => {
      let nextArchive = subj.archive;
      if (addToArchive && exam.status === 'graded') {
        const summary = calculateExamSummary(exam);
        nextArchive = [
          ...subj.archive,
          {
            id: `arch-${Date.now()}`,
            title: exam.title,
            date: new Date().toISOString().slice(0, 10),
            awardedPoints: summary.totalAwarded,
            maxPoints: summary.totalMax,
            note: summary.note,
            sillyPointsLost: summary.sillyPointsLost,
            examSnapshot: exam,
          },
        ];
      }

      let nextWeakSpots = subj.weakSpots;
      if (addToArchive && exam.status === 'graded') {
        const missedMarks = exam.tasks.flatMap((t) =>
          t.marks
            .filter((m) => m.penalty < 0 && !m.folgefehler)
            .map((m) => ({ task: t, mark: m }))
        );
        if (missedMarks.length > 0) {
          const newest = missedMarks.slice(0, 2).map(({ task, mark }, i) => ({
            id: `ws-exam-${Date.now()}-${i}`,
            originExam: exam.title,
            aufgabeId: task.aufgabeId,
            korrekturzeichen: mark.korrekturzeichen,
            originalMistake: mark.whatWentWrong ?? mark.ruleToRemember,
            variationPromptDe: `Neue Variation zu Aufgabe ${task.aufgabeId} (${task.operator}): Löse eine frische Abwandlung mit Fokus auf "${mark.ruleToRemember}".`,
            variationPromptEn: `Fresh variation of Aufgabe ${task.aufgabeId} (${task.operator}): Solve a fresh variant focusing on "${mark.ruleToRemember}".`,
            expectedAnswerKey: mark.fullPointExample.slice(0, 20),
            hint: mark.ruleToRemember,
            cleared: false,
            attempts: 0,
          }));
          nextWeakSpots = [...newest, ...subj.weakSpots];
        }
      }

      return {
        ...subj,
        activeExam: exam,
        archive: nextArchive,
        weakSpots: nextWeakSpots,
      };
    });
  };

  const handleUpdateTeacherDna = (dna: TeacherDnaProfile) => {
    updateActiveSubject((subj) => ({
      ...subj,
      teacherDna: {
        ...dna,
        favoredOperators: deduplicateFavoredOperators(dna.favoredOperators),
      },
      activeExam: {
        ...subj.activeExam,
        curveStrictness: dna.autoReadCurveStrictness,
      },
    }));
  };

  const handleImportTeacherDnaProfiles = (
    profiles: RealTeacherCardProfile[],
    sourceNote: string
  ) => {
    setState((prev) => {
      const updatedSubjects = prev.subjects.map((subj) => {
        const subjectLower = subj.name.toLowerCase();
        const germanLower = subj.germanName.toLowerCase();
        const matching = profiles.filter((p) => {
          const pSubj = p.subject.toLowerCase();
          if (subjectLower.includes('phys') || germanLower.includes('phys')) return pSubj.includes('phys');
          if (subjectLower.includes('math')) return pSubj.includes('math');
          if (subjectLower.includes('germ') || germanLower.includes('deutsch')) return pSubj.includes('deutsch') || pSubj.includes('germ');
          if (subjectLower.includes('engl')) return pSubj.includes('engl');
          if (subjectLower.includes('bio')) return pSubj.includes('bio');
          if (subjectLower.includes('hist') || germanLower.includes('geschicht')) return pSubj.includes('geschicht') || pSubj.includes('hist');
          if (germanLower.includes('polit')) return pSubj.includes('polit');
          if (germanLower.includes('wat')) return pSubj.includes('wat');
          return pSubj.includes(subjectLower) || pSubj.includes(germanLower);
        });
        if (matching.length === 0) return subj;

        const first = matching[0];
        const validOps = ['Nenne', 'Beschreibe', 'Erkläre', 'Begründe', 'Berechne', 'Beurteile'] as const;
        const mappedOps = deduplicateFavoredOperators(
          first.operators.map((op, i) => {
            const found = validOps.find((v) => op.toLowerCase().includes(v.toLowerCase().slice(0, 5))) ?? 'Erkläre';
            return {
              operator: found,
              weight: i < 2 ? ('high' as const) : i < 4 ? ('medium' as const) : ('low' as const),
            };
          })
        );

        return {
          ...subj,
          teacherDna: {
            ...subj.teacherDna,
            teacherName: first.nameOnPaper && first.teacher ? first.teacher : first.subject,
            nameOnPaper: first.nameOnPaper,
            sourceProvenance: sourceNote,
            gradesSeen: first.gradesSeen,
            halfPointHabitText: first.halfPointHabit,
            printedCurveNote: first.curve,
            marginCodesSeen: first.marginCodes ?? subj.teacherDna.marginCodesSeen,
            freePointsChecklist: first.freePoints,
            subProfiles: matching,
            activeSubProfileId: first.id,
            favoredOperators: mappedOps.length > 0 ? mappedOps : subj.teacherDna.favoredOperators,
            recurringPatterns: [
              first.highLikelihood,
              first.nightBeforeSummary,
              ...first.traps.slice(0, 3),
            ],
          },
        };
      });
      return { ...prev, subjects: updatedSubjects };
    });
  };

  const handleGeneratePredictedExam = async () => {
    setGeneratingExam(true);
    try {
      const examRes = await generatePredictedProbeLek(activeSubject);
      const newExam = examRes.data;
      updateActiveSubject((subj) => ({
        ...subj,
        activeExam: {
          ...newExam,
          studentName: state.userProfile.name,
          klasse: `Grade ${state.userProfile.classGrade || 8}`,
        },
      }));
      setState((prev) => ({ ...prev, activeView: 'probe_lek' }));
    } finally {
      setGeneratingExam(false);
    }
  };

  const handleBumpHomeworkStruggleTopic = (topicId: string) => {
    updateActiveSubject((subj) => ({
      ...subj,
      predictorTopics: applyHomeworkStruggleBump(subj.predictorTopics, topicId),
    }));
  };

  const handleSubmitPostTestFeedback = (appearedTopicIds: string[]) => {
    updateActiveSubject((subj) => ({
      ...subj,
      predictorTopics: applyPostTestFeedback(subj.predictorTopics, new Set(appearedTopicIds)),
    }));
  };

  const handleClearWeakSpot = (weakSpotId: string) => {
    updateActiveSubject((subj) => ({
      ...subj,
      weakSpots: subj.weakSpots.map((w) =>
        w.id === weakSpotId ? { ...w, cleared: true, attempts: w.attempts + 1 } : w
      ),
    }));
  };

  const handleUpdateWeakSpotVariation = (
    weakSpotId: string,
    patch: {
      variationPromptDe: string;
      variationPromptEn: string;
      expectedAnswerKey: string;
      hint: string;
    }
  ) => {
    updateActiveSubject((subj) => ({
      ...subj,
      weakSpots: subj.weakSpots.map((w) =>
        w.id === weakSpotId ? { ...w, ...patch, cleared: false } : w
      ),
    }));
  };

  const handleAddFlashcardAndBoostPredictor = (card: Flashcard, topicTitle: string) => {
    updateActiveSubject((subj) => {
      const bumpedTopics = subj.predictorTopics.map((t, idx) =>
        idx === 0 || t.titleDe.toLowerCase().includes(topicTitle.toLowerCase())
          ? { ...t, tier: 'high' as const, sourceHits: t.sourceHits + 1 }
          : t
      );
      return {
        ...subj,
        flashcards: [card, ...subj.flashcards],
        predictorTopics: bumpedTopics,
      };
    });
  };

  const handleAddFlashcardDirect = (card: Flashcard) => {
    updateActiveSubject((subj) => ({
      ...subj,
      flashcards: [card, ...subj.flashcards],
    }));
  };

  const handleAddGap = (gap: GapSuggestion) => {
    const f101Sources = hubGroundedToSources(activeSubject.sources, activeSubject.id);
    const unitId = subjectById(toF101Subject(activeSubject.id)).unitId;
    if (!canAddAiSource(f101Sources, unitId)) return;
    const filed = gapToGroundedSource(gap);
    updateActiveSubject((subj) => ({
      ...subj,
      sources: [filed, ...subj.sources],
      flashcards: [
        {
          id: `fc-${gap.sourceId}`,
          topicId: gap.sourceId,
          topicLabel: gap.missingSubtopic,
          type: 'compare',
          frontDe: `Erkläre ${gap.missingSubtopic} für eine Vergleichsaufgabe.`,
          frontEn: `Explain ${gap.missingSubtopic} for a comparison exam task.`,
          backDe: gap.previewExcerpt,
          backEn: gap.previewExcerpt,
          fachbegriffe: [gap.missingSubtopic],
          hint1De: 'Nenne beide Seiten und die Organellen.',
          hint1En: 'Name both sides and the organelles.',
          hint2De: 'Schließe mit dem letzten geforderten Teil.',
          hint2En: 'Finish with the last required part.',
          sourceId: gap.sourceId,
          sourceCitation: filed.shortCitation,
          mastery: 'new',
          reviewCount: 0,
          whyCare: gap.whyItHelpsGrade,
        },
        ...subj.flashcards,
      ],
    }));
    setGapSuggestions((gaps) =>
      gaps.map((item) => (item.sourceId === gap.sourceId ? { ...item, status: 'added' } : item)),
    );
  };

  const handleSkipGap = (gap: GapSuggestion) => {
    setGapSuggestions((gaps) =>
      gaps.map((item) =>
        item.sourceId === gap.sourceId
          ? { ...item, skipCount: item.skipCount + 1, status: 'skipped' }
          : item,
      ),
    );
  };

  const handleAddMemoryHook = (hook: MemoryHook) => {
    updateActiveSubject((subj) => ({
      ...subj,
      memoryHooks: [hook, ...subj.memoryHooks],
    }));
  };

  const handleSavePodcast = (podcast: {
    title: string;
    durationLabel: string;
    lines: PodcastLine[];
  }) => {
    updateActiveSubject((subj) => ({
      ...subj,
      lastPodcast: podcast,
    }));
  };

  const handleAddCatchUpPack = (pack: CatchUpPack) => {
    updateActiveSubject((subj) => ({
      ...subj,
      catchUpPacks: [pack, ...subj.catchUpPacks],
    }));
  };

  const handleUpdateDriveBackup = (drive: DriveBackupState) => {
    setState((prev) => ({ ...prev, driveBackup: drive }));
  };

  const handleImportBackupJson = (imported: AppState) => {
    setState(imported);
  };

  // --- Inbox (F02, F03, F11) handlers ---
  const handleAddInboxItem = (item: InboxItem) => {
    setState((prev) => ({
      ...prev,
      inboxItems: [item, ...prev.inboxItems],
    }));
  };

  const handleUpdateInboxItem = (id: string, patch: Partial<InboxItem>) => {
    setState((prev) => ({
      ...prev,
      inboxItems: prev.inboxItems.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const handleFileItemToSubject = (item: InboxItem, subjectId: string) => {
    const newSource: GroundedSource = {
      id: `src-inbox-${item.id}`,
      fileName: item.fileName,
      shortCitation: `Inbox ${item.detectedDate.slice(5)}`,
      type: item.detectedDocType,
      uploadedAt: item.detectedDate,
      citedCount: 1,
      previewImageDataUrl: item.imageDataUrl,
      pages: [
        {
          pageNumber: 1,
          heading: item.detectedTopic,
          excerptDe: item.previewSnippet,
          excerptEn: item.previewSnippet,
          formulas: [],
          fachbegriffe: [item.detectedTopic],
        },
      ],
    };

    updateSubjectById(subjectId, (subj) => ({
      ...subj,
      sources: [newSource, ...subj.sources],
    }));
    setGapSuggestions((gaps) => {
      const f101 = toF101Subject(subjectId);
      const unitId = subjectById(f101).unitId;
      const subject = state.subjects.find((item) => item.id === subjectId);
      const nextSources = hubGroundedToSources(
        [newSource, ...(subject?.sources ?? [])],
        subjectId,
      );
      return markStaleIfCovered(resetSkipsAfterUpload(gaps, unitId), nextSources);
    });

    setState((prev) => ({
      ...prev,
      inboxItems: prev.inboxItems.map((it) =>
        it.id === item.id
          ? { ...it, detectedSubjectId: subjectId, status: 'auto_filed' }
          : it
      ),
    }));
  };

  const handleKeepSharpest = (duplicateId: string) => {
    setState((prev) => ({
      ...prev,
      inboxItems: prev.inboxItems.map((it) =>
        it.id === duplicateId ? { ...it, status: 'dismissed' } : it
      ),
    }));
  };

  const handleMergeDuplicate = (duplicateId: string) => {
    setState((prev) => ({
      ...prev,
      inboxItems: prev.inboxItems.map((it) =>
        it.id === duplicateId ? { ...it, status: 'merged' } : it
      ),
    }));
  };

  const handleResolveDiffAlert = (alertId: string) => {
    setState((prev) => ({
      ...prev,
      inboxItems: prev.inboxItems.map((it) => ({
        ...it,
        notesDiffAlerts: it.notesDiffAlerts?.map((a) =>
          a.id === alertId ? { ...a, resolved: true } : a
        ),
      })),
    }));
  };

  // --- Tutor (F38–F40) handler ---
  const handleAppendTutorMessages = (subjectId: string, messages: TutorMessage[]) => {
    setState((prev) => ({
      ...prev,
      tutorHistoryBySubject: {
        ...prev.tutorHistoryBySubject,
        [subjectId]: [...(prev.tutorHistoryBySubject[subjectId] ?? []), ...messages],
      },
    }));
  };

  // --- Auto-replan from Mistake Review (F42) ---
  const handleAutoRebuildPlan = (missedTopics: string[]) => {
    updateActiveSubject((subj) => ({
      ...subj,
      predictorTopics: subj.predictorTopics.map((t, i) =>
        missedTopics.some(
          (mt) =>
            t.titleDe.toLowerCase().includes(mt.toLowerCase()) ||
            mt.toLowerCase().includes(t.titleDe.toLowerCase().slice(0, 6))
        ) || i === 0
          ? { ...t, tier: 'high', mastery: 'shaky' }
          : t
      ),
    }));
    setState((prev) => ({ ...prev, activeView: 'daily_flow' }));
  };

  // --- Daily Flow v2.0 handlers (F77–F94) ---
  const handleUpdateLernzettelLock = (lock: LernzettelLock) => {
    setState((prev) => ({ ...prev, lernzettelLock: lock }));
  };

  const handleToggleStreakFreeze = () => {
    setState((prev) => ({ ...prev, streakFreezeActive: !prev.streakFreezeActive }));
  };

  const handleCreateStudyRoom = (name: string) => {
    const code = `STDY-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const newRoom: StudyRoom = {
      id: `room-${Date.now()}`,
      name: name.trim() || `${activeSubject.name} Study Group`,
      subjectId: activeSubject.id,
      inviteCode: code,
      members: [state.userProfile.name],
      sharedCardsCount: Math.min(12, safeArray(activeSubject.flashcards).length),
      sharedBlankLekTitle: activeSubject.activeExam.title,
    };
    setState((prev) => ({ ...prev, studyRooms: [newRoom, ...prev.studyRooms] }));
  };

  const handleJoinStudyRoom = (inviteCode: string) => {
    const clean = inviteCode.trim().toUpperCase();
    if (!clean) return;
    setState((prev) => {
      const exists = prev.studyRooms.some((r) => r.inviteCode.toUpperCase() === clean);
      if (exists) {
        return {
          ...prev,
          studyRooms: prev.studyRooms.map((r) =>
            r.inviteCode.toUpperCase() === clean &&
            r.members.length < 4 &&
            !r.members.includes(prev.userProfile.name)
              ? { ...r, members: [...r.members, prev.userProfile.name] }
              : r
          ),
        };
      }
      return {
        ...prev,
        studyRooms: [
          {
            id: `room-join-${Date.now()}`,
            name: `Invited Room (${clean})`,
            subjectId: activeSubject.id,
            inviteCode: clean,
            members: ['Classmate', state.userProfile.name],
            sharedCardsCount: 8,
            sharedBlankLekTitle: activeSubject.activeExam.title,
          },
          ...prev.studyRooms,
        ],
      };
    });
  };

  const handleSaveOfflinePack = () => {
    const stamp = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    setState((prev) => ({ ...prev, offlinePackCachedAt: `Today ${stamp}` }));
  };

  const handleUpdateHomeworkEstimates = (items: HomeworkEstimateItem[]) => {
    setState((prev) => ({ ...prev, homeworkEstimates: items }));
  };

  // Top-bar Focus Timer label (Bug #5: "Focus · 24:10")
  const mm = String(Math.floor(studySecondsLeft / 60)).padStart(2, '0');
  const ss = String(studySecondsLeft % 60).padStart(2, '0');
  const studyBlockLabel = `Focus · ${mm}:${ss}`;

  const showRightSourcesRail =
    !distractionFree && state.activeView !== 'probe_lek' && state.activeView !== 'home';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6] transition-colors duration-200">
      {/* F86 Reading Ruler Spotlight */}
      {state.accessibility.readingRulerActive && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-30 reading-ruler-dim no-print"
            style={{ height: Math.max(0, rulerY - 38) }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 reading-ruler-dim no-print"
            style={{ top: rulerY + 38 }}
          />
        </>
      )}

      {/* F87 Distraction-Free Full-Screen Exit Control */}
      {distractionFree && (
        <div className="fixed top-3 right-3 z-40 no-print">
          <button
            type="button"
            onClick={() => setDistractionFree(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] shadow-sm hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Exit Focus (F)</span>
          </button>
        </div>
      )}

      {/* WCAG 2.1 AA Skip-to-Content Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-[6px] focus:bg-[#1C1B19] focus:text-[#F7F6F2] dark:focus:bg-[#F0EDE6] dark:focus:text-[#161513] focus:text-xs focus:font-semibold"
      >
        {state.languageMode === 'de_only' ? 'Zum Hauptinhalt springen' : 'Skip to content'}
      </a>

      {/* Top Bar */}
      {!distractionFree && (
        <TopBar
          subject={activeSubject}
          activeView={state.activeView}
          languageMode={state.languageMode}
          onToggleLanguage={handleToggleLanguage}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onSelectView={handleSelectView}
          studyBlockLabel={studyBlockLabel}
          studyBlockRunning={studyRunning}
          onToggleStudyBlock={() => setStudyRunning((r) => !r)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenMobileSources={() => setMobileSourcesOpen(true)}
          strictExamLocked={strictExamLocked}
          userProfile={state.userProfile}
          adaptiveMode={adaptiveMode}
          complexityOverride={state.complexityOverride}
          onChangeComplexity={handleChangeComplexity}
          energyLevel={state.energyLevel}
          onChangeEnergy={handleChangeEnergy}
          accessibility={state.accessibility}
          onUpdateAccessibility={handleUpdateAccessibility}
          planTier={state.planTier}
          distractionFree={distractionFree}
          onToggleDistractionFree={() => setDistractionFree((prev) => !prev)}
          tutorOpen={tutorOpen}
          onToggleTutor={() => setTutorOpen((o) => !o)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenAccount={(tab = 'account') => setAccountModal({ open: true, tab })}
          onOpenConsent={() => setConsentOpen(true)}
        />
      )}

      {/* Main Layout */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Edge Rail (>= 768px): 54px hover/focus overlay or 248px pinned docked */}
        {!distractionFree && (
          <div className="hidden md:flex no-print">
            <SubjectSidebar
              subjects={state.subjects}
              activeSubjectId={activeSubject.id}
              activeView={state.activeView}
              activeDailySubTab={dailyFlowInitialTab}
              languageMode={state.languageMode}
              strictExamLocked={strictExamLocked}
              showPowerTools={state.showPowerTools}
              onTogglePowerTools={() =>
                setState((prev) => ({ ...prev, showPowerTools: !prev.showPowerTools }))
              }
              inboxPendingCount={inboxPendingCount}
              planTier={state.planTier}
              theme={theme}
              onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              tutorOpen={tutorOpen}
              onToggleTutor={() => setTutorOpen((o) => !o)}
              onOpenSources={() => setMobileSourcesOpen(true)}
              activeSourceCount={safeArray(activeSubject.sources).length}
              onOpenTimetable={() => {
                setDailyFlowInitialTab('timetable');
                handleSelectView('daily_flow');
              }}
              onOpenSpickzettel={() => {
                setDailyFlowInitialTab('spickzettel');
                handleSelectView('daily_flow');
              }}
              onOpenDailyFlowOverview={() => {
                setDailyFlowInitialTab('overview');
                handleSelectView('daily_flow');
              }}
              onOpenInbox={() => setInboxOpen(true)}
              onOpenAccount={(tab = 'account') => setAccountModal({ open: true, tab })}
              onSelectSubject={handleSelectSubject}
              onSelectView={handleSelectView}
              onAddSubject={handleAddSubject}
              desktopEdgeRail
              pinned={sidebarPinned}
              onTogglePinned={() => setSidebarPinned((p) => !p)}
            />
          </div>
        )}

        {/* Center Main Content Area */}
        <main id="main-content" className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-5 pb-20 md:pb-6 overflow-y-auto overflow-x-clip">
          <ErrorBoundary
            resetKey={`${activeSubject.id}:${state.activeView}`}
            onResetToSafe={() =>
              setState((prev) => ({
                ...prev,
                activeSubjectId: 'physics',
                activeView: 'workspace',
              }))
            }
          >
            <Suspense fallback={<PaperSkeleton />}>
              {state.activeView === 'home' && (
                <SimpleHomeView
                  subject={activeSubject}
                  subjects={state.subjects}
                  userProfile={state.userProfile}
                  adaptiveMode={adaptiveMode}
                  onChangeDensity={setDensityOverride}
                  complexityOverride={state.complexityOverride}
                  onChangeComplexity={handleChangeComplexity}
                  energyLevel={state.energyLevel}
                  onChangeEnergy={handleChangeEnergy}
                  languageMode={state.languageMode}
                  streakDays={state.streakDays}
                  streakFreezeActive={state.streakFreezeActive}
                  onToggleStreakFreeze={handleToggleStreakFreeze}
                  inboxPendingCount={inboxPendingCount}
                  showPowerTools={state.showPowerTools}
                  onTogglePowerTools={() =>
                    setState((prev) => ({ ...prev, showPowerTools: !prev.showPowerTools }))
                  }
                  onOpenInbox={() => setInboxOpen(true)}
                  onOpenAccount={(tab?: string) =>
                    setAccountModal({ open: true, tab: tab === 'plans' ? 'plans' : 'account' })
                  }
                  onSelectSubject={handleSelectSubject}
                  onSelectView={handleSelectView}
                  onOpenTutor={() => setTutorOpen(true)}
                  onOpenScanner={() => setScannerOpen(true)}
                  onOpenSpickzettel={() => {
                    setDailyFlowInitialTab('spickzettel');
                    handleSelectView('daily_flow');
                  }}
                  onQuickAskTutor={(prompt: string) => {
                    setPendingTutorPrompt(prompt);
                    setTutorOpen(true);
                  }}
                  onOpenLegal={(page) =>
                    handleSelectView(page === 'impressum' ? 'legal_impressum' : 'legal_datenschutz')
                  }
                  onOpenConsent={() => setConsentOpen(true)}
                  onOpenCreate={() => setCreateOpen(true)}
                  onOpenChatHistory={() => setChatHistoryOpen(true)}
                />
              )}

              {state.activeView === 'workspace' && (
                <StudyWorkspaceView
                  subject={activeSubject}
                  languageMode={state.languageMode}
                  streakDays={state.streakDays}
                  survivalModeActive={survivalModeActive}
                  onToggleSurvivalMode={() =>
                    setState((prev) => ({
                      ...prev,
                      survivalModeOverride: !survivalModeActive,
                    }))
                  }
                  activeCardIndex={activeCardIndex}
                  hintLevel={hintLevel}
                  onSetHintLevel={setHintLevel}
                  onNextCard={() => {
                    setActiveCardIndex(
                      (idx) => (idx + 1) % Math.max(1, safeArray(activeSubject.flashcards).length)
                    );
                    setHintLevel(0);
                  }}
                  onRateCardMastery={handleRateCardMastery}
                  onInspectCitation={(source, pageNumber) => setPreviewSource({ source, pageNumber })}
                  onJumpToActiveMode={(mode) => {
                    setActiveLearningMode(mode as ActiveModeId);
                    handleSelectView('active_learning');
                  }}
                  onOpenMorningWarmup={() => setMorningWarmupOpen(true)}
                  onOpenPredictor={() => handleSelectView('lek_predictor')}
                  onAddFlashcard={handleAddFlashcardDirect}
                  adaptiveMode={adaptiveMode}
                  complexityOverride={state.complexityOverride}
                  energyLevel={state.energyLevel}
                />
              )}

              {state.activeView === 'probe_lek' && (
                <ProbeLekView
                  subject={activeSubject}
                  allSubjects={state.subjects}
                  languageMode={state.languageMode}
                  strictExamLocked={strictExamLocked}
                  onSetStrictExamLocked={setStrictExamLocked}
                  onUpdateExam={handleUpdateExam}
                  userProfile={state.userProfile}
                  onOpenMistakePodcast={() => {
                    setActiveLearningMode('podcast');
                    handleSelectView('active_learning');
                  }}
                  onAutoRebuildPlan={handleAutoRebuildPlan}
                />
              )}

              {state.activeView === 'teacher_dna' && (
                <TeacherDnaView
                  subject={activeSubject}
                  languageMode={state.languageMode}
                  onUpdateTeacherDna={handleUpdateTeacherDna}
                  onToggleGradingMode={(mode) =>
                    updateActiveSubject((subj) => ({
                      ...subj,
                      activeExam: { ...subj.activeExam, gradingMode: mode },
                    }))
                  }
                  onUpdateReturnedAudit={(audit) =>
                    updateActiveSubject((subj) => ({
                      ...subj,
                      returnedTestAudit: audit,
                    }))
                  }
                  onImportTeacherDnaProfiles={(profiles) =>
                    handleImportTeacherDnaProfiles(profiles, 'Imported Teacher DNA')
                  }
                />
              )}

              {state.activeView === 'lek_predictor' && (
                <LekPredictorView
                  subject={activeSubject}
                  languageMode={state.languageMode}
                  onGeneratePredictedExam={handleGeneratePredictedExam}
                  onBumpHomeworkStruggle={handleBumpHomeworkStruggleTopic}
                  onSubmitPostTestFeedback={handleSubmitPostTestFeedback}
                  generatingExam={generatingExam}
                />
              )}

              {state.activeView === 'active_learning' && (
                <ActiveLearningView
                  subject={activeSubject}
                  languageMode={state.languageMode}
                  initialMode={activeLearningMode}
                  onRateCardMastery={handleRateCardMastery}
                  onClearWeakSpot={handleClearWeakSpot}
                  onUpdateWeakSpotVariation={handleUpdateWeakSpotVariation}
                  onAddFlashcardAndBoostPredictor={handleAddFlashcardAndBoostPredictor}
                  onAddMemoryHook={handleAddMemoryHook}
                  onSavePodcast={handleSavePodcast}
                />
              )}

              {state.activeView === 'daily_flow' && (
                <DailyFlowView
                  appState={state}
                  subject={activeSubject}
                  languageMode={state.languageMode}
                  survivalModeActive={survivalModeActive}
                  onToggleSurvivalMode={() =>
                    setState((prev) => ({
                      ...prev,
                      survivalModeOverride: !survivalModeActive,
                    }))
                  }
                  onUpdateLekDate={(date) =>
                    updateActiveSubject((subj) => ({ ...subj, upcomingLekDate: date }))
                  }
                  studyPhase={studyPhase}
                  studySecondsLeft={studySecondsLeft}
                  studyRunning={studyRunning}
                  onSelectStudyPhase={(phase) => {
                    setStudyPhase(phase);
                    setStudyRunning(false);
                    setStudySecondsLeft(phase === 'drill' ? 30 * 60 : 15 * 60);
                  }}
                  onToggleStudyRunning={() => setStudyRunning((r) => !r)}
                  onResetStudyBlock={() => {
                    setStudyRunning(false);
                    setStudySecondsLeft(studyPhase === 'drill' ? 30 * 60 : 15 * 60);
                  }}
                  onOpenMorningWarmup={() => setMorningWarmupOpen(true)}
                  onAddCatchUpPack={handleAddCatchUpPack}
                  onUpdateDriveBackup={handleUpdateDriveBackup}
                  onImportBackupJson={handleImportBackupJson}
                  lernzettelLock={state.lernzettelLock}
                  onUpdateLernzettelLock={handleUpdateLernzettelLock}
                  streakFreezeActive={state.streakFreezeActive}
                  onToggleStreakFreeze={handleToggleStreakFreeze}
                  studyRooms={state.studyRooms}
                  onCreateStudyRoom={handleCreateStudyRoom}
                  onJoinStudyRoom={handleJoinStudyRoom}
                  offlinePackSavedAt={state.offlinePackCachedAt}
                  onSaveOfflinePack={handleSaveOfflinePack}
                  userProfile={state.userProfile}
                  homeworkEstimates={state.homeworkEstimates}
                  onUpdateHomeworkEstimates={handleUpdateHomeworkEstimates}
                  initialSubTab={dailyFlowInitialTab}
                  onSubTabChange={setDailyFlowInitialTab}
                  onSelectSubject={handleSelectSubject}
                />
              )}

              {state.activeView === 'whiteboard' && (
                <WhiteboardView
                  subject={activeSubject}
                  languageMode={state.languageMode}
                  onExit={() => handleSelectView('home')}
                />
              )}

              {state.activeView === 'study_plan' && (
                <StudyPlanWizardView
                  subjects={state.subjects}
                  activeSubject={activeSubject}
                  languageMode={state.languageMode}
                  onStartSession={(subjId) => {
                    handleSelectSubject(subjId);
                    handleSelectView('quiz');
                  }}
                  onBack={() => handleSelectView('home')}
                />
              )}

              {state.activeView === 'quiz' && (
                <FocusedQuizRunner
                  subject={activeSubject}
                  languageMode={state.languageMode}
                  onExportToFlashcards={(frontDe, backDe) => {
                    handleAddFlashcardDirect({
                      id: `fc-quiz-${Date.now()}`,
                      topicId: activeSubject.predictorTopics[0]?.id || 'quiz',
                      topicLabel: activeSubject.unitName,
                      type: 'concept',
                      frontDe,
                      frontEn: frontDe,
                      backDe,
                      backEn: backDe,
                      fachbegriffe: [activeSubject.germanName],
                      hint1De: 'Aus dem Fokus-Quiz gespeichert.',
                      hint1En: 'Saved from Focused Quiz.',
                      hint2De: 'Achte auf genaue Fachbegriffe.',
                      hint2En: 'Use exact terminology.',
                      sourceId: activeSubject.sources[0]?.id || 'src-quiz',
                      sourceCitation: activeSubject.sources[0]?.shortCitation || 'Heft S. 1',
                      mastery: 'shaky',
                      reviewCount: 0,
                    });
                  }}
                  onExit={() => handleSelectView('home')}
                />
              )}

              {(state.activeView === 'legal_impressum' || state.activeView === 'legal_datenschutz') && (
                <LegalPagesView
                  page={state.activeView === 'legal_impressum' ? 'impressum' : 'datenschutz'}
                  languageMode={state.languageMode}
                  onSwitchPage={(p) =>
                    handleSelectView(p === 'impressum' ? 'legal_impressum' : 'legal_datenschutz')
                  }
                  onBack={() => handleSelectView('home')}
                  onOpenConsent={() => setConsentOpen(true)}
                />
              )}
            </Suspense>
          </ErrorBoundary>
        </main>

        {/* Right Grounded Sources Drawer (NotebookLM-style, now includes Copy NotebookLM Prompt) */}
        {showRightSourcesRail && (
          <div className="hidden xl:block no-print">
            <Suspense fallback={null}>
            <SourcesDrawer
              subject={activeSubject}
              languageMode={state.languageMode}
              lernzettelLock={state.lernzettelLock}
              notesDiffAlerts={subjectDiffAlerts}
              onResolveDiffAlert={handleResolveDiffAlert}
              onOpenScanner={() => setScannerOpen(true)}
              onInspectSource={(source, pageNumber) => setPreviewSource({ source, pageNumber })}
              onMarkHomeworkStruggle={handleMarkHomeworkStruggle}
              gaps={gapSuggestions}
              examLock={strictExamLocked}
              grade={state.userProfile.classGrade}
              onAddGap={handleAddGap}
              onSkipGap={handleSkipGap}
            />
            </Suspense>
          </div>
        )}
      </div>

      {/* Mobile Left Nav Drawer (< 768px) */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex bg-black/40 no-print animate-backdrop-in">
          <SubjectSidebar
            subjects={state.subjects}
            activeSubjectId={activeSubject.id}
            activeView={state.activeView}
            activeDailySubTab={dailyFlowInitialTab}
            languageMode={state.languageMode}
            strictExamLocked={strictExamLocked}
            showPowerTools={state.showPowerTools}
            onTogglePowerTools={() =>
              setState((prev) => ({ ...prev, showPowerTools: !prev.showPowerTools }))
            }
            inboxPendingCount={inboxPendingCount}
            planTier={state.planTier}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            tutorOpen={tutorOpen}
            onToggleTutor={() => {
              setMobileNavOpen(false);
              setTutorOpen((o) => !o);
            }}
            onOpenSources={() => {
              setMobileNavOpen(false);
              setMobileSourcesOpen(true);
            }}
            activeSourceCount={safeArray(activeSubject.sources).length}
            onOpenTimetable={() => {
              setDailyFlowInitialTab('timetable');
              handleSelectView('daily_flow');
              setMobileNavOpen(false);
            }}
            onOpenSpickzettel={() => {
              setDailyFlowInitialTab('spickzettel');
              handleSelectView('daily_flow');
              setMobileNavOpen(false);
            }}
            onOpenDailyFlowOverview={() => {
              setDailyFlowInitialTab('overview');
              handleSelectView('daily_flow');
              setMobileNavOpen(false);
            }}
            studyBlockLabel={studyBlockLabel}
            studyBlockRunning={studyRunning}
            onToggleStudyBlock={() => setStudyRunning((r) => !r)}
            onOpenInbox={() => {
              setMobileNavOpen(false);
              setInboxOpen(true);
            }}
            onOpenAccount={(tab = 'account') => {
              setMobileNavOpen(false);
              setAccountModal({ open: true, tab });
            }}
            onSelectSubject={handleSelectSubject}
            onSelectView={handleSelectView}
            onAddSubject={handleAddSubject}
            onCloseMobile={() => setMobileNavOpen(false)}
          />
          <button
            type="button"
            aria-label="Close navigation backdrop"
            className="flex-1"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Grounded Sources Slide-Over Drawer (opened on mobile/tablet OR from sidebar Sources on Home/Probe-LEK) */}
      {mobileSourcesOpen && !strictExamLocked && (
        <div
          className={`fixed inset-0 z-50 flex justify-end bg-black/40 no-print animate-backdrop-in ${
            showRightSourcesRail ? 'xl:hidden' : ''
          }`}
        >
          <button
            type="button"
            aria-label="Close sources backdrop"
            className="flex-1"
            onClick={() => setMobileSourcesOpen(false)}
          />
          <div className="h-full w-[300px] max-w-[88vw] animate-drawer-right">
            <Suspense fallback={null}>
            <SourcesDrawer
              subject={activeSubject}
              languageMode={state.languageMode}
              lernzettelLock={state.lernzettelLock}
              notesDiffAlerts={subjectDiffAlerts}
              onResolveDiffAlert={handleResolveDiffAlert}
              onOpenScanner={() => {
                setMobileSourcesOpen(false);
                setScannerOpen(true);
              }}
              onInspectSource={(source, pageNumber) => {
                setMobileSourcesOpen(false);
                setPreviewSource({ source, pageNumber });
              }}
              onMarkHomeworkStruggle={handleMarkHomeworkStruggle}
              onCloseMobile={() => setMobileSourcesOpen(false)}
              gaps={gapSuggestions}
              examLock={strictExamLocked}
              grade={state.userProfile.classGrade}
              onAddGap={handleAddGap}
              onSkipGap={handleSkipGap}
            />
            </Suspense>
          </div>
        </div>
      )}

      {/* F43 One-Tap Word Definition Popover (outside Strict Exam Mode) */}
      {!strictExamLocked && (
        <WordDefinitionPopover
          subject={activeSubject}
          classGrade={state.userProfile.classGrade}
          languageMode={state.languageMode}
        />
      )}

      <Suspense fallback={null}>
        {/* F38–F40 Grounded AI Tutor Drawer */}
        {tutorOpen && !strictExamLocked && (
          <GroundedTutorDrawer
            open={tutorOpen && !strictExamLocked}
            subject={activeSubject}
            messages={state.tutorHistoryBySubject[activeSubject.id] ?? []}
            adaptiveMode={adaptiveMode}
            complexityOverride={state.complexityOverride}
            languageMode={state.languageMode}
            pendingPrompt={pendingTutorPrompt}
            onConsumePendingPrompt={() => setPendingTutorPrompt(null)}
            onAppendMessages={(msgs) => handleAppendTutorMessages(activeSubject.id, msgs)}
            onAddFlashcard={handleAddFlashcardDirect}
            onInspectCitation={handleInspectCitation}
            onOpenSpickzettel={() => {
              setDailyFlowInitialTab('spickzettel');
              handleSelectView('daily_flow');
              setTutorOpen(false);
            }}
            examLock={strictExamLocked}
            onClose={() => setTutorOpen(false)}
          />
        )}

        {/* F02, F03, F11 Universal Auto-Sorting School Dump Inbox */}
        {inboxOpen && (
          <SchoolDumpInboxModal
            subjects={state.subjects}
            inboxItems={state.inboxItems}
            languageMode={state.languageMode}
            onAddInboxItem={handleAddInboxItem}
            onUpdateInboxItem={handleUpdateInboxItem}
            onFileItemToSubject={handleFileItemToSubject}
            onKeepSharpest={handleKeepSharpest}
            onMergeDuplicate={handleMergeDuplicate}
            onResolveDiffAlert={handleResolveDiffAlert}
            onClose={() => setInboxOpen(false)}
          />
        )}

        {/* Guest Profile, Country Grading & Privacy */}
        {accountModal.open && (
          <AccountAndPlansModal
            userProfile={state.userProfile}
            planTier={state.planTier}
            subjects={state.subjects}
            languageMode={state.languageMode}
            initialTab={accountModal.tab}
            onUpdateProfile={handleUpdateProfile}
            onSelectPlan={handleSelectPlan}
            onOpenLegal={(page) =>
              handleSelectView(page === 'impressum' ? 'legal_impressum' : 'legal_datenschutz')
            }
            onOpenConsent={() => setConsentOpen(true)}
            onClose={() => setAccountModal((prev) => ({ ...prev, open: false }))}
          />
        )}

        {/* Art. 8 DSGVO Age / Parental Consent Gate */}
        {consentOpen && (
          <ConsentGateModal
            open={consentOpen}
            languageMode={state.languageMode}
            currentConsent={dsgvoConsent}
            onSaveConsent={(next) => setDsgvoConsent(next)}
            onOpenLegal={(page) =>
              handleSelectView(page === 'impressum' ? 'legal_impressum' : 'legal_datenschutz')
            }
            onClose={() => setConsentOpen(false)}
          />
        )}

        {/* Single + Create Launcher Modal */}
        {createOpen && (
          <CreateLauncherModal
            open={createOpen}
            languageMode={state.languageMode}
            onSelect={(action: CreateAction) => {
              if (action === 'scan') setScannerOpen(true);
              else if (action === 'study_plan') handleSelectView('study_plan');
              else if (action === 'quiz') handleSelectView('quiz');
              else if (action === 'probe_lek') handleSelectView('probe_lek');
              else if (action === 'whiteboard') handleSelectView('whiteboard');
              else if (action === 'new_subject') setMobileNavOpen(true);
            }}
            onClose={() => setCreateOpen(false)}
          />
        )}

        {/* Slide-Over Chat History Drawer */}
        {chatHistoryOpen && (
          <ChatHistoryDrawer
            open={chatHistoryOpen}
            languageMode={state.languageMode}
            subjects={state.subjects}
            tutorHistoryBySubject={state.tutorHistoryBySubject}
            onSelectSubjectChat={(subjectId) => {
              handleSelectSubject(subjectId);
              setTutorOpen(true);
            }}
            onClose={() => setChatHistoryOpen(false)}
          />
        )}

        {/* Compact "?" Keyboard Shortcuts Modal (Bug #5) */}
        {shortcutsOpen && (
          <ShortcutsModal
            onClose={() => setShortcutsOpen(false)}
            onOpenQuickJump={() => {
              setShortcutsOpen(false);
              setQuickJumpOpen(true);
            }}
          />
        )}

        {/* Blackboard & Worksheet Scanner Modal */}
        {scannerOpen && (
          <BoardScannerModal
            subject={activeSubject}
            onSaveSource={handleAddSource}
            onClose={() => setScannerOpen(false)}
          />
        )}

        {/* Grounded Source Page Inspector Modal */}
        {previewSource && (
          <SourcePreviewModal
            source={previewSource.source}
            initialPage={previewSource.pageNumber}
            languageMode={state.languageMode}
            onClose={() => setPreviewSource(null)}
          />
        )}

        {/* 5-Minute Morning Warm-Up Modal */}
        {morningWarmupOpen && (
          <MorningWarmupModal
            subjects={state.subjects}
            languageMode={state.languageMode}
            onClose={() => setMorningWarmupOpen(false)}
          />
        )}
      </Suspense>

      {/* Cmd+K Quick Jump Modal */}
      {quickJumpOpen && !strictExamLocked && (
        <QuickJumpModal
          subjects={state.subjects}
          activeSubject={activeSubject}
          onSelectSubject={handleSelectSubject}
          onSelectView={handleSelectView}
          onJumpToActiveMode={(modeId) => {
            setActiveLearningMode(modeId);
            handleSelectView('active_learning');
          }}
          onInspectSource={(source, pageNumber) => setPreviewSource({ source, pageNumber })}
          onClose={() => setQuickJumpOpen(false)}
        />
      )}

      {/* Simple Mobile-Only Bottom Bar (< md only; desktop uses 52px edge rail) */}
      {!distractionFree && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[52px] border-t border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] grid grid-cols-5 no-print"
        >
          {(
            [
              { id: 'home', label: state.languageMode === 'de_only' ? 'Start' : 'Home', icon: Home },
              { id: 'workspace', label: state.languageMode === 'de_only' ? 'Lernen' : 'Study', icon: BookOpen },
              { id: 'active_learning', label: state.languageMode === 'de_only' ? 'Üben' : 'Practice', icon: Layers },
              { id: 'probe_lek', label: 'Exam', icon: FileCheck2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = state.activeView === item.id;
            const disabled = strictExamLocked && item.id !== 'probe_lek';
            const isExam = item.id === 'probe_lek';
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectView(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors disabled:opacity-35 ${
                  active
                    ? isExam
                      ? 'text-[#C62828] dark:text-[#E05252]'
                      : 'text-[#1C1B19] dark:text-[#F0EDE6]'
                    : 'text-[#57534C] dark:text-[#A39E93]'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.6} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            disabled={strictExamLocked}
            onClick={() => setMobileSourcesOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] disabled:opacity-35"
          >
            <FolderOpen className="w-4 h-4" strokeWidth={1.6} />
            <span>{state.languageMode === 'de_only' ? 'Quellen' : 'Sources'}</span>
          </button>
        </nav>
      )}
    </div>
  );
}
