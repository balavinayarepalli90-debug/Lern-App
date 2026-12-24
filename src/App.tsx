import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Minimize2 } from 'lucide-react';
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
  PodcastLine,
  ProbeLEKExam,
  RealTeacherCardProfile,
  StudyRoom,
  SubjectHub,
  TeacherDnaProfile,
  TutorMessage,
  UserProfile,
} from './types/study';
import type { ActiveModeId } from './types/study';
import { createFreshAppState, createInitialAppState, EMPTY_SUBJECT_PLACEHOLDER } from './data/seedData';
import {
  applyHomeworkStruggleBump,
  applyPostTestFeedback,
  calculateExamSummary,
  deduplicateFavoredOperators,
  deriveAdaptiveMode,
  getGradeCurveThresholds,
  shouldAutoTriggerSurvivalMode,
} from './utils/gradingEngine';
import { askGroundedTutor, generatePredictedProbeLek } from './services/geminiService';
import type { ZenoView } from './components/zeno/types';
import { gradesStorageKey, loadJSON, loadString, saveJSON } from './lib/zenoStorage';
import type { GradeEntry } from './components/zeno/ZenoStudyPlan';
import { TopBar } from './components/TopBar';
import { SubjectSidebar } from './components/SubjectSidebar';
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
import { pathForView, surfaceFromPath, viewFromPath, type AppSurface } from './lib/appRoutes';
import { globalSubjectStorageKey } from './lib/zenoStorage';
import {
  applyDocumentLang,
  languageModeFromLang,
  langFromLanguageMode,
  persistLang,
  readStoredLang,
  type ZenoLang,
} from './lib/i18n';
import { applyTheme, persistThemePreference, readThemePreference, resolveTheme } from './lib/zenoTheme';
import {
  CONSENT_CHANGED_EVENT,
  readDsgvoConsent,
  registerConsentRequester,
  type DsgvoConsentState,
} from './lib/consentGate';
import { LegalFooter } from './components/LegalFooter';
import type { CloudSyncStatus, CloudUserProfile } from './services/cloudSync';
import { AUTH_REQUIRED_EVENT, liveAiSignInPromptMessage } from './lib/liveAiAuth';
import { buildSpickzettelSubjects, loadZenoFolders } from './lib/spickzettelSubjects';

function zenoViewFromMain(view: MainView | null): ZenoView {
  if (view === 'inbox' || view === 'subjects') return 'notes';
  if (view === 'timetable') return 'plan';
  if (view === 'settings') return 'settings';
  if (view === 'whiteboard') return 'whiteboard';
  if (view === 'quiz') return 'quiz';
  if (view === 'probe_lek' || view === 'lek_predictor') return 'probelek';
  if (view === 'teacher_dna') return 'teacherdna';
  if (view === 'daily_flow') return 'focus';
  return 'home';
}

function zenoViewFromLocation(pathname: string, hash = ''): ZenoView {
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (path === '/app/focus' || path === '/focus') return 'focus';
  if (path === '/app/spickzettel' || path === '/spickzettel') return 'spickzettel';
  if (path === '/app/notes') return 'notes';
  if (path === '/app/plan') return 'plan';
  return zenoViewFromMain(viewFromPath(pathname, hash));
}

function detectEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

