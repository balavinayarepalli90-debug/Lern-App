import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  Home,
  Inbox,
  Menu,
  MessageCircle,
  Moon,
  Sun,
} from 'lucide-react';
import { ToolErrorBoundary } from './components/ToolErrorBoundary';
import { PaperSkeleton } from './components/PaperSkeleton';
import { QuickJumpModal } from './components/QuickJumpModal';
import { ChatWindow } from './components/chat/ChatWindow';
import { DumpInboxModal } from './components/DumpInboxModal';
import { GroundedSourcesRail } from './components/GroundedSourcesRail';
import { TimetableView } from './components/timetable/TimetableView';
import { SUBJECTS, loadHub, subjectMeta } from './data/catalog';
import { useLocalProfile } from './hooks/useLocalProfile';
import { daysUntil } from './lib/lekDate';
import { LH_KEYS, readVersioned, writeVersioned } from './lib/lhStorage';
import type { SubjectCode, ThemeMode } from './types/chat';
import type { SubjectHub, SubjectId, ToolId } from './types';
import type { TimetableSlot } from './types/timetable';
import { HomeDashboard } from './views/HomeDashboard';
import { LibraryView } from './views/LibraryView';
import { SubjectHubLite } from './views/SubjectHubLite';

const StudyWorkspaceView = lazy(() =>
  import('./views/StudyWorkspaceView').then((mod) => ({ default: mod.StudyWorkspaceView })),
);
const ProbeLekView = lazy(() => import('./views/ProbeLekView').then((mod) => ({ default: mod.ProbeLekView })));
const TeacherDnaView = lazy(() => import('./views/TeacherDnaView').then((mod) => ({ default: mod.TeacherDnaView })));
const LekPredictorView = lazy(() =>
  import('./views/LekPredictorView').then((mod) => ({ default: mod.LekPredictorView })),
);
const ActiveLearningView = lazy(() =>
  import('./views/ActiveLearningView').then((mod) => ({ default: mod.ActiveLearningView })),
);
const DailyFlowView = lazy(() => import('./views/DailyFlowView').then((mod) => ({ default: mod.DailyFlowView })));

type ShellView = 'home' | 'workspace' | 'practice' | 'probe' | 'tutor' | 'timetable' | 'library' | ToolId;

const SUBJECT_CODE: Record<SubjectId, SubjectCode> = {
  physics: 'Ph',
  math: 'Ma',
  german: 'Deu',
  english: 'Eng',
  history: 'Ges',
  biology: 'Bio',
  politics: 'PB',
  wat: 'Geo',
};

const POWER_TOOLS: Array<{ id: ShellView; label: string }> = [
  { id: 'dna', label: 'Teacher DNA' },
  { id: 'predictor', label: 'LEK Predictor' },
  { id: 'flow', label: 'Calm Flow & A4 Sheet' },
];

const STUDY_FLOW: Array<{ id: ShellView; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Simple Home', icon: Home },
  { id: 'workspace', label: 'Study Workspace', icon: BookOpen },
  { id: 'practice', label: 'Practice & Drills', icon: CheckSquare },
  { id: 'probe', label: 'Check My Test', icon: CheckSquare },
];

