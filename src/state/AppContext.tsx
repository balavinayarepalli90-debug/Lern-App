import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEMO_CHATS } from "../data/demoSeeds/chats";
import { FLASHCARDS } from "../data/demoSeeds/exams";
import { DEMO_GAPS, DEMO_SOURCES } from "../data/demoSeeds/sources";
import { DEMO_TIMETABLE } from "../data/demoSeeds/timetable";
import { canAddAiSource, markStaleIfCovered, resetSkipsAfterUpload } from "../lib/gapRules";
import { validateMessageSpans } from "../lib/spanValidator";
import type { ChatMessage, TutorMode, UnderlineDeckDraft } from "../types/chat";
import type { GapSuggestion, Source } from "../types/sources";
import type { AdaptiveMode, LangMode, MasteryState, SubjectId } from "../types/subjects";
import type { TimetableWeek } from "../types/timetable";

export type ViewId =
  | "home"
  | "plan"
  | "practice"
  | "search"
  | "archive"
  | "subject"
  | "sources"
  | "tutor"
  | "exam"
  | "path"
  | "flashcards"
  | "spickzettel"
  | "predictor";

interface Profile {
  alias: string;
  school: string;
  klasse: string;
  grade: number;
}

interface AppState {
  theme: "light" | "dark";
  lang: LangMode;
  adaptive: AdaptiveMode;
  examLock: boolean;
  dyslexia: boolean;
  profile: Profile;
  sources: Source[];
  gaps: GapSuggestion[];
  chats: Record<SubjectId, ChatMessage[]>;
  timetable: TimetableWeek;
  flashcards: Record<SubjectId, Array<{ id: string; front: string; back: string; mastery: MasteryState }>>;
  spickzettel: string[];
  setupDismissed: boolean;
  apiKey: string;
  tutorMode: TutorMode;
  lastSubject: SubjectId;
  undoSourceId: string | null;
}

interface AppContextValue extends AppState {
  setTheme: (theme: "light" | "dark") => void;
  setLang: (lang: LangMode) => void;
  setAdaptive: (mode: AdaptiveMode) => void;
  setExamLock: (lock: boolean) => void;
  setDyslexia: (on: boolean) => void;
  setProfile: (profile: Profile) => void;
  setTutorMode: (mode: TutorMode) => void;
  setLastSubject: (id: SubjectId) => void;
  setApiKey: (key: string) => void;
  dismissSetup: () => void;
  addTeacherSource: (source: Source) => void;
  previewGap: (id: string) => void;
  addGap: (id: string) => void;
  skipGap: (id: string) => void;
  undoAdd: () => void;
  sendTutor: (subject: SubjectId, text: string) => void;
  saveCards: (subject: SubjectId, cards: UnderlineDeckDraft[]) => void;
  addSpickzettel: (lines: string[]) => void;
  addLessonTask: (blockId: string, text: string) => void;
  toggleWeekend: () => void;
}

const STORAGE_KEY = "lernheft-v21";

function seedCards(): AppState["flashcards"] {
  const entries = Object.entries(FLASHCARDS) as Array<
    [SubjectId, Array<{ id: string; front: string; back: string }>]
  >;
  return Object.fromEntries(
    entries.map(([id, cards]) => [id, cards.map((c) => ({ ...c, mastery: "new" as const }))]),
  ) as AppState["flashcards"];
}

