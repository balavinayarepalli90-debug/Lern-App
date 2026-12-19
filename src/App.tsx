import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { ToolErrorBoundary } from './components/ToolErrorBoundary';
import { PaperSkeleton } from './components/PaperSkeleton';
import { QuickJumpModal } from './components/QuickJumpModal';
import { BottomNav, type ShellNavId } from './components/layout/BottomNav';
import { ChatWindow } from './components/chat/ChatWindow';
import { TimetableView } from './components/timetable/TimetableView';
import { SUBJECTS, loadHub, subjectMeta } from './data/catalog';
import { subjectByCode } from './data/subjects';
import { useLocalProfile } from './hooks/useLocalProfile';
import { LH_KEYS, readVersioned, writeVersioned } from './lib/lhStorage';
import type { SubjectCode, ThemeMode } from './types/chat';
import type { SubjectHub, SubjectId, ToolId } from './types';
import type { TimetableSlot } from './types/timetable';
import { HomeView } from './views/HomeView';
import { LibraryView } from './views/LibraryView';
import { PracticeHubView } from './views/PracticeHubView';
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

export default function App() {
  const [subjectId, setSubjectId] = useState<SubjectId>('biology');
  const [subjectCode, setSubjectCode] = useState<SubjectCode>('Bio');
  const [nav, setNav] = useState<ShellNavId>('tutor');
  const [tool, setTool] = useState<ToolId | null>(null);
  const [hub, setHub] = useState<SubjectHub | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => readVersioned(LH_KEYS.theme, 'light'));
  const [dyslexia, setDyslexia] = useState(() => readVersioned(LH_KEYS.dyslexia, false));
  const [languageMode, setLanguageMode] = useState<'DE' | 'EN' | 'BILINGUAL'>(() => readVersioned(LH_KEYS.language, 'BILINGUAL'));
  const [jumpOpen, setJumpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hubSlot, setHubSlot] = useState<TimetableSlot | null>(null);
  const { examNameLine, dnaSubtitle } = useLocalProfile();
  const bilingual = languageMode !== 'DE';
  const meta = subjectMeta(subjectId);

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
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setNav('tutor');
        setTool(null);
        setHubSlot(null);
        window.setTimeout(() => document.querySelector('textarea')?.focus(), 0);
      }
      if (event.key === 'Escape') setJumpOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openSubject = useCallback((code: SubjectCode, slot?: TimetableSlot) => {
    setSubjectCode(code);
    const mapped = subjectByCode(code).hubId;
    if (mapped) setSubjectId(mapped);
    setHubSlot(slot ?? null);
    setNav('timetable');
    setTool(null);
  }, []);

  const resetToSafe = useCallback(() => {
    setNav('tutor');
    setTool(null);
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
            setNav('tutor');
          }}
          onBack={() => setHubSlot(null)}
        />
      );
    }
    if (tool === 'home') return <HomeView onGo={(next) => { setTool(next); }} />;
    if (tool && !hub) return <PaperSkeleton />;
    if (tool === 'workspace' && hub) return <StudyWorkspaceView hub={hub} bilingual={bilingual} />;
    if (tool === 'probe' && hub) return <ProbeLekView hub={hub} examNameLine={examNameLine} />;
    if (tool === 'dna' && hub) return <TeacherDnaView hub={hub} dnaSubtitle={dnaSubtitle} />;
    if (tool === 'predictor' && hub) return <LekPredictorView hub={hub} />;
    if (tool === 'active' && hub) return <ActiveLearningView hub={hub} />;
    if (tool === 'flow' && hub) return <DailyFlowView hub={hub} />;
    if (nav === 'tutor') {
      return <ChatWindow subject={subjectCode} languageMode={languageMode} onOpenSubject={(code) => openSubject(code)} />;
    }
    if (nav === 'timetable') return <TimetableView onOpenSubject={openSubject} />;
    if (nav === 'practice') return <PracticeHubView onGo={(next) => setTool(next)} />;
    if (nav === 'library') return <LibraryView onGo={(next) => setTool(next)} />;
    return (
      <div className="mx-auto max-w-xl py-6">
        <h1 className="font-brand text-2xl">Search</h1>
        <button type="button" className="mt-3 min-h-11 rounded border px-3 text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => setJumpOpen(true)}>
          Open search
        </button>
      </div>
    );
  }, [bilingual, dnaSubtitle, examNameLine, hub, hubSlot, languageMode, nav, openSubject, subjectCode, tool]);

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)', color: 'var(--ink)' }}>
      <header className="no-print sticky top-0 z-30 flex h-[52px] items-center gap-2 border-b px-3" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
        <button type="button" className="min-h-11 min-w-11 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Menu">
          <Menu size={20} />
        </button>
        <p className="font-brand min-w-0 flex-1 truncate text-base sm:text-lg">Lernheft Tutor</p>
        <button
          type="button"
          className="min-h-11 px-2 text-sm"
          onClick={() => setLanguageMode((value) => (value === 'DE' ? 'BILINGUAL' : 'DE'))}
        >
          {languageMode === 'DE' ? 'DE' : 'EN/DE'}
        </button>
        <label className="sr-only" htmlFor="theme-switch">
          Theme
        </label>
        <select
          id="theme-switch"
          className="min-h-11 rounded border px-2 text-sm"
          style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}
          value={theme}
          onChange={(event) => setTheme(event.target.value as ThemeMode)}
        >
          <option value="light">Light Paper</option>
          <option value="dark">Warm Dark</option>
          <option value="print">Print-Light</option>
        </select>
        <button type="button" className="hidden min-h-11 px-2 text-xs sm:inline" onClick={() => setDyslexia((value) => !value)}>
          {dyslexia ? 'Standard type' : 'Dyslexia spacing'}
        </button>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        <div className="hidden lg:block">
          <BottomNav
            rail
            active={nav}
            onChange={(id) => {
              setNav(id);
              setTool(null);
              setHubSlot(null);
            }}
          />
        </div>
        <main className="min-w-0 flex-1 overflow-x-hidden p-3 pb-28 lg:pb-4">
          {tool && (
            <button type="button" className="mb-2 min-h-11 text-sm underline" onClick={() => setTool(null)}>
              Back
            </button>
          )}
          <ToolErrorBoundary resetKey={`${nav}:${tool}:${subjectId}`} onResetToSafe={resetToSafe}>
            <Suspense fallback={<PaperSkeleton />}>{toolOutlet}</Suspense>
          </ToolErrorBoundary>
        </main>
      </div>

      <div className="lg:hidden">
        <BottomNav
          active={nav}
          onChange={(id) => {
            setNav(id);
            setTool(null);
            setHubSlot(null);
          }}
        />
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 overflow-auto p-4" style={{ background: 'var(--bg)' }}>
            <p className="font-semibold">Subjects</p>
            {SUBJECTS.map((subject) => (
              <button
                key={subject.id}
                type="button"
                className="mt-1 flex min-h-11 w-full items-center gap-2 text-left text-sm"
                onClick={() => {
                  setSubjectId(subject.id);
                  const code = (['physics', 'math', 'german', 'english', 'history', 'biology', 'politics'] as SubjectId[]).includes(subject.id)
                    ? ({ physics: 'Ph', math: 'Ma', german: 'Deu', english: 'Eng', history: 'Ges', biology: 'Bio', politics: 'PB' } as Record<string, SubjectCode>)[subject.id]
                    : 'Bio';
                  if (code) setSubjectCode(code);
                  setMenuOpen(false);
                }}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: subject.accent }} />
                {bilingual ? subject.name : subject.nameDe}
              </button>
            ))}
            <p className="mt-3 text-xs" style={{ color: 'var(--secondary)' }}>
              Active hub: {meta.name}
            </p>
          </div>
        </div>
      )}

      <QuickJumpModal
        open={jumpOpen}
        onClose={() => setJumpOpen(false)}
        subjects={SUBJECTS}
        onJump={(id, nextTool) => {
          if (id) setSubjectId(id as SubjectId);
          setTool(nextTool);
          setJumpOpen(false);
        }}
      />
    </div>
  );
}