const OverviewView = React.lazy(() =>
  import('./components/OverviewView').then((m) => ({ default: m.OverviewView }))
);
const SchoolDumpInboxView = React.lazy(() =>
  import('./components/SchoolDumpInboxView').then((m) => ({ default: m.SchoolDumpInboxView }))
);
const SubjectsHubView = React.lazy(() =>
  import('./components/SubjectsHubView').then((m) => ({ default: m.SubjectsHubView }))
);
const AccountAndScalesView = React.lazy(() =>
  import('./components/AccountAndScalesView').then((m) => ({ default: m.AccountAndScalesView }))
);
const LoginView = React.lazy(() =>
  import('./components/LoginView').then((m) => ({ default: m.LoginView }))
);
const TimetableTab = React.lazy(() =>
  import('./components/TimetableTab').then((m) => ({ default: m.TimetableTab }))
);
const SpickzettelBuilderModal = React.lazy(() =>
  import('./components/SpickzettelBuilderModal').then((m) => ({ default: m.SpickzettelBuilderModal }))
);
const AccessibilityModal = React.lazy(() =>
  import('./components/AccessibilityModal').then((m) => ({ default: m.AccessibilityModal }))
);
const SourcesDrawer = React.lazy(() =>
  import('./components/SourcesDrawer').then((m) => ({ default: m.SourcesDrawer }))
);
const QuickJumpModal = React.lazy(() =>
  import('./components/QuickJumpModal').then((m) => ({ default: m.QuickJumpModal }))
);
const WordDefinitionPopover = React.lazy(() =>
  import('./components/WordDefinitionPopover').then((m) => ({ default: m.WordDefinitionPopover }))
);
const HomeChatView = React.lazy(() =>
  import('./components/HomeChatView').then((m) => ({ default: m.HomeChatView }))
);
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
const FocusedQuizRunner = React.lazy(() =>
  import('./components/FocusedQuizRunner').then((m) => ({ default: m.FocusedQuizRunner }))
);
const LegalPagesView = React.lazy(() =>
  import('./components/LegalPagesView').then((m) => ({ default: m.LegalPagesView }))
);
const LandingPage = React.lazy(() => import('./pages/LandingPage'));
const ZenoAppShell = React.lazy(() =>
  import('./components/zeno/ZenoAppShell').then((m) => ({ default: m.ZenoAppShell }))
);
const ConsentGateModal = React.lazy(() =>
  import('./components/ConsentGateModal').then((m) => ({ default: m.ConsentGateModal }))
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
const GroundedTutorDrawer = React.lazy(() =>
  import('./components/GroundedTutorDrawer').then((m) => ({ default: m.GroundedTutorDrawer }))
);
const ShortcutsModal = React.lazy(() =>
  import('./components/ShortcutsModal').then((m) => ({ default: m.ShortcutsModal }))
);

const PaperSkeleton: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Loading view"
    className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-4"
  >
    <div className="h-7 w-56 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D]" />
    <div className="h-36 rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D]" />
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="h-28 rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D]" />
      <div className="h-28 rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D]" />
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
  // New installs start empty (no fake grades/inbox/folders). Tests still use createInitialAppState().
  const defaults = createFreshAppState();
  defaults.languageMode = languageModeFromLang(readStoredLang());
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
      return {
        ...defaults,
        ...parsed,
        subjects: ensureBiologyPhotoSource(parsed.subjects),
        languageMode: languageModeFromLang(readStoredLang()),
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
  const [theme, setTheme] = useState<'light' | 'dark'>(() => resolveTheme(readThemePreference()));
  const [surface, setSurface] = useState<AppSurface>(() =>
    typeof window === 'undefined'
      ? 'landing'
      : surfaceFromPath(window.location.pathname, window.location.hash)
  );
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_PINNED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.body.classList.toggle('rail-pinned', sidebarPinned);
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
  const [consentReason, setConsentReason] = useState<'ai_action' | 'settings'>('settings');
  const consentResolverRef = React.useRef<((choice: DsgvoConsentState | null) => void) | null>(null);
  const previousViewRef = React.useRef<MainView>('home');
  const [spickzettelOpen, setSpickzettelOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [wbResetVersion, setWbResetVersion] = useState(0);
  const [chatResetVersion, setChatResetVersion] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);
  const [zenoView, setZenoView] = useState<ZenoView>(() => {
    if (typeof window === 'undefined') return 'home';
    return zenoViewFromMain(viewFromPath(window.location.pathname, window.location.hash));
  });
  const [zenoChatActive, setZenoChatActive] = useState(false);
  const [zenoThreads, setZenoThreads] = useState<
    { id: string; title: string; messages?: Array<{ id: string; role: 'user' | 'zeno'; text: string; mode?: string }> }[]
  >(() => {
    try {
      const raw = localStorage.getItem('zeno-chat-threads-v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Array<{
        id: string;
        title: string;
        messages?: Array<{ id: string; role: 'user' | 'zeno'; text: string; mode?: string }>;
      }>;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [zenoActiveChatId, setZenoActiveChatId] = useState<string | null>(null);
  const [zenoRestoredTurns, setZenoRestoredTurns] = useState<
    Array<{ id: string; role: 'user' | 'zeno'; text: string; mode?: string }>
  >([]);

  // Cloud Sync / Auth state (lazy-loaded so Firebase never blocks initial paint)
  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<CloudUserProfile | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('guest');
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudNeedsBrowserLink, setCloudNeedsBrowserLink] = useState(false);
  const cloudSyncTimerRef = React.useRef<number | null>(null);
  const signingOutRef = React.useRef<boolean>(false);
  const stateRef = React.useRef<AppState>(state);
  const themeRef = React.useRef<'light' | 'dark'>(theme);
  const cloudUserRef = React.useRef<CloudUserProfile | null>(cloudUser);
  const embeddedIframe = React.useMemo(() => detectEmbeddedIframe(), []);
  const standaloneUrl = React.useMemo(() => {
    if (typeof window === 'undefined') return '';
    try {
      const u = new URL(window.location.href);
      if (u.hostname === '127.0.0.1') u.hostname = 'localhost';
      return u.toString();
    } catch {
      return '';
    }
  }, []);

  stateRef.current = state;
  themeRef.current = theme;
  cloudUserRef.current = cloudUser;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Register interactive Art. 8 DSGVO consent gate bridge for geminiService
  useEffect(() => {
    const unregister = registerConsentRequester(
      () =>
        new Promise<DsgvoConsentState | null>((resolve) => {
          consentResolverRef.current = resolve;
          setConsentReason('ai_action');
          setConsentOpen(true);
        })
    );
    const onConsentChange = (evt: Event) => {
      const custom = evt as CustomEvent<DsgvoConsentState>;
      if (custom.detail) setDsgvoConsent(custom.detail);
    };
    window.addEventListener(CONSENT_CHANGED_EVENT, onConsentChange);
    return () => {
      unregister();
      window.removeEventListener(CONSENT_CHANGED_EVENT, onConsentChange);
      if (consentResolverRef.current) {
        const resolve = consentResolverRef.current;
        consentResolverRef.current = null;
        resolve(null);
      }
    };
  }, []);


  // Lazy-load Firebase Auth + Firestore Cloud Sync listener
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    import('./services/cloudSync')
      .then((mod) => {
        if (!active) return;
        unsubscribe = mod.subscribeCloudWorkspace({
          isDe: () => stateRef.current.languageMode === 'de_only',
          onAuthReady: () => {
            if (active) setAuthReady(true);
          },
          onAuthUserChange: (user) => {
            if (!active) return;
            setCloudUser(user);
            if (!user) {
              setCloudError(null);
              setCloudLastSyncedAt(null);
              setCloudNeedsBrowserLink(false);
            }
          },
          onStatusChange: (status, message) => {
            if (!active) return;
            setCloudStatus(status);
            if (status === 'error' && message) {
              setCloudError(message);
            } else if (status === 'synced' || status === 'guest') {
              setCloudError(null);
            }
          },
          onSyncedAt: (iso) => {
            if (active) setCloudLastSyncedAt(iso);
          },
          onFirstCloudUploadNeeded: (uid) => {
            if (!active) return;
            setCloudStatus('syncing');
            void mod
              .syncWorkspaceToCloud(uid, stateRef.current, themeRef.current)
              .then((iso) => {
                if (!active) return;
                if (iso) setCloudLastSyncedAt(iso);
                setCloudStatus('synced');
              })
              .catch(() => {
                if (!active || !cloudUserRef.current) return;
                setCloudStatus('error');
                setCloudError(
                  stateRef.current.languageMode === 'de_only'
                    ? 'Cloud-Sicherung vorübergehend nicht erreichbar. Daten bleiben lokal.'
                    : 'Cloud backup is temporarily unavailable. Data remains saved locally.'
                );
              });
          },
          onRemoteHydrate: (payload) => {
            if (!active) return;
            setState((prev) => {
              let next = prev;
              if (payload.profile) {
                next = {
                  ...next,
                  languageMode: payload.profile.languageMode,
                  activeSubjectId: payload.profile.activeSubjectId || next.activeSubjectId,
                  streakDays: payload.profile.streakDays,
                  streakFreezeActive: payload.profile.streakFreezeActive,
                  userProfile: {
                    ...next.userProfile,
                    name: payload.profile.displayName || next.userProfile.name,
                    country: payload.profile.country,
                    classGrade: payload.profile.classGrade,
                    useOberstufePoints: payload.profile.useOberstufePoints,
                    useUkALevel: payload.profile.useUkALevel,
                  },
                };
              }
              if (payload.notebooks && payload.notebooks.length > 0) {
                const byId = new Map(next.subjects.map((s) => [s.id, s]));
                for (const nb of payload.notebooks) {
                  byId.set(nb.id, nb);
                }
                next = { ...next, subjects: Array.from(byId.values()) };
              }
              if (payload.workspaceDocs) {
                const wd = payload.workspaceDocs;
                if (Array.isArray(wd.inbox)) {
                  next = { ...next, inboxItems: wd.inbox as InboxItem[] };
                }
                if (wd.tutor_history && typeof wd.tutor_history === 'object') {
                  next = {
                    ...next,
                    tutorHistoryBySubject: wd.tutor_history as Record<string, TutorMessage[]>,
                  };
                }
                if (wd.preferences && typeof wd.preferences === 'object') {
                  const p = wd.preferences as Partial<AppState> & {
                    userProfileCurrentGrades?: UserProfile['currentGrades'];
                  };
                  next = {
                    ...next,
                    accessibility: p.accessibility ? { ...next.accessibility, ...p.accessibility } : next.accessibility,
                    complexityOverride: p.complexityOverride ?? next.complexityOverride,
                    energyLevel: p.energyLevel ?? next.energyLevel,
                    lernzettelLock: p.lernzettelLock ?? next.lernzettelLock,
                    homeworkEstimates: Array.isArray(p.homeworkEstimates)
                      ? p.homeworkEstimates
                      : next.homeworkEstimates,
                  };
                }
              }
              return next;
            });
            if (payload.profile?.theme) {
              setTheme(payload.profile.theme);
            }
          },
        });
      })
      .catch(() => {
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
      unsubscribe?.();
    };
  }, []);

  // Debounced background cloud backup when signed in
  useEffect(() => {
    if (!cloudUser || signingOutRef.current) return;
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }
    cloudSyncTimerRef.current = window.setTimeout(() => {
      cloudSyncTimerRef.current = null;
      const uid = cloudUserRef.current?.uid;
      if (!uid || signingOutRef.current) return;
      void import('./services/cloudSync').then((mod) => {
        if (signingOutRef.current || !cloudUserRef.current || cloudUserRef.current.uid !== uid) return;
        setCloudStatus('syncing');
        mod
          .syncWorkspaceToCloud(uid, stateRef.current, themeRef.current)
          .then((iso) => {
            if (signingOutRef.current || !cloudUserRef.current || cloudUserRef.current.uid !== uid) return;
            if (iso) setCloudLastSyncedAt(iso);
            setCloudStatus('synced');
          })
          .catch(() => {
            if (signingOutRef.current || !cloudUserRef.current) return;
            setCloudStatus('error');
          });
      });
    }, 1800);
    return () => {
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
    };
  }, [state, theme, cloudUser]);

  // i18n + surface: initialize AFTER all useState declarations (avoid TDZ on boot)
  const zenoLang: ZenoLang = langFromLanguageMode(state.languageMode);

  useEffect(() => {
    applyDocumentLang(zenoLang);
    persistLang(zenoLang);
  }, [zenoLang]);

  // Sync every sidebar/tool view with browser URL history (pushState / popstate)
  useEffect(() => {
    const syncRouteFromLocation = () => {
      const nextSurface = surfaceFromPath(window.location.pathname, window.location.hash);
      setSurface(nextSurface);
      const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
      if (path === '/app/focus' || path === '/focus' || path === '/app/spickzettel' || path === '/spickzettel') {
        setZenoView(zenoViewFromLocation(window.location.pathname, window.location.hash));
        setState((prev) => (prev.activeView === 'home' ? prev : { ...prev, activeView: 'home' }));
        return;
      }
      const target = viewFromPath(window.location.pathname, window.location.hash);
      if (!target) return;
      setZenoView(zenoViewFromLocation(window.location.pathname, window.location.hash));
      setState((prev) => (prev.activeView === target ? prev : { ...prev, activeView: target }));
    };
    syncRouteFromLocation();
    window.addEventListener('popstate', syncRouteFromLocation);
    window.addEventListener('hashchange', syncRouteFromLocation);
    return () => {
      window.removeEventListener('popstate', syncRouteFromLocation);
      window.removeEventListener('hashchange', syncRouteFromLocation);
    };
  }, []);

  // Sync theme and all 5 accessibility attributes/classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-theme', theme);
    root.classList.toggle('a11y-dyslexia', state.accessibility.dyslexiaSpacing);
    root.setAttribute('data-dyslexia', String(state.accessibility.dyslexiaSpacing));
    root.setAttribute('data-rule', String(state.accessibility.readingRulerActive));
    root.classList.toggle('a11y-high-contrast', state.accessibility.highContrastInk);
    root.setAttribute('data-contrast', String(state.accessibility.highContrastInk));
    root.classList.toggle('a11y-reduced-motion', state.accessibility.reducedMotion);
    root.setAttribute('data-reduced', String(state.accessibility.reducedMotion));
    root.classList.toggle('a11y-large-buttons', state.accessibility.largeButtons);
    root.setAttribute('data-bigtap', String(state.accessibility.largeButtons));
    applyTheme(theme);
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

  // 1-Hour Study Block Timer (15 min warm-up -> 30 min drill -> 15 min review)
  const STUDY_PHASE_SECONDS: Record<'warmup' | 'drill' | 'review', number> = {
    warmup: 15 * 60,
    drill: 30 * 60,
    review: 15 * 60,
  };
  const [studyPhase, setStudyPhase] = useState<'warmup' | 'drill' | 'review'>('drill');
  const [studySecondsLeft, setStudySecondsLeft] = useState(STUDY_PHASE_SECONDS.drill);
  const [studyRunning, setStudyRunning] = useState(false);

  // Modals & Drawers
  const [scannerOpen, setScannerOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [desktopSourcesOpen, setDesktopSourcesOpen] = useState(true);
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
    state.subjects.find((s) => s.id === state.activeSubjectId) ??
    state.subjects[0] ??
    EMPTY_SUBJECT_PLACEHOLDER;

  const [folderSyncTick, setFolderSyncTick] = useState(0);
  useEffect(() => {
    const bump = () => setFolderSyncTick((n) => n + 1);
    window.addEventListener('zeno-folders-changed', bump);
    return () => window.removeEventListener('zeno-folders-changed', bump);
  }, []);

  const spickzettelSubjects = useMemo(() => {
    void folderSyncTick;
    return buildSpickzettelSubjects(state.subjects, loadZenoFolders(Boolean(cloudUser)));
  }, [state.subjects, cloudUser, folderSyncTick]);

  const adaptiveMode = deriveAdaptiveMode(state.userProfile.classGrade);
  const survivalModeAuto = shouldAutoTriggerSurvivalMode(activeSubject.upcomingLekDate);
  const survivalModeActive =
    state.survivalModeOverride !== null ? state.survivalModeOverride : survivalModeAuto;

  const inboxCount = state.inboxItems.filter((item) => item.status !== 'dismissed').length;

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

      // Escape closes overlays even while focus is in an input/textarea (BUG-20).
      if (e.key === 'Escape') {
        if (quickJumpOpen) {
          setQuickJumpOpen(false);
          return;
        }
        if (spickzettelOpen) {
          setSpickzettelOpen(false);
          return;
        }
        if (consentOpen) {
          setConsentOpen(false);
          return;
        }
        if (a11yOpen) {
          setA11yOpen(false);
          return;
        }
        if (tutorOpen) {
          setTutorOpen(false);
          return;
        }
        if (scannerOpen) {
          setScannerOpen(false);
          return;
        }
        if (previewSource) {
          setPreviewSource(null);
          return;
        }
        if (morningWarmupOpen) {
          setMorningWarmupOpen(false);
          return;
        }
        if (mobileNavOpen) {
          setMobileNavOpen(false);
          return;
        }
        if (mobileSourcesOpen) {
          setMobileSourcesOpen(false);
          return;
        }
        if (distractionFree) {
          setDistractionFree(false);
          return;
        }
        if (shortcutsOpen) {
          setShortcutsOpen(false);
          return;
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
  }, [
    state.activeView,
    activeSubject.flashcards,
    strictExamLocked,
    distractionFree,
    shortcutsOpen,
    quickJumpOpen,
    spickzettelOpen,
    consentOpen,
    a11yOpen,
    tutorOpen,
    scannerOpen,
    previewSource,
    morningWarmupOpen,
    mobileNavOpen,
    mobileSourcesOpen,
  ]);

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

  const handleSelectView = useCallback((view: MainView) => {
    if (strictExamLocked && view !== 'probe_lek') return;
    setState((prev) => {
      if (
        prev.activeView !== 'legal_impressum' &&
        prev.activeView !== 'legal_datenschutz' &&
        prev.activeView !== 'login'
      ) {
        previousViewRef.current = prev.activeView;
      }
      return { ...prev, activeView: view };
    });
    setZenoView(zenoViewFromMain(view));
    if (view !== 'home') setZenoChatActive(false);
    if (typeof window !== 'undefined' && window.history?.pushState) {
      const nextPath = pathForView(view);
      const current =
        window.location.pathname.replace(/\/+$/, '') || '/';
      if (nextPath && current !== nextPath) {
        window.history.pushState({ view }, '', nextPath);
      }
      setSurface(surfaceFromPath(nextPath));
    }
  }, [strictExamLocked]);

  // Live AI requires a signed-in account: toast + open login when guests try Cloud AI
  useEffect(() => {
    const onAuthRequired = (evt: Event) => {
      const custom = evt as CustomEvent<{ message?: string }>;
      const isDe = stateRef.current.languageMode === 'de_only';
      const msg =
        (typeof custom.detail?.message === 'string' && custom.detail.message) ||
        liveAiSignInPromptMessage(isDe);
      setToastMsg(msg);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 4200);
      if (!cloudUserRef.current) {
        handleSelectView('login');
      }
    };
    window.addEventListener(AUTH_REQUIRED_EVENT, onAuthRequired);
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, onAuthRequired);
  }, [handleSelectView]);

  const handleCloudSignInGoogle = useCallback(async () => {
    const isDe = stateRef.current.languageMode === 'de_only';
    setCloudError(null);
    const mod = await import('./services/cloudSync');
    const res = await mod.signInWithGooglePopup(isDe);
    if (!res.ok) {
      if (res.error.code === 'redirecting-localhost') return;
      setCloudError(res.error.message);
      setCloudNeedsBrowserLink(res.error.needsBrowserFallback);
      return;
    }
    setCloudNeedsBrowserLink(false);
    showToast(isDe ? 'Angemeldet' : 'Signed in');
    if (stateRef.current.activeView === 'login') {
      handleSelectView('home');
    }
  }, [handleSelectView, showToast]);

  const handleCloudSignInEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const isDe = stateRef.current.languageMode === 'de_only';
      setCloudError(null);
      const mod = await import('./services/cloudSync');
      const res = await mod.signInWithEmail(email, password, isDe);
      if (!res.ok) {
        setCloudError(res.error.message);
        setCloudNeedsBrowserLink(res.error.needsBrowserFallback);
        return false;
      }
      setCloudNeedsBrowserLink(false);
      showToast(isDe ? 'Erfolgreich angemeldet' : 'Signed in');
      if (stateRef.current.activeView === 'login') {
        handleSelectView('home');
      }
      return true;
    },
    [handleSelectView, showToast]
  );

  const handleCloudSignUpEmail = useCallback(
    async (email: string, password: string, displayName: string): Promise<boolean> => {
      const isDe = stateRef.current.languageMode === 'de_only';
      setCloudError(null);
      const mod = await import('./services/cloudSync');
      const res = await mod.signUpWithEmail(email, password, displayName, isDe);
      if (!res.ok) {
        setCloudError(res.error.message);
        setCloudNeedsBrowserLink(res.error.needsBrowserFallback);
        return false;
      }
      // Apply the updated displayName immediately so UI & initial cloud upload never race with onAuthStateChanged
      setCloudUser(res.user);
      const trimmedName = displayName.trim().slice(0, 80);
      if (trimmedName) {
        setState((prev) => ({
          ...prev,
          userProfile: {
            ...prev.userProfile,
            name: trimmedName,
          },
        }));
      }
      setCloudNeedsBrowserLink(false);
      showToast(isDe ? 'Konto erstellt und angemeldet' : 'Account created and signed in');
      if (stateRef.current.activeView === 'login') {
        handleSelectView('home');
      }
      return true;
    },
    [handleSelectView, showToast]
  );

  const handleCloudSyncNow = useCallback(async () => {
    const uid = cloudUserRef.current?.uid;
    const isDe = stateRef.current.languageMode === 'de_only';
    if (!uid || signingOutRef.current) return;
    setCloudError(null);
    setCloudStatus('syncing');
    try {
      const mod = await import('./services/cloudSync');
      const iso = await mod.syncWorkspaceToCloud(uid, stateRef.current, themeRef.current);
      if (signingOutRef.current || !cloudUserRef.current) return;
      if (iso) setCloudLastSyncedAt(iso);
      setCloudStatus('synced');
      showToast(isDe ? 'In der Cloud gesichert' : 'Backed up to cloud');
    } catch {
      if (signingOutRef.current || !cloudUserRef.current) return;
      setCloudStatus('error');
      setCloudError(
        isDe
          ? 'Cloud-Sicherung vorübergehend nicht erreichbar. Deine Notizen bleiben lokal.'
          : 'Could not reach cloud backup right now. Your notes stay saved locally.'
      );
    }
  }, [showToast]);

  const handleCloudSignOut = useCallback(async () => {
    const isDe = stateRef.current.languageMode === 'de_only';
    const currentLang = stateRef.current.languageMode;
    signingOutRef.current = true;
    try {
      const mod = await import('./services/cloudSync');
      await mod.signOutCloud(() => {
        cloudUserRef.current = null;
        if (cloudSyncTimerRef.current !== null) {
          window.clearTimeout(cloudSyncTimerRef.current);
          cloudSyncTimerRef.current = null;
        }
      });
      // Wipe signed-in user's cached local state so guest mode starts clean with zero stale data
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem('lernheft_profile_v1');
        localStorage.removeItem('lernheft_timetable_tasks_v1');
        localStorage.removeItem('lernheft_spickzettel_bullets_v1');
        for (let i = localStorage.length - 1; i >= 0; i -= 1) {
          const key = localStorage.key(i);
          if (key && key.startsWith('lernheft_whiteboard_last_')) {
            localStorage.removeItem(key);
          }
        }
      } catch {
        // Ignore storage errors
      }
      try {
        const { clearAllSourceBlobs } = await import('./lib/sourceBlobStore');
        await clearAllSourceBlobs();
      } catch {
        // Ignore IndexedDB wipe errors
      }
      const clean = createFreshAppState();
      clean.languageMode = currentLang;
      clean.activeView = 'home';
      setCloudUser(null);
      setCloudStatus('guest');
      setCloudLastSyncedAt(null);
      setCloudError(null);
      setCloudNeedsBrowserLink(false);
      setState(clean);
      setWbResetVersion((n) => n + 1);
      setChatResetVersion((n) => n + 1);
      if (typeof window !== 'undefined' && window.history?.pushState && !window.location.pathname.startsWith('/app')) {
        window.history.pushState({ view: 'home' }, '', '/app');
      }
      setSurface('app');
      setZenoView('home');
      showToast(isDe ? 'Abgemeldet. Gast-Modus aktiv' : 'Signed out. Guest mode active');
    } finally {
      signingOutRef.current = false;
    }
  }, [showToast]);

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

  const handleQuickSaveNote = (noteText: string) => {
    const newItem: InboxItem = {
      id: `note-${Date.now()}`,
      fileName: noteText,
      uploadedAt: new Date().toISOString().slice(0, 10),
      detectedSubjectId: state.activeSubjectId,
      detectedTopic: noteText.slice(0, 48),
      detectedDocType: 'note',
      detectedDate: new Date().toISOString().slice(0, 10),
      confidenceLabel: 'High',
      sharpnessScore: 100,
      status: 'needs_review',
      previewSnippet: noteText,
      rotationDeg: 0,
      selected: false,
    };
    setState((prev) => ({ ...prev, inboxItems: [newItem, ...prev.inboxItems] }));
    showToast('Saved to School Dump Inbox');
  };

  const handleMergeSelectedItems = (selectedIds: string[]) => {
    setState((prev) => {
      const idSet = new Set(selectedIds);
      const chosen = prev.inboxItems.filter((it) => idSet.has(it.id));
      if (chosen.length < 2) return prev;
      const mergedItem: InboxItem = {
        id: `merged-${Date.now()}`,
        fileName: `Merged_${chosen.length}_Pages.pdf`,
        uploadedAt: new Date().toISOString().slice(0, 10),
        detectedSubjectId: chosen[0].detectedSubjectId,
        detectedTopic: `Merged ${chosen.length} pages`,
        detectedDocType: 'worksheet',
        detectedDate: new Date().toISOString().slice(0, 10),
        confidenceLabel: 'High',
        sharpnessScore: Math.max(...chosen.map((c) => c.sharpnessScore)),
        status: 'merged',
        previewSnippet: chosen.map((c) => c.fileName).join(' · '),
        rotationDeg: 0,
        selected: false,
      };
      const remaining = prev.inboxItems.filter((it) => !idSet.has(it.id));
      return { ...prev, inboxItems: [mergedItem, ...remaining] };
    });
  };

  const handleResetSavedData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(THEME_STORAGE_KEY);
      localStorage.removeItem(SIDEBAR_PINNED_STORAGE_KEY);
      localStorage.removeItem('lernheft_timetable_tasks_v1');
      localStorage.removeItem('lernheft_spickzettel_bullets_v1');
    } catch {
      // Ignore storage errors
    }
    setTheme('light');
    setSidebarPinned(false);
    setState(createFreshAppState());
    showToast('Saved settings & tasks cleared');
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

  const showRightSourcesRail = !distractionFree && state.activeView === 'workspace';

  const goToLanding = () => {
    setSurface('landing');
    if (typeof window !== 'undefined' && window.history?.pushState) {
      window.history.pushState({}, '', '/');
    }
  };

  if (surface === 'landing') {
    return (
      <>
        <Suspense fallback={<PaperSkeleton />}>
          <LandingPage
            lang={zenoLang}
            onLangChange={(next) => {
              persistLang(next);
              applyDocumentLang(next);
              setState((prev) => ({
                ...prev,
                languageMode: languageModeFromLang(next),
              }));
            }}
            theme={theme}
            onThemeChange={(next) => {
              setTheme(next);
              persistThemePreference(next);
            }}
            onSignIn={() => handleSelectView('login')}
            onCreateAccount={() => handleSelectView('login')}
            onOpenApp={() => handleSelectView('home')}
            onOpenLegal={(page) =>
              handleSelectView(page === 'impressum' ? 'legal_impressum' : 'legal_datenschutz')
            }
            onOpenPrivacySettings={() => {
              setConsentReason('settings');
              setConsentOpen(true);
            }}
          />
        </Suspense>
        {consentOpen && (
          <Suspense fallback={null}>
            <ConsentGateModal
              open={consentOpen}
              languageMode={state.languageMode}
              currentConsent={dsgvoConsent}
              contextReason={consentReason}
              onSaveConsent={(next) => {
                setDsgvoConsent(next);
                setConsentOpen(false);
                if (consentResolverRef.current) {
                  const resolve = consentResolverRef.current;
                  consentResolverRef.current = null;
                  resolve(next);
                }
                // Privacy Gate "Continue Local-Only" enters the study desk.
                if (next.mode === 'guest_local') {
                  handleSelectView('home');
                }
              }}
              onOpenLegal={(page) => {
                setConsentOpen(false);
                handleSelectView(page === 'impressum' ? 'legal_impressum' : 'legal_datenschutz');
              }}
              onClose={() => setConsentOpen(false)}
            />
          </Suspense>
        )}
      </>
    );
  }

  if (surface === 'legal_impressum' || surface === 'legal_datenschutz') {
    return (
      <div className="min-h-dvh bg-[var(--bg)] text-[var(--ink)] px-4">
        <Suspense fallback={<PaperSkeleton />}>
          <LegalPagesView
            page={surface === 'legal_impressum' ? 'impressum' : 'datenschutz'}
            languageMode={state.languageMode}
            onSwitchPage={(p) =>
              handleSelectView(p === 'impressum' ? 'legal_impressum' : 'legal_datenschutz')
            }
            onBack={goToLanding}
            onOpenConsent={() => {
              setConsentReason('settings');
              setConsentOpen(true);
            }}
          />
        </Suspense>
        {consentOpen && (
          <Suspense fallback={null}>
            <ConsentGateModal
              open={consentOpen}
              languageMode={state.languageMode}
              currentConsent={dsgvoConsent}
              contextReason={consentReason}
              onSaveConsent={(next) => {
                setDsgvoConsent(next);
                setConsentOpen(false);
              }}
              onOpenLegal={(page) => {
                setConsentOpen(false);
                handleSelectView(page === 'impressum' ? 'legal_impressum' : 'legal_datenschutz');
              }}
              onClose={() => setConsentOpen(false)}
            />
          </Suspense>
        )}
      </div>
    );
  }

  if (surface === 'app') {
    const legacyViews: MainView[] = [
      'login',
      'probe_lek',
      'teacher_dna',
      'lek_predictor',
      'daily_flow',
      'overview',
      'workspace',
      'active_learning',
    ];
    const showLegacy = legacyViews.includes(state.activeView);
    const shellView: ZenoView = showLegacy
      ? state.activeView === 'probe_lek' || state.activeView === 'lek_predictor'
        ? 'probelek'
        : state.activeView === 'teacher_dna'
          ? 'teacherdna'
          : state.activeView === 'daily_flow'
            ? 'focus'
            : zenoView
      : zenoView;

    const legacyMain = showLegacy ? (
      <Suspense fallback={<PaperSkeleton />}>
        {state.activeView === 'login' && (
          <LoginView
            languageMode={state.languageMode}
            authReady={authReady}
            cloudUser={cloudUser}
            cloudStatus={cloudStatus}
            cloudLastSyncedAt={cloudLastSyncedAt}
            cloudError={cloudError}
            cloudNeedsBrowserLink={cloudNeedsBrowserLink}
            standaloneUrl={standaloneUrl}
            isEmbeddedIframe={embeddedIframe}
            onSignInGoogle={handleCloudSignInGoogle}
            onSignInEmail={handleCloudSignInEmail}
            onSignUpEmail={handleCloudSignUpEmail}
            onSignOut={handleCloudSignOut}
            onSyncNow={handleCloudSyncNow}
            onClearError={() => setCloudError(null)}
            onSelectView={handleSelectView}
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
              setStudySecondsLeft(STUDY_PHASE_SECONDS[phase]);
            }}
            onToggleStudyRunning={() => setStudyRunning((r) => !r)}
            onResetStudyBlock={() => {
              setStudyRunning(false);
              setStudySecondsLeft(STUDY_PHASE_SECONDS[studyPhase]);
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
        {state.activeView === 'overview' && (
          <OverviewView
            subjects={state.subjects}
            inboxItems={state.inboxItems}
            languageMode={state.languageMode}
            onSelectView={handleSelectView}
            onQuickSaveNote={handleQuickSaveNote}
          />
        )}
        {state.activeView === 'workspace' && (
          <div className="flex min-h-0 min-w-0">
            <div className="min-w-0 flex-1">
              <div className="xl:hidden flex justify-end px-3 pt-3 no-print">
                <button
                  type="button"
                  className="lh-btn sm"
                  onClick={() => setMobileSourcesOpen(true)}
                >
                  {state.languageMode === 'de_only'
                    ? `Quellen (${activeSubject.sources.length})`
                    : `Sources (${activeSubject.sources.length})`}
                </button>
              </div>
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
            </div>
            {showRightSourcesRail && desktopSourcesOpen && (
              <div className="hidden xl:block w-[296px] 2xl:w-[320px] shrink-0 no-print">
                <SourcesDrawer
                  subject={activeSubject}
                  languageMode={state.languageMode}
                  lernzettelLock={state.lernzettelLock}
                  notesDiffAlerts={subjectDiffAlerts}
                  onResolveDiffAlert={handleResolveDiffAlert}
                  onOpenScanner={() => setScannerOpen(true)}
                  onInspectSource={(source, pageNumber) => setPreviewSource({ source, pageNumber })}
                  onMarkHomeworkStruggle={handleMarkHomeworkStruggle}
                  onCloseMobile={() => setDesktopSourcesOpen(false)}
                  gaps={gapSuggestions}
                  examLock={strictExamLocked}
                  grade={state.userProfile.classGrade}
                  onAddGap={handleAddGap}
                  onSkipGap={handleSkipGap}
                />
              </div>
            )}
            {showRightSourcesRail && !desktopSourcesOpen && (
              <div className="hidden xl:flex shrink-0 items-start pt-4 pr-3 no-print">
                <button
                  type="button"
                  onClick={() => setDesktopSourcesOpen(true)}
                  aria-label="Open grounded sources drawer"
                  className="lh-btn sm"
                >
                  {state.languageMode === 'de_only'
                    ? `Quellen (${activeSubject.sources.length})`
                    : `Sources (${activeSubject.sources.length})`}
                </button>
              </div>
            )}
          </div>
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
      </Suspense>
    ) : zenoView === 'spickzettel' ? (
      <div className="view active">
        <div className="view-wrap">
          <header className="page-header">
            <div>
              <p className="page-kicker">{zenoLang === 'de' ? 'Einseitig A4' : 'One-page A4'}</p>
              <h1 className="editorial-title">Spickzettel</h1>
              <p className="page-desc">
                {zenoLang === 'de'
                  ? 'Öffne das A4-Blatt, lege Formeln und Stichpunkte an und drucke bei Bedarf.'
                  : 'Open the A4 sheet, collect formulas and bullets, and print when you need it.'}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ minHeight: 44 }}
              onClick={() => setSpickzettelOpen(true)}
            >
              {zenoLang === 'de' ? 'A4 Spickzettel öffnen' : 'Open A4 Spickzettel'}
            </button>
          </header>
        </div>
      </div>
    ) : null;

    return (
      <>
        <Suspense fallback={<PaperSkeleton />}>
          <ZenoAppShell
            lang={zenoLang}
            theme={theme}
            grade={state.userProfile.classGrade || 8}
            isSignedIn={Boolean(cloudUser)}
            view={shellView}
            onViewChange={(view) => {
              setSpickzettelOpen(false);
              setZenoView(view);
              if (view === 'probelek') handleSelectView('probe_lek');
              else if (view === 'teacherdna') handleSelectView('teacher_dna');
              else if (view === 'focus') {
                handleSelectView('home');
                setZenoView('focus');
                window.history.pushState({ view: 'focus' }, '', '/app/focus');
              } else if (view === 'spickzettel') {
                handleSelectView('home');
                setZenoView('spickzettel');
                window.history.pushState({ view: 'spickzettel' }, '', '/app/spickzettel');
              } else if (view === 'settings') handleSelectView('settings');
              else if (view === 'home') handleSelectView('home');
              else if (view === 'whiteboard') handleSelectView('whiteboard');
              else if (view === 'quiz') handleSelectView('quiz');
              else if (view === 'plan') handleSelectView('timetable');
              else if (view === 'notes') handleSelectView('inbox');
              else handleSelectView('home');
            }}
            chatThreads={zenoThreads}
            activeChatId={zenoActiveChatId}
            onChatSelect={(id) => {
              setSpickzettelOpen(false);
              setZenoActiveChatId(id);
              setZenoChatActive(true);
              const thread = zenoThreads.find((t) => t.id === id);
              setZenoRestoredTurns(thread?.messages ?? []);
              setChatResetVersion((n) => n + 1);
              setZenoView('home');
              handleSelectView('home');
            }}
            onNewChat={() => {
              setSpickzettelOpen(false);
              setZenoActiveChatId(null);
              setZenoChatActive(false);
              setZenoRestoredTurns([]);
              setChatResetVersion((n) => n + 1);
              setZenoView('home');
              handleSelectView('home');
            }}
            onSignIn={() => {
              setSpickzettelOpen(false);
              handleSelectView('login');
            }}
            onSignOut={() => {
              setSpickzettelOpen(false);
              void handleCloudSignOut();
            }}
            userDisplayName={cloudUser?.displayName || cloudUser?.email || undefined}
            chatActive={zenoChatActive}
            chatResetKey={chatResetVersion}
            initialChatTurns={zenoRestoredTurns}
            allowLiveAi={
              Boolean(cloudUser) &&
              Boolean(dsgvoConsent?.allowCloudAi) &&
              dsgvoConsent?.mode === 'age_16_plus'
            }
            onChatTurnsChange={(turns) => {
              if (turns.length === 0) return;
              const id = zenoActiveChatId ?? `chat-${Date.now()}`;
              if (!zenoActiveChatId) setZenoActiveChatId(id);
              setZenoChatActive(true);
              const title =
                turns.find((m) => m.role === 'user')?.text.slice(0, 42) ||
                (zenoLang === 'de' ? 'Chat' : 'Chat');
              setZenoThreads((prev) => {
                const exists = prev.some((t) => t.id === id);
                const next = exists
                  ? prev.map((t) =>
                      t.id === id
                        ? {
                            ...t,
                            title: t.title || title,
                            messages: turns,
                          }
                        : t
                    )
                  : [{ id, title, messages: turns }, ...prev];
                try {
                  localStorage.setItem('zeno-chat-threads-v1', JSON.stringify(next));
                } catch {
                  /* ignore */
                }
                return next;
              });
              setZenoRestoredTurns(turns);
            }}
            onGradeChange={(g) => {
              setState((prev) => ({
                ...prev,
                userProfile: { ...prev.userProfile, classGrade: g },
              }));
            }}
            onClearChats={() => {
              setZenoThreads([]);
              setZenoActiveChatId(null);
              setZenoChatActive(false);
              try {
                localStorage.removeItem('zeno-chat-threads-v1');
              } catch {
                /* ignore */
              }
            }}
            onLangChange={(next) => {
              persistLang(next);
              applyDocumentLang(next);
              setState((prev) => ({ ...prev, languageMode: languageModeFromLang(next) }));
            }}
            onThemeChange={(next) => {
              setTheme(next);
              persistThemePreference(next);
            }}
            onAsk={async (prompt, mode) => {
              setZenoChatActive(true);
              const title = prompt.slice(0, 42);
              const id = zenoActiveChatId ?? `chat-${Date.now()}`;
              setZenoActiveChatId(id);
              setZenoThreads((prev) => {
                const next = prev.some((t) => t.id === id)
                  ? prev
                  : [{ id, title, messages: [] }, ...prev];
                try {
                  localStorage.setItem('zeno-chat-threads-v1', JSON.stringify(next));
                } catch {
                  /* ignore */
                }
                return next;
              });
              // Live Gemini only when signed in with cloud AI consent.
              const consent = readDsgvoConsent();
              const canLive =
                Boolean(cloudUser) &&
                Boolean(consent?.allowCloudAi) &&
                consent?.mode === 'age_16_plus';
              if (!canLive) {
                return '';
              }
              const tutorMode = mode === 'Quick' ? 'quick_answer' : 'guide_me';
              const scoped = loadString(globalSubjectStorageKey(Boolean(cloudUser)), 'ALL');
              const question =
                scoped && scoped !== 'ALL'
                  ? `${zenoLang === 'de' ? 'Fach' : 'Subject'}: ${scoped}. ${prompt}`
                  : prompt;
              const result = await askGroundedTutor({
                subject: activeSubject,
                question,
                mode: tutorMode,
                adaptiveMode,
                complexityOverride: state.complexityOverride,
                languageMode: state.languageMode,
              });
              const reply = result.data.reply || '';
              if (!reply.trim() || /no matching note|keinen passenden Abschnitt|could not find a matching/i.test(reply)) {
                return '';
              }
              return reply;
            }}
            onGradeLogged={(payload) => {
              const signedIn = Boolean(cloudUser);
              const key = gradesStorageKey(signedIn);
              const existing = loadJSON<GradeEntry[]>(key, []);
              const now = new Date();
              const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
              const entry: GradeEntry = {
                id: `g-${Date.now()}`,
                subject: (payload.subject || 'GEN').slice(0, 8).toUpperCase(),
                title: zenoLang === 'de' ? 'Aus dem Chat' : 'Logged from chat',
                category: 'quiz',
                weight: 1,
                value: payload.value,
                date,
              };
              const next = [...(Array.isArray(existing) ? existing : []), entry];
              saveJSON(key, next);
              window.dispatchEvent(new Event('zeno-grades-changed'));
              const avg =
                next.reduce((s, g) => s + g.value * g.weight, 0) /
                Math.max(0.001, next.reduce((s, g) => s + g.weight, 0));
              const rounded = Math.round(avg);
              return zenoLang === 'de'
                ? `Note ${payload.value} in ${entry.subject} gespeichert. Gewichteter Schnitt: ${avg.toFixed(2)}. Prognose: Note ${rounded}.`
                : `Saved grade ${payload.value} in ${entry.subject}. Weighted average: ${avg.toFixed(2)}. Prediction: Note ${rounded}.`;
            }}
            mainOverride={
              state.activeView === 'not_found' ? (
                <div className="max-w-[480px] mx-auto py-16 px-4 text-center space-y-4 animate-page-enter">
                  <h1 className="font-serif text-2xl m-0" style={{ color: 'var(--ink)' }}>
                    {state.languageMode === 'de_only' ? 'Seite nicht gefunden' : 'Page not found'}
                  </h1>
                  <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>
                    {state.languageMode === 'de_only'
                      ? 'Diese Adresse gehört zu keiner Ansicht in Zeno.'
                      : 'This address does not match any view in Zeno.'}
                  </p>
                  <button
                    type="button"
                    className="lh-btn primary min-h-[44px]"
                    onClick={() => handleSelectView('home')}
                  >
                    {state.languageMode === 'de_only' ? 'Zur Startseite' : 'Back to Home'}
                  </button>
                </div>
              ) : state.activeView === 'home' && zenoView === 'home' && !zenoChatActive ? (
                <HomeChatView
                  key={chatResetVersion}
                  subject={activeSubject}
                  subjects={state.subjects}
                  adaptiveMode={adaptiveMode}
                  complexityOverride={state.complexityOverride}
                  classGrade={state.userProfile.classGrade}
                  languageMode={state.languageMode}
                  historyMessages={state.tutorHistoryBySubject[activeSubject.id] ?? []}
                  onAppendMessages={handleAppendTutorMessages}
                  onSelectSubject={handleSelectSubject}
                  onSelectView={handleSelectView}
                  onStartWhiteboard={() => {
                    setWbResetVersion((n) => n + 1);
                    handleSelectView('whiteboard');
                  }}
                  onNewChat={() => setWbResetVersion((n) => n + 1)}
                  onOpenSpickzettel={() => setSpickzettelOpen(true)}
                  onAddFlashcard={handleAddFlashcardDirect}
                  onInspectCitation={handleInspectCitation}
                  onToast={showToast}
                />
              ) : (
                legacyMain
              )
            }
          />
        </Suspense>
        {mobileSourcesOpen && !strictExamLocked && (
          <div className="fixed inset-0 z-[210] flex justify-end bg-black/40 no-print animate-backdrop-in">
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
        <Suspense fallback={null}>
          {tutorOpen && !strictExamLocked && (
            <GroundedTutorDrawer
              open={tutorOpen && !strictExamLocked}
              subject={activeSubject}
              messages={state.tutorHistoryBySubject[activeSubject.id] ?? []}
              adaptiveMode={adaptiveMode}
              complexityOverride={state.complexityOverride}
              languageMode={state.languageMode}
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
          {scannerOpen && (
            <BoardScannerModal
              subject={activeSubject}
              onSaveSource={handleAddSource}
              onClose={() => setScannerOpen(false)}
            />
          )}
          {previewSource && (
            <SourcePreviewModal
              source={previewSource.source}
              initialPage={previewSource.pageNumber}
              languageMode={state.languageMode}
              onClose={() => setPreviewSource(null)}
            />
          )}
        </Suspense>
        {consentOpen && (
          <Suspense fallback={null}>
            <ConsentGateModal
              open={consentOpen}
              languageMode={state.languageMode}
              currentConsent={dsgvoConsent}
              contextReason={consentReason}
              onSaveConsent={(next) => {
                setDsgvoConsent(next);
                setConsentOpen(false);
                if (consentResolverRef.current) {
                  const resolve = consentResolverRef.current;
                  consentResolverRef.current = null;
                  resolve(next);
                }
              }}
              onOpenLegal={(page) => {
                setConsentOpen(false);
                if (consentResolverRef.current) {
                  const resolve = consentResolverRef.current;
                  consentResolverRef.current = null;
                  resolve(null);
                }
                handleSelectView(page === 'impressum' ? 'legal_impressum' : 'legal_datenschutz');
              }}
              onClose={() => {
                setConsentOpen(false);
                if (consentResolverRef.current) {
                  const resolve = consentResolverRef.current;
                  consentResolverRef.current = null;
                  resolve(null);
                }
              }}
            />
          </Suspense>
        )}
        {spickzettelOpen && (
          <Suspense fallback={null}>
            <SpickzettelBuilderModal
              open={spickzettelOpen}
              lang={zenoLang}
              subjects={spickzettelSubjects}
              activeSubjectId={activeSubject.id}
              isSignedIn={Boolean(cloudUser)}
              onClose={() => setSpickzettelOpen(false)}
              onOpenFullA4Sheet={() => {
                setSpickzettelOpen(false);
                setDailyFlowInitialTab('spickzettel');
                handleSelectView('daily_flow');
              }}
              onToast={showToast}
            />
          </Suspense>
        )}
        {quickJumpOpen && !strictExamLocked && (
          <Suspense fallback={null}>
            <QuickJumpModal
              subjects={spickzettelSubjects.length > 0 ? spickzettelSubjects : state.subjects}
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
          </Suspense>
        )}
        {shortcutsOpen && (
          <Suspense fallback={null}>
            <ShortcutsModal
              onClose={() => setShortcutsOpen(false)}
              onOpenQuickJump={() => {
                setShortcutsOpen(false);
                setQuickJumpOpen(true);
              }}
            />
          </Suspense>
        )}
        {toastMsg && (
          <div role="status" aria-live="polite" className="lh-toast no-print">
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {/* Reading Rule Spotlight (horizontal cursor-tracking band) */}
      <div
        className="reading-rule no-print"
        aria-hidden="true"
        style={{ top: `${rulerY}px` }}
      />

      {/* F87 Distraction-Free Full-Screen Exit Control */}
      {distractionFree && (
        <div className="fixed top-3 right-3 z-40 no-print">
          <button
            type="button"
            onClick={() => setDistractionFree(false)}
            className="lh-btn sm"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Exit Focus (F)</span>
          </button>
        </div>
      )}

      {/* WCAG 2.1 AA Skip-to-Content Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[300] focus:px-3 focus:py-2 focus:rounded-[6px] focus:bg-[#292524] focus:text-[#FFF8F0] focus:text-xs focus:font-semibold"
      >
        {state.languageMode === 'de_only' ? 'Zum Hauptinhalt springen' : 'Skip to content'}
      </a>

      <div className="lh-shell">
        {/* Hover-to-expand floating left rail (desktop) */}
        {!distractionFree && (
          <SubjectSidebar
            activeView={state.activeView}
            languageMode={state.languageMode}
            strictExamLocked={strictExamLocked}
            inboxCount={inboxCount}
            subjectCount={state.subjects.length}
            pinned={sidebarPinned}
            onTogglePinned={() => {
              const next = !sidebarPinned;
              setSidebarPinned(next);
              showToast(next ? 'Sidebar pinned' : 'Sidebar set to hover-expand');
            }}
            onSelectView={handleSelectView}
            onOpenCommandPalette={() => setQuickJumpOpen(true)}
          />
        )}

        {/* Mobile slide-over navigation drawer (<= 720px) */}
        {mobileNavOpen && !distractionFree && (
          <SubjectSidebar
            activeView={state.activeView}
            languageMode={state.languageMode}
            strictExamLocked={strictExamLocked}
            inboxCount={inboxCount}
            subjectCount={state.subjects.length}
            mobileOpen
            onCloseMobile={() => setMobileNavOpen(false)}
            onSelectView={handleSelectView}
            onOpenCommandPalette={() => setQuickJumpOpen(true)}
          />
        )}

        <div className="lh-main">
          {!distractionFree && (
            <TopBar
              activeView={state.activeView}
              subject={activeSubject}
              subjectCount={state.subjects.length}
              country={state.userProfile.country}
              languageMode={state.languageMode}
              theme={theme}
              strictExamLocked={strictExamLocked}
              authReady={authReady}
              cloudUser={cloudUser}
              cloudStatus={cloudStatus}
              onToggleTheme={() => {
                const next = theme === 'dark' ? 'light' : 'dark';
                setTheme(next);
                const isDe = state.languageMode === 'de_only';
                showToast(
                  isDe
                    ? next === 'dark'
                      ? 'Dunkles Papier'
                      : 'Helles Papier'
                    : next === 'dark'
                      ? 'Warm Dark theme'
                      : 'Light Paper theme'
                );
              }}
              onOpenMobileNav={() => setMobileNavOpen(true)}
              onOpenCommandPalette={() => setQuickJumpOpen(true)}
              onOpenSpickzettel={() => setSpickzettelOpen(true)}
              onOpenAccessibility={() => setA11yOpen(true)}
              onSelectView={handleSelectView}
            />
          )}

          <div className="flex-1 flex min-h-0 min-w-0">
            <main id="main-content" className="lh-workspace min-w-0 flex-1">
              <ErrorBoundary
                resetKey={`${activeSubject.id}:${state.activeView}`}
                onResetToSafe={() =>
                  setState((prev) => ({
                    ...prev,
                    activeSubjectId: 'biology',
                    activeView: 'home',
                  }))
                }
              >
                <Suspense fallback={<PaperSkeleton />}>
                  {state.activeView === 'home' && (
                    <HomeChatView
                      key={chatResetVersion}
                      subject={activeSubject}
                      subjects={state.subjects}
                      adaptiveMode={adaptiveMode}
                      complexityOverride={state.complexityOverride}
                      classGrade={state.userProfile.classGrade}
                      languageMode={state.languageMode}
                      historyMessages={state.tutorHistoryBySubject[activeSubject.id] ?? []}
                      onAppendMessages={handleAppendTutorMessages}
                      onSelectSubject={handleSelectSubject}
                      onSelectView={handleSelectView}
                      onStartWhiteboard={() => {
                        setWbResetVersion((n) => n + 1);
                        handleSelectView('whiteboard');
                      }}
                      onNewChat={() => setWbResetVersion((n) => n + 1)}
                      onOpenSpickzettel={() => setSpickzettelOpen(true)}
                      onAddFlashcard={handleAddFlashcardDirect}
                      onInspectCitation={handleInspectCitation}
                      onToast={showToast}
                    />
                  )}

                  {state.activeView === 'overview' && (
                    <OverviewView
                      subjects={state.subjects}
                      inboxItems={state.inboxItems}
                      languageMode={state.languageMode}
                      onSelectView={handleSelectView}
                      onQuickSaveNote={handleQuickSaveNote}
                    />
                  )}

                  {state.activeView === 'inbox' && (
                    <SchoolDumpInboxView
                      subjects={state.subjects}
                      inboxItems={state.inboxItems}
                      languageMode={state.languageMode}
                      onAddInboxItem={handleAddInboxItem}
                      onUpdateInboxItem={handleUpdateInboxItem}
                      onMergeSelectedItems={handleMergeSelectedItems}
                      onFileItemToSubject={handleFileItemToSubject}
                      onKeepSharpest={handleKeepSharpest}
                      onResolveDiffAlert={handleResolveDiffAlert}
                      onToast={showToast}
                    />
                  )}

                  {state.activeView === 'subjects' && (
                    <SubjectsHubView
                      subjects={state.subjects}
                      activeSubjectId={activeSubject.id}
                      languageMode={state.languageMode}
                      onSelectSubject={handleSelectSubject}
                      onSelectView={handleSelectView}
                      onAddSubject={handleAddSubject}
                      onOpenSources={() => setMobileSourcesOpen(true)}
                      onToast={showToast}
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

                  {state.activeView === 'whiteboard' && (
                    <WhiteboardView
                      subject={activeSubject}
                      languageMode={state.languageMode}
                      boardResetVersion={wbResetVersion}
                      onExit={() => handleSelectView('home')}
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
                        showToast('Saved to Flashcards');
                      }}
                      onExit={() => handleSelectView('home')}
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

                  {state.activeView === 'timetable' && (
                    <TimetableTab
                      subjects={state.subjects}
                      activeSubjectId={activeSubject.id}
                      languageMode={state.languageMode}
                      onSelectSubject={(id) => {
                        handleSelectSubject(id);
                        handleSelectView('home');
                      }}
                    />
                  )}

                  {state.activeView === 'login' && (
                    <LoginView
                      languageMode={state.languageMode}
                      authReady={authReady}
                      cloudUser={cloudUser}
                      cloudStatus={cloudStatus}
                      cloudLastSyncedAt={cloudLastSyncedAt}
                      cloudError={cloudError}
                      cloudNeedsBrowserLink={cloudNeedsBrowserLink}
                      standaloneUrl={standaloneUrl}
                      isEmbeddedIframe={embeddedIframe}
                      onSignInGoogle={handleCloudSignInGoogle}
                      onSignInEmail={handleCloudSignInEmail}
                      onSignUpEmail={handleCloudSignUpEmail}
                      onSignOut={handleCloudSignOut}
                      onSyncNow={handleCloudSyncNow}
                      onClearError={() => setCloudError(null)}
                      onSelectView={handleSelectView}
                    />
                  )}

                  {state.activeView === 'settings' && (
                    <AccountAndScalesView
                      userProfile={state.userProfile}
                      subjects={state.subjects}
                      languageMode={state.languageMode}
                      dsgvoConsent={dsgvoConsent}
                      authReady={authReady}
                      cloudUser={cloudUser}
                      cloudStatus={cloudStatus}
                      cloudLastSyncedAt={cloudLastSyncedAt}
                      cloudError={cloudError}
                      cloudNeedsBrowserLink={cloudNeedsBrowserLink}
                      standaloneUrl={standaloneUrl}
                      isEmbeddedIframe={embeddedIframe}
                      onCloudSignInGoogle={handleCloudSignInGoogle}
                      onCloudSignInEmail={handleCloudSignInEmail}
                      onCloudSignUpEmail={handleCloudSignUpEmail}
                      onCloudSignOut={handleCloudSignOut}
                      onCloudSyncNow={handleCloudSyncNow}
                      onClearCloudError={() => setCloudError(null)}
                      onUpdateProfile={handleUpdateProfile}
                      onResetSavedData={handleResetSavedData}
                      onSelectView={handleSelectView}
                      onOpenConsent={() => {
                        setConsentReason('settings');
                        setConsentOpen(true);
                      }}
                      onToast={showToast}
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
                        setStudySecondsLeft(STUDY_PHASE_SECONDS[phase]);
                      }}
                      onToggleStudyRunning={() => setStudyRunning((r) => !r)}
                      onResetStudyBlock={() => {
                        setStudyRunning(false);
                        setStudySecondsLeft(STUDY_PHASE_SECONDS[studyPhase]);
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

                  {(state.activeView === 'legal_impressum' || state.activeView === 'legal_datenschutz') && (
                    <LegalPagesView
                      page={state.activeView === 'legal_impressum' ? 'impressum' : 'datenschutz'}
                      languageMode={state.languageMode}
                      onSwitchPage={(p) =>
                        handleSelectView(p === 'impressum' ? 'legal_impressum' : 'legal_datenschutz')
                      }
                      onBack={() => handleSelectView(previousViewRef.current || 'home')}
                      onOpenConsent={() => {
                        setConsentReason('settings');
                        setConsentOpen(true);
                      }}
                    />
                  )}

                  {state.activeView === 'not_found' && (
                    <div className="max-w-[480px] mx-auto py-16 px-4 text-center space-y-4 animate-page-enter">
                      <h1 className="font-serif text-2xl m-0" style={{ color: 'var(--ink)' }}>
                        {state.languageMode === 'de_only' ? 'Seite nicht gefunden' : 'Page not found'}
                      </h1>
                      <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>
                        {state.languageMode === 'de_only'
                          ? 'Diese Adresse gehört zu keiner Ansicht in Zeno.'
                          : 'This address does not match any view in Zeno.'}
                      </p>
                      <button
                        type="button"
                        className="lh-btn primary min-h-[44px]"
                        onClick={() => handleSelectView('home')}
                      >
                        {state.languageMode === 'de_only' ? 'Zur Startseite' : 'Back to Home'}
                      </button>
                    </div>
                  )}
                </Suspense>
              </ErrorBoundary>
            </main>

            {/* Right Grounded Sources Drawer on Study Workspace */}
            {showRightSourcesRail && desktopSourcesOpen && (
              <div className="hidden xl:block w-[296px] 2xl:w-[320px] shrink-0 h-[calc(100vh-58px)] sticky top-[58px] no-print">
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
                    onCloseMobile={() => setDesktopSourcesOpen(false)}
                    gaps={gapSuggestions}
                    examLock={strictExamLocked}
                    grade={state.userProfile.classGrade}
                    onAddGap={handleAddGap}
                    onSkipGap={handleSkipGap}
                  />
                </Suspense>
              </div>
            )}

            {showRightSourcesRail && !desktopSourcesOpen && (
              <div className="hidden xl:flex shrink-0 items-start pt-4 pr-3 no-print">
                <button
                  type="button"
                  onClick={() => setDesktopSourcesOpen(true)}
                  aria-label="Open grounded sources drawer"
                  className="lh-btn sm sticky top-[74px]"
                >
                  {state.languageMode === 'de_only'
                    ? `Quellen (${activeSubject.sources.length})`
                    : `Sources (${activeSubject.sources.length})`}
                </button>
              </div>
            )}
          </div>

          {!distractionFree && (
            <LegalFooter
              languageMode={state.languageMode}
              isSignedIn={Boolean(cloudUser)}
              onSelectView={handleSelectView}
              onOpenConsent={() => {
                setConsentReason('settings');
                setConsentOpen(true);
              }}
            />
          )}
        </div>
      </div>

      {/* Grounded Sources Slide-Over Drawer */}
      {mobileSourcesOpen && !strictExamLocked && (
        <div className="fixed inset-0 z-[210] flex justify-end bg-black/40 no-print animate-backdrop-in">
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

      {/* Lazy Modals & Drawers */}
      <Suspense fallback={null}>
        {!strictExamLocked && (
          <WordDefinitionPopover
            subject={activeSubject}
            classGrade={state.userProfile.classGrade}
            languageMode={state.languageMode}
          />
        )}

        {spickzettelOpen && (
          <SpickzettelBuilderModal
            open={spickzettelOpen}
            lang={zenoLang}
            subjects={spickzettelSubjects}
            activeSubjectId={activeSubject.id}
            isSignedIn={Boolean(cloudUser)}
            onClose={() => setSpickzettelOpen(false)}
            onOpenFullA4Sheet={() => {
              setSpickzettelOpen(false);
              setDailyFlowInitialTab('spickzettel');
              handleSelectView('daily_flow');
            }}
            onToast={showToast}
          />
        )}

        {a11yOpen && (
          <AccessibilityModal
            open={a11yOpen}
            accessibility={state.accessibility}
            languageMode={state.languageMode}
            complexityOverride={state.complexityOverride}
            energyLevel={state.energyLevel}
            onUpdateAccessibility={handleUpdateAccessibility}
            onToggleLanguage={handleToggleLanguage}
            onChangeComplexity={handleChangeComplexity}
            onChangeEnergy={handleChangeEnergy}
            onClose={() => setA11yOpen(false)}
            onToast={showToast}
          />
        )}

        {tutorOpen && !strictExamLocked && (
          <GroundedTutorDrawer
            open={tutorOpen && !strictExamLocked}
            subject={activeSubject}
            messages={state.tutorHistoryBySubject[activeSubject.id] ?? []}
            adaptiveMode={adaptiveMode}
            complexityOverride={state.complexityOverride}
            languageMode={state.languageMode}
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

        {consentOpen && (
          <ConsentGateModal
            open={consentOpen}
            languageMode={state.languageMode}
            currentConsent={dsgvoConsent}
            contextReason={consentReason}
            onSaveConsent={(next) => {
              setDsgvoConsent(next);
              setConsentOpen(false);
              if (consentResolverRef.current) {
                const resolve = consentResolverRef.current;
                consentResolverRef.current = null;
                resolve(next);
              }
            }}
            onOpenLegal={(page) => {
              setConsentOpen(false);
              if (consentResolverRef.current) {
                const resolve = consentResolverRef.current;
                consentResolverRef.current = null;
                resolve(null);
              }
              handleSelectView(page === 'impressum' ? 'legal_impressum' : 'legal_datenschutz');
            }}
            onClose={() => {
              setConsentOpen(false);
              if (consentResolverRef.current) {
                const resolve = consentResolverRef.current;
                consentResolverRef.current = null;
                resolve(null);
              }
            }}
          />
        )}

        {shortcutsOpen && (
          <ShortcutsModal
            onClose={() => setShortcutsOpen(false)}
            onOpenQuickJump={() => {
              setShortcutsOpen(false);
              setQuickJumpOpen(true);
            }}
          />
        )}

        {scannerOpen && (
          <BoardScannerModal
            subject={activeSubject}
            onSaveSource={handleAddSource}
            onClose={() => setScannerOpen(false)}
          />
        )}

        {previewSource && (
          <SourcePreviewModal
            source={previewSource.source}
            initialPage={previewSource.pageNumber}
            languageMode={state.languageMode}
            onClose={() => setPreviewSource(null)}
          />
        )}

        {morningWarmupOpen && (
          <MorningWarmupModal
            subjects={state.subjects}
            languageMode={state.languageMode}
            onClose={() => setMorningWarmupOpen(false)}
          />
        )}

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
      </Suspense>

      {/* Global Toast Pill */}
      {toastMsg && (
        <div role="status" aria-live="polite" className="lh-toast no-print">
          {toastMsg}
        </div>
      )}
    </>
  );
}