export default function App() {
  const [subjectId, setSubjectId] = useState<SubjectId>('physics');
  const [view, setView] = useState<ShellView>('home');
  const [hub, setHub] = useState<SubjectHub | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => readVersioned(LH_KEYS.theme, 'light'));
  const [dyslexia, setDyslexia] = useState(() => readVersioned(LH_KEYS.dyslexia, false));
  const [languageMode, setLanguageMode] = useState<'DE' | 'EN' | 'BILINGUAL'>(() => readVersioned(LH_KEYS.language, 'BILINGUAL'));
  const [jumpOpen, setJumpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [powerOpen, setPowerOpen] = useState(false);
  const [dumpOpen, setDumpOpen] = useState(false);
  const [hubSlot, setHubSlot] = useState<TimetableSlot | null>(null);
  const { profile, examNameLine, dnaSubtitle } = useLocalProfile();
  const bilingual = languageMode !== 'DE';
  const meta = subjectMeta(subjectId);
  const subjectCode = SUBJECT_CODE[subjectId];
  const lekDays = hub ? daysUntil(hub.lekDate) : null;

  useEffect(() => {
    let cancelled = false;
    void loadHub(subjectId).then((next) => {
      if (!cancelled) setHub(next);
    });
    return () => {
      cancelled = true;
    };
  }, [subjectId]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    writeVersioned(LH_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('dyslexia', dyslexia);
    writeVersioned(LH_KEYS.dyslexia, dyslexia);
  }, [dyslexia]);

  useEffect(() => {
    writeVersioned(LH_KEYS.language, languageMode);
  }, [languageMode]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setJumpOpen(true);
      }
      if (!typing && event.key.toLowerCase() === 't') {
        setView('tutor');
      }
      if (event.key === 'Escape') {
        setJumpOpen(false);
        setMenuOpen(false);
        setDumpOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openView = useCallback((next: ShellView) => {
    setView(next);
    setHubSlot(null);
    setMenuOpen(false);
  }, []);

  const openSubject = useCallback((code: SubjectCode, slot?: TimetableSlot) => {
    const mapped = (Object.entries(SUBJECT_CODE) as Array<[SubjectId, SubjectCode]>).find(([, value]) => value === code)?.[0];
    if (mapped) setSubjectId(mapped);
    setHubSlot(slot ?? null);
    setView(slot ? 'timetable' : 'workspace');
  }, []);

  const resetToSafe = useCallback(() => {
    setView('home');
    setHubSlot(null);
  }, []);

  const toolOutlet = useMemo(() => {
    if (hubSlot) {
      return (
        <SubjectHubLite
          code={subjectCode}
          slot={hubSlot}
          onAskTutor={() => {
            setHubSlot(null);
            setView('tutor');
          }}
          onBack={() => setHubSlot(null)}
        />
      );
    }
    if (view === 'home') {
      if (!hub) return <PaperSkeleton />;
      return (
        <HomeDashboard
          hub={hub}
          displayName={profile.displayName}
          onGo={(tool) => openView(tool)}
          onOpenDump={() => setDumpOpen(true)}
          onSelectSubject={(id) => setSubjectId(id)}
        />
      );
    }
    if (view === 'tutor') {
      return <ChatWindow subject={subjectCode} languageMode={languageMode} onOpenSubject={(code) => openSubject(code)} />;
    }
    if (view === 'timetable') return <TimetableView onOpenSubject={openSubject} />;
    if (view === 'library') return <LibraryView onGo={(next) => openView(next)} />;
    if (view === 'practice') {
      return (
        <div className="mx-auto max-w-xl space-y-3 py-4">
          <h1 className="font-brand text-2xl">Practice & Drills</h1>
          <p className="text-sm" style={{ color: 'var(--secondary)' }}>
            Quizzes, flashcards, and active review for {meta.name}.
          </p>
          <button type="button" className="min-h-11 w-full rounded border px-4 text-left" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }} onClick={() => openView('workspace')}>
            Study Workspace
          </button>
          <button type="button" className="min-h-11 w-full rounded border px-4 text-left" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }} onClick={() => openView('active')}>
            Active Learning
          </button>
        </div>
      );
    }
    if (!hub) return <PaperSkeleton />;
    if (view === 'workspace') {
      return (
        <StudyWorkspaceView
          hub={hub}
          bilingual={bilingual}
          onOpenProbe={() => openView('probe')}
          onOpenPredictor={() => openView('predictor')}
        />
      );
    }
    if (view === 'probe') return <ProbeLekView hub={hub} examNameLine={examNameLine} />;
    if (view === 'dna') return <TeacherDnaView hub={hub} dnaSubtitle={dnaSubtitle} />;
    if (view === 'predictor') return <LekPredictorView hub={hub} />;
    if (view === 'active') return <ActiveLearningView hub={hub} />;
    if (view === 'flow') return <DailyFlowView hub={hub} />;
    return (
      <HomeDashboard
        hub={hub}
        displayName={profile.displayName}
        onGo={(tool) => openView(tool)}
        onOpenDump={() => setDumpOpen(true)}
        onSelectSubject={(id) => setSubjectId(id)}
      />
    );
  }, [bilingual, dnaSubtitle, examNameLine, hub, hubSlot, languageMode, meta.name, openSubject, openView, profile.displayName, subjectCode, view]);

  const navButton = (id: ShellView, label: string, icon?: typeof Home, active = view === id) => {
    const Icon = icon;
    return (
      <button
        key={id}
        type="button"
        className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left text-sm"
        style={{
          background: active ? 'var(--ink)' : 'transparent',
          color: active ? 'var(--bg)' : 'var(--ink)',
          fontWeight: active ? 700 : 500,
        }}
        onClick={() => openView(id)}
      >
        {Icon && <Icon size={16} />}
        {label}
      </button>
    );
  };

  const sidebar = (
    <div className="flex h-full flex-col gap-1 p-3">
      <button
        type="button"
        className="mb-2 flex min-h-11 w-full items-center justify-between rounded-md border px-3 text-left text-sm"
        style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
        onClick={() => {
          setDumpOpen(true);
          setMenuOpen(false);
        }}
      >
        <span className="flex items-center gap-2">
          <Inbox size={16} />
          School Dump Inbox
        </span>
        <span className="rounded px-1.5 py-0.5 font-mono text-[11px]" style={{ background: 'color-mix(in srgb, var(--red-pen) 10%, transparent)', color: 'var(--red-pen-text)' }}>
          2
        </span>
      </button>
      <p className="px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
        Study flow
      </p>
      {STUDY_FLOW.map((item) => navButton(item.id, item.label, item.icon))}
      {navButton('tutor', 'Tutor', MessageCircle)}
      {navButton('timetable', 'Timetable', CalendarDays)}
      <button
        type="button"
        className="mt-2 flex min-h-11 w-full items-center justify-between px-3 text-left text-xs font-semibold uppercase tracking-wide"
        style={{ color: 'var(--secondary)' }}
        onClick={() => setPowerOpen((value) => !value)}
      >
        Power tools
        <span>{powerOpen ? '–' : '+'}</span>
      </button>
      {powerOpen && POWER_TOOLS.map((item) => navButton(item.id, item.label))}
      <p className="px-3 pt-3 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
        Subject hubs
      </p>
      {SUBJECTS.map((subject) => {
        const active = subject.id === subjectId;
        const days = subject.id === hub?.id ? lekDays : null;
        return (
          <button
            key={subject.id}
            type="button"
            className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left text-sm"
            style={{ background: active ? 'color-mix(in srgb, var(--ink) 8%, transparent)' : 'transparent' }}
            onClick={() => {
              setSubjectId(subject.id);
              setMenuOpen(false);
            }}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: subject.accent }} />
            <span className="flex-1">{bilingual ? subject.name : subject.nameDe}</span>
            {days !== null && days >= 0 && days <= 3 && (
              <span className="font-mono text-[11px]" style={{ color: 'var(--red-pen-text)' }}>
                {days}d
              </span>
            )}
          </button>
        );
      })}
      <div className="mt-auto flex items-center justify-between rounded-md border px-3 py-2 text-xs" style={{ borderColor: 'var(--hairline)' }}>
        <span style={{ color: 'var(--secondary)' }}>Current Plan</span>
        <span className="font-mono font-semibold uppercase">FREE</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)', color: 'var(--ink)' }}>
      <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-3" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
        <button type="button" className="min-h-11 min-w-11 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Menu">
          <Menu size={20} />
        </button>
        <button type="button" className="font-brand shrink-0 text-base sm:text-lg" onClick={() => openView('home')}>
          Lernheft
        </button>
        <span className="hidden truncate text-xs md:inline" style={{ color: 'var(--secondary)' }}>
          Any School · Gymnasium · Grade 8
        </span>
        <div className="ml-auto flex items-center gap-1">
          <span className="hidden rounded-md border px-2 py-1 text-xs lg:inline" style={{ borderColor: 'var(--hairline)' }}>
            Focus · 24:10
          </span>
          <span className="hidden rounded-md border px-2 py-1 text-xs xl:inline" style={{ borderColor: 'var(--hairline)' }}>
            Builder
          </span>
          <button
            type="button"
            className="min-h-11 rounded px-2 text-xs font-semibold"
            style={{
              background: languageMode !== 'DE' ? 'var(--ink)' : 'transparent',
              color: languageMode !== 'DE' ? 'var(--bg)' : 'var(--ink)',
            }}
            onClick={() => setLanguageMode('BILINGUAL')}
          >
            EN+DE
          </button>
          <button
            type="button"
            className="min-h-11 rounded px-2 text-xs"
            style={{
              background: languageMode === 'DE' ? 'var(--ink)' : 'transparent',
              color: languageMode === 'DE' ? 'var(--bg)' : 'var(--ink)',
            }}
            onClick={() => setLanguageMode('DE')}
          >
            DE
          </button>
          <button type="button" className="inline-flex min-h-11 items-center gap-1 px-2 text-sm" onClick={() => openView('tutor')}>
            <MessageCircle size={16} />
            Tutor
          </button>
          <button type="button" className="hidden min-h-11 px-2 text-sm sm:inline" onClick={() => openView('timetable')}>
            Timetable
          </button>
          <button
            type="button"
            className="min-h-11 min-w-11"
            aria-label={theme === 'dark' ? 'Light Paper' : 'Warm Dark'}
            onClick={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <label className="sr-only" htmlFor="theme-switch">
            Theme
          </label>
          <select
            id="theme-switch"
            className="sr-only"
            value={theme}
            onChange={(event) => setTheme(event.target.value as ThemeMode)}
          >
            <option value="light">Light Paper</option>
            <option value="dark">Warm Dark</option>
            <option value="print">Print-Light</option>
          </select>
          <button type="button" className="hidden min-h-11 px-2 text-xs md:inline" onClick={() => setDyslexia((value) => !value)}>
            {dyslexia ? 'Aa' : 'Aa'}
          </button>
          <button
            type="button"
            className="hidden min-h-11 rounded px-3 text-sm text-white sm:inline"
            style={{ background: view === 'probe' ? 'var(--ink)' : 'var(--red-pen)' }}
            onClick={() => openView(view === 'probe' ? 'workspace' : 'probe')}
          >
            {view === 'probe' ? 'Study Desk' : 'Probe-LEK'}
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="hidden w-[240px] shrink-0 border-r lg:block" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}>
          {sidebar}
        </aside>
        <main className="min-w-0 flex-1 overflow-x-hidden p-3 pb-8">
          <ToolErrorBoundary resetKey={`${view}:${subjectId}`} onResetToSafe={resetToSafe}>
            <Suspense fallback={<PaperSkeleton />}>{toolOutlet}</Suspense>
          </ToolErrorBoundary>
          {hub && (view === 'workspace' || view === 'probe') && (
            <div className="mt-4 xl:hidden">
              <GroundedSourcesRail hub={hub} compact />
            </div>
          )}
        </main>
        {hub && (view === 'workspace' || view === 'probe') && (
          <div className="hidden w-[280px] shrink-0 xl:block">
            <GroundedSourcesRail hub={hub} />
          </div>
        )}
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 overflow-auto" style={{ background: 'var(--bg)' }}>
            {sidebar}
          </div>
        </div>
      )}

      <DumpInboxModal open={dumpOpen} onClose={() => setDumpOpen(false)} />

      <QuickJumpModal
        open={jumpOpen}
        onClose={() => setJumpOpen(false)}
        subjects={SUBJECTS}
        onJump={(id, nextTool) => {
          if (id) setSubjectId(id as SubjectId);
          openView(nextTool);
          setJumpOpen(false);
        }}
      />
    </div>
  );
}
