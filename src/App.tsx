import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { ToolErrorBoundary } from '@/components/ToolErrorBoundary';
import { SUBJECTS, TOOLS, getSubject, type ToolId } from '@/data/subjects';
import type { SubjectId } from '@/lib/gradingEngine';
import type { MasteryLevel } from '@/lib/mastery';
import { loadState, saveState } from '@/lib/storage';

const StudyWorkspace = lazy(() => import('@/tools/StudyWorkspace'));
const ProbeLek = lazy(() => import('@/tools/ProbeLek'));
const TeacherDna = lazy(() => import('@/tools/TeacherDna'));
const LekPredictor = lazy(() => import('@/tools/LekPredictor'));
const ActiveLearning = lazy(() => import('@/tools/ActiveLearning'));
const DailyFlow = lazy(() => import('@/tools/DailyFlow'));

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export default function App() {
  const seed = loadState();
  const [home, setHome] = useState(true);
  const [subjectId, setSubjectId] = useState<SubjectId>((seed.subjectId as SubjectId) || 'physics');
  const [toolId, setToolId] = useState<ToolId>((seed.toolId as ToolId) || 'workspace');
  const [language, setLanguage] = useState<'bilingual' | 'de'>(seed.language);
  const [theme, setTheme] = useState<'light' | 'dark'>(seed.theme);
  const [cardIndex, setCardIndex] = useState(seed.cardIndex);
  const [hintCount, setHintCount] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [mastery, setMastery] = useState<MasteryLevel[]>(
    (seed.mastery as MasteryLevel[]) ?? ['new', 'new', 'shaky', 'shaky', 'solid', 'solid', 'examReady'],
  );
  const [strictness, setStrictness] = useState(seed.strictness);
  const [examMode, setExamMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpQuery, setJumpQuery] = useState('');
  const jumpInput = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const subject = getSubject(subjectId);
  const masteryForSubject = subjectId === 'physics' ? mastery : subject.cards.map((card) => card.mastery);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    saveState({
      version: 2,
      subjectId,
      toolId,
      language,
      theme,
      cardIndex,
      mastery,
      strictness,
      sources: subject.sources.map((source) => ({ id: source.id, origin: source.origin, spans: [] })),
    });
  }, [subjectId, toolId, language, theme, cardIndex, mastery, strictness, subject.sources]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        lastFocus.current = document.activeElement as HTMLElement;
        setJumpOpen(true);
        return;
      }
      if (event.key === 'Escape') {
        setJumpOpen(false);
        setMenuOpen(false);
        setSourcesOpen(false);
        lastFocus.current?.focus();
        return;
      }
      if (isTypingTarget(event.target)) return;
      if (examMode && (event.key.toLowerCase() === 'h' || event.key === ' ')) {
        event.preventDefault();
        return;
      }
      if (event.key.toLowerCase() === 'n') {
        setCardIndex((index) => (index + 1) % Math.max(subject.cards.length, 1));
        setHintCount(0);
        setShowSolution(false);
      }
      if (event.key.toLowerCase() === 'h' && !examMode) {
        setHintCount((count) => count + 1);
      }
      if (event.key.toLowerCase() === 'g') {
        setLanguage((value) => (value === 'bilingual' ? 'de' : 'bilingual'));
      }
      if (event.key === ' ' && toolId === 'workspace' && !examMode) {
        event.preventDefault();
        setShowSolution(true);
      }
      if (event.key.toLowerCase() === 'p') {
        document.documentElement.classList.add('print-force');
        window.print();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [examMode, subject.cards.length, toolId]);

  useEffect(() => {
    if (jumpOpen) jumpInput.current?.focus();
  }, [jumpOpen]);

  const jumpItems = useMemo(() => {
    const q = jumpQuery.trim().toLowerCase();
    const subjects = SUBJECTS.filter((item) => item.name.toLowerCase().includes(q)).map((item) => ({
      id: item.id,
      label: item.name,
      kind: 'subject' as const,
    }));
    const tools = TOOLS.filter((item) => item.name.toLowerCase().includes(q)).map((item) => ({
      id: item.id,
      label: item.name,
      kind: 'tool' as const,
    }));
    return [...subjects, ...tools];
  }, [jumpQuery]);

  function openSubject(id: SubjectId) {
    setHome(false);
    setSubjectId(id);
    setCardIndex(0);
    setHintCount(0);
    setShowSolution(false);
    setMenuOpen(false);
    if (id !== 'physics') {
      setMastery(getSubject(id).cards.map((card) => card.mastery));
    } else {
      setMastery(['new', 'new', 'shaky', 'shaky', 'solid', 'solid', 'examReady']);
    }
  }

  const nav = (
    <nav className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Subjects</p>
        <div className="mt-2 flex flex-col gap-1">
          {SUBJECTS.map((item) => (
            <button
              key={item.id}
              className={`btn text-left ${item.id === subjectId && !home ? 'btn-primary' : ''}`}
              onClick={() => openSubject(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Tools</p>
        <div className="mt-2 flex flex-col gap-1">
          {TOOLS.map((item) => (
            <button
              key={item.id}
              className={`btn text-left ${item.id === toolId && !home ? 'btn-primary' : ''}`}
              onClick={() => {
                setHome(false);
                setToolId(item.id);
                setMenuOpen(false);
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <header className="no-print flex items-center justify-between gap-3 border-b border-[var(--hairline)] px-4 py-3">
        <div className="flex items-center gap-2">
          <button className="btn lg:hidden" onClick={() => setMenuOpen(true)}>Menu</button>
          <button className="text-lg font-bold" onClick={() => setHome(true)}>Lernheft</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn" onClick={() => setLanguage((value) => (value === 'bilingual' ? 'de' : 'bilingual'))}>
            {language === 'bilingual' ? 'EN+DE' : 'DE'}
          </button>
          <button className="btn" data-testid="theme-toggle" onClick={() => setTheme((value) => (value === 'light' ? 'dark' : 'light'))}>
            {theme === 'light' ? 'Warm dark' : 'Light paper'}
          </button>
          <button className="btn lg:hidden" onClick={() => setSourcesOpen(true)}>Sources</button>
        </div>
      </header>

      {home ? (
        <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center gap-4 px-4">
          <h1 className="text-3xl font-bold">Lernheft — Study & Probe-LEK</h1>
          <button className="btn paper-card p-5 text-left text-lg" onClick={() => { setHome(false); setToolId('workspace'); }}>Drop school notes</button>
          <button className="btn paper-card p-5 text-left text-lg" onClick={() => { setHome(false); setToolId('workspace'); setSubjectId('physics'); }}>Practice today</button>
          <button className="btn paper-card p-5 text-left text-lg" onClick={() => { setHome(false); setToolId('probe'); }}>Check my test</button>
        </main>
      ) : (
        <div className="grid gap-4 p-4 lg:grid-cols-[220px_minmax(0,1fr)_260px]">
          <aside className="no-print hidden lg:block">{nav}</aside>
          <main className="min-w-0">
            <ToolErrorBoundary resetKey={`${subjectId}:${toolId}`}>
              <Suspense fallback={<div className="paper-card p-6">Loading…</div>}>
                {toolId === 'workspace' && (
                  <StudyWorkspace
                    subject={subject}
                    language={language}
                    examMode={examMode}
                    cardIndex={cardIndex}
                    hintCount={hintCount}
                    showSolution={showSolution}
                    mastery={masteryForSubject}
                    onCardIndex={setCardIndex}
                    onHintCount={setHintCount}
                    onShowSolution={setShowSolution}
                    onMastery={setMastery}
                  />
                )}
                {toolId === 'probe' && (
                  <ProbeLek
                    subject={subject}
                  onExamMode={setExamMode}
                    strictness={strictness}
                    onStrictness={setStrictness}
                  />
                )}
                {toolId === 'dna' && <TeacherDna subject={subject} />}
                {toolId === 'predictor' && <LekPredictor subject={subject} />}
                {toolId === 'active' && <ActiveLearning />}
                {toolId === 'flow' && <DailyFlow />}
              </Suspense>
            </ToolErrorBoundary>
          </main>
          <aside className="no-print hidden lg:block">
            <div className="paper-card p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Grounded Sources</p>
              {subject.sources.map((source) => (
                <p key={source.id} className="mt-2 truncate text-sm" title={source.title}>
                  {source.title} · Teacher source
                </p>
              ))}
            </div>
          </aside>
        </div>
      )}

      {menuOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMenuOpen(false)}>
          <div className="h-full w-72 bg-[var(--card)] p-4" onClick={(event) => event.stopPropagation()}>
            <button className="btn mb-3" onClick={() => setMenuOpen(false)}>Close</button>
            {nav}
          </div>
        </div>
      )}

      {sourcesOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSourcesOpen(false)}>
          <div className="ml-auto h-full w-72 bg-[var(--card)] p-4" onClick={(event) => event.stopPropagation()}>
            <button className="btn mb-3" onClick={() => setSourcesOpen(false)}>Close</button>
            <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Grounded Sources</p>
            {subject.sources.map((source) => (
              <p key={source.id} className="mt-2 text-sm">{source.title}</p>
            ))}
          </div>
        </div>
      )}

      {jumpOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40"
          onClick={() => setJumpOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick Jump"
            className="paper-card w-[min(92vw,420px)] p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <input
              ref={jumpInput}
              className="w-full border border-[var(--hairline)] bg-[var(--card)] p-2"
              value={jumpQuery}
              onChange={(event) => setJumpQuery(event.target.value)}
              placeholder="Jump to subject or tool"
            />
            <div className="mt-3 max-h-64 overflow-auto">
              {jumpItems.map((item) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  className="btn mt-1 w-full text-left"
                  onClick={() => {
                    setHome(false);
                    if (item.kind === 'subject') openSubject(item.id as SubjectId);
                    else setToolId(item.id as ToolId);
                    setJumpOpen(false);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