function defaultState(): AppState {
  return {
    theme: "light",
    lang: "EN+DE",
    adaptive: "builder",
    examLock: false,
    dyslexia: false,
    profile: { alias: "<student>", school: "<school>", klasse: "<class>", grade: 8 },
    sources: DEMO_SOURCES,
    gaps: DEMO_GAPS,
    chats: DEMO_CHATS,
    timetable: DEMO_TIMETABLE,
    flashcards: seedCards(),
    spickzettel: [],
    setupDismissed: false,
    apiKey: "",
    tutorMode: "guide_me",
    lastSubject: "biology",
    undoSourceId: null,
  };
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...(JSON.parse(raw) as AppState) };
  } catch {
    return defaultState();
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => defaultState());

  useEffect(() => {
    setState(loadState());
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.adaptive = state.adaptive;
    document.documentElement.dataset.dyslexia = state.dyslexia ? "on" : "off";
  }, [state]);

  const value = useMemo<AppContextValue>(() => {
    return {
      ...state,
      setTheme: (theme) => setState((s) => ({ ...s, theme })),
      setLang: (lang) => setState((s) => ({ ...s, lang })),
      setAdaptive: (adaptive) => setState((s) => ({ ...s, adaptive })),
      setExamLock: (examLock) => setState((s) => ({ ...s, examLock })),
      setDyslexia: (dyslexia) => setState((s) => ({ ...s, dyslexia })),
      setProfile: (profile) => setState((s) => ({ ...s, profile })),
      setTutorMode: (tutorMode) => setState((s) => ({ ...s, tutorMode })),
      setLastSubject: (lastSubject) => setState((s) => ({ ...s, lastSubject })),
      setApiKey: (apiKey) => setState((s) => ({ ...s, apiKey })),
      dismissSetup: () => setState((s) => ({ ...s, setupDismissed: true })),
      addTeacherSource: (source) =>
        setState((s) => {
          const sources = [...s.sources, source];
          return {
            ...s,
            sources,
            gaps: markStaleIfCovered(resetSkipsAfterUpload(s.gaps, source.unitId), sources),
          };
        }),
      previewGap: () => undefined,
      addGap: (id) =>
        setState((s) => {
          const gap = s.gaps.find((g) => g.sourceId === id);
          if (!gap || !canAddAiSource(s.sources, gap.unitId)) return s;
          const source: Source = {
            id: gap.sourceId,
            subject: gap.subject,
            unitId: gap.unitId,
            title: gap.title,
            origin: "ai_added",
            pages: 1,
            extractedText: gap.previewExcerpt,
            citationLabel: "[AI-added]",
            addedAt: new Date().toISOString(),
            citationCount: 0,
          };
          return {
            ...s,
            sources: [...s.sources, source],
            gaps: s.gaps.map((g) => (g.sourceId === id ? { ...g, status: "added" } : g)),
            undoSourceId: source.id,
          };
        }),
      skipGap: (id) =>
        setState((s) => ({
          ...s,
          gaps: s.gaps.map((g) =>
            g.sourceId === id
              ? { ...g, skipCount: g.skipCount + 1, status: "skipped" }
              : g,
          ),
        })),
      undoAdd: () =>
        setState((s) => {
          if (!s.undoSourceId) return s;
          return {
            ...s,
            sources: s.sources.filter((src) => src.id !== s.undoSourceId),
            gaps: s.gaps.map((g) =>
              g.sourceId === s.undoSourceId ? { ...g, status: "pending_approval" } : g,
            ),
            undoSourceId: null,
          };
        }),
      sendTutor: (subject, text) =>
        setState((s) => {
          const student: ChatMessage = {
            id: `st-${Date.now()}`,
            role: "student",
            rawText: text,
            spans: [{ text, kind: "plain" }],
            createdAt: new Date().toISOString(),
          };
          const demo = (s.chats[subject] ?? []).find((m) => m.role === "tutor");
          const replyText =
            s.tutorMode === "guide_me"
              ? "Start with the lesson rule. Convert or name the Fachbegriff before the final result."
              : demo?.rawText ?? "Use the teacher sheet wording for this unit.";
          const replySpans =
            s.tutorMode === "guide_me"
              ? [
                  { text: "Start with the lesson rule. ", kind: "plain" as const },
                  { text: "Convert or name the Fachbegriff", kind: "must_know" as const },
                  { text: " before the final result.", kind: "plain" as const },
                ]
              : demo?.spans ?? [{ text: replyText, kind: "plain" as const }];
          const checked = validateMessageSpans(replyText, replySpans);
          const tutor: ChatMessage = {
            id: `tu-${Date.now()}`,
            role: "tutor",
            rawText: replyText,
            spans: checked.spans,
            fallbackPlain: checked.fallbackPlain,
            isDemo: !s.apiKey,
            citation: demo?.citation,
            sourceOrigin: demo?.sourceOrigin ?? "teacher",
            createdAt: new Date().toISOString(),
          };
          return {
            ...s,
            chats: { ...s.chats, [subject]: [...(s.chats[subject] ?? []), student, tutor] },
          };
        }),
      saveCards: (subject, cards) =>
        setState((s) => ({
          ...s,
          flashcards: {
            ...s.flashcards,
            [subject]: [
              ...(s.flashcards[subject] ?? []),
              ...cards.map((c) => ({
                id: c.id,
                front: c.front,
                back: c.back,
                mastery: "new" as const,
              })),
            ],
          },
        })),
      addSpickzettel: (lines) => setState((s) => ({ ...s, spickzettel: [...s.spickzettel, ...lines] })),
      addLessonTask: (blockId, text) =>
        setState((s) => ({
          ...s,
          timetable: {
            ...s.timetable,
            blocks: s.timetable.blocks.map((b) =>
              b.id === blockId
                ? { ...b, tasks: [...b.tasks, { id: `task-${Date.now()}`, text, done: false }] }
                : b,
            ),
          },
        })),
      toggleWeekend: () =>
        setState((s) => ({
          ...s,
          timetable: { ...s.timetable, showWeekend: !s.timetable.showWeekend },
        })),
    };
  }, [state]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("AppProvider missing");
  return ctx;
}
