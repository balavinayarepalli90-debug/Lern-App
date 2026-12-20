import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, HelpCircle, Menu, Moon, Sun, X } from 'lucide-react';
import { ToolErrorBoundary } from './components/ToolErrorBoundary';
import { PaperSkeleton } from './components/PaperSkeleton';
import { QuickJumpModal } from './components/QuickJumpModal';
import { RevealLabel } from './components/RevealLabel';
import { SUBJECTS, loadHub, subjectMeta } from './data/catalog';
import { useLocalProfile } from './hooks/useLocalProfile';
import { safeArray } from './lib/safeArray';
import type { SubjectHub, SubjectId, ToolId } from './types';
import { HomeView } from './views/HomeView';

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

const TOOLS: { id: ToolId; label: string; labelDe: string }[] = [
  { id: 'home', label: 'Home', labelDe: 'Start' },
  { id: 'workspace', label: 'Study Workspace', labelDe: 'Lernraum' },
  { id: 'probe', label: 'Probe-LEK & Grader', labelDe: 'Probe-LEK' },
  { id: 'dna', label: 'Teacher DNA', labelDe: 'Lehrer-DNA' },
  { id: 'predictor', label: 'LEK Predictor', labelDe: 'LEK-Predictor' },
  { id: 'active', label: 'Active Learning', labelDe: 'Aktives Lernen' },
  { id: 'flow', label: 'Daily Flow & A4', labelDe: 'Tagesfluss & A4' },
];

function formatFocus(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function App() {
  const [subjectId, setSubjectId] = useState<SubjectId>('physics');
  const [tool, setTool] = useState<ToolId>('workspace');
  const [hub, setHub] = useState<SubjectHub | null>(null);
  const [bilingual, setBilingual] = useState(true);
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [seconds, setSeconds] = useState(24 * 60 + 10);
  const [timerOn, setTimerOn] = useState(false);
  const [gapApproved, setGapApproved] = useState(false);
  const [examMode, setExamMode] = useState(false);
  const { examNameLine, dnaSubtitle } = useLocalProfile();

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
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    if (!timerOn) return;
    const id = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [timerOn]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setJumpOpen(true);
        return;
      }
      if (typing) return;
      if (event.key.toLowerCase() === 'g') setBilingual((value) => !value);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const resetToPhysics = useCallback(() => {
    setSubjectId('physics');
    setTool('workspace');
  }, []);

  const copyPrompt = async () => {
    if (!hub) return;
    await navigator.clipboard.writeText(hub.notebooklmPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const sources = safeArray(hub?.sources);
  const showBioGap = hub?.id === 'biology' && !gapApproved && !examMode;

  const toolOutlet = useMemo(() => {
    if (!hub && tool !== 'home') return <PaperSkeleton />;
    if (tool === 'home') return <HomeView onGo={setTool} />;
    if (!hub) return <PaperSkeleton />;
    switch (tool) {
      case 'workspace':
        return <StudyWorkspaceView hub={hub} bilingual={bilingual} examMode={examMode} />;
      case 'probe':
        return <ProbeLekView hub={hub} examNameLine={examNameLine} onExamMode={setExamMode} />;
      case 'dna':
        return <TeacherDnaView hub={hub} dnaSubtitle={dnaSubtitle} />;
      case 'predictor':
        return <LekPredictorView hub={hub} />;
      case 'active':
        return <ActiveLearningView hub={hub} />;
      case 'flow':
        return <DailyFlowView hub={hub} />;
      default:
        return <StudyWorkspaceView hub={hub} bilingual={bilingual} examMode={examMode} />;
    }
  }, [bilingual, dnaSubtitle, examMode, examNameLine, hub, tool]);

  const nav = (
    <>
      <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-[#57534C] dark:text-[#A39E93]">
        Subject Hubs
      </p>
      {SUBJECTS.map((subject) => (
        <button
          key={subject.id}
          type="button"
          onClick={() => {
            setSubjectId(subject.id);
            setMenuOpen(false);
          }}
          className={`flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm ${
            subject.id === subjectId ? 'bg-[#F7F6F2] font-semibold dark:bg-[#161513]' : ''
          }`}
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: subject.accent }} />
          {bilingual ? subject.name : subject.nameDe}
        </button>
      ))}
      <p className="mt-4 px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-[#57534C] dark:text-[#A39E93]">
        Tools
      </p>
      {TOOLS.map((item) => (
        <button
          key={item.id}
          type="button"
          onMouseEnter={() => {
            if (item.id === 'probe') void import('./views/ProbeLekView');
            if (item.id === 'active') void import('./views/ActiveLearningView');
            if (item.id === 'predictor') void import('./views/LekPredictorView');
            if (item.id === 'flow') void import('./views/DailyFlowView');
          }}
          onClick={() => {
            setTool(item.id);
            setMenuOpen(false);
          }}
          className={`flex min-h-11 w-full items-center px-3 text-left text-sm ${
            tool === item.id ? 'bg-[#F7F6F2] font-semibold dark:bg-[#161513]' : ''
          }`}
        >
          {bilingual ? item.label : item.labelDe}
        </button>
      ))}
      <div className="mt-4 px-3 lg:hidden">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#57534C]">Focus timer</p>
        <button type="button" className="mt-1 min-h-11 rounded border border-[#E6E3DC] px-3 text-sm dark:border-[#33302A]" onClick={() => setTimerOn((value) => !value)}>
          Focus · {formatFocus(seconds)}
        </button>
      </div>
    </>
  );

  const sourcesPanel = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#E6E3DC] px-4 py-3 dark:border-[#33302A]">
        <p className="text-sm font-semibold">Grounded Sources</p>
        <button type="button" className="min-h-11 px-2 lg:hidden" onClick={() => setSourcesOpen(false)} aria-label="Close sources">
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 space-y-3 overflow-auto p-4">
        {showBioGap && (
          <div className="rounded border border-[#E6E3DC] p-3 text-sm dark:border-[#33302A]" data-testid="f101-gap-card">
            <p className="text-xs font-semibold uppercase tracking-wide">Source gap · Zellatmung</p>
            <p className="mt-1">Why it helps: tests often ask you to compare this with Photosynthese.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="min-h-11 rounded border border-[#E6E3DC] px-3 dark:border-[#33302A]">
                Preview
              </button>
              <button type="button" className="min-h-11 rounded bg-[#1C1B19] px-3 text-white" onClick={() => setGapApproved(true)}>
                Add
              </button>
              <button type="button" className="min-h-11 px-3 underline" onClick={() => setGapApproved(true)}>
                Skip
              </button>
            </div>
          </div>
        )}
        {sources.map((source) => (
          <article key={source.id} className="border-b border-[#E6E3DC] pb-3 dark:border-[#33302A]">
            <p className="text-[10px] uppercase tracking-wide text-[#57534C]">
              {source.origin === 'teacher' ? 'Teacher Source' : source.origin === 'ai_added' ? 'AI-Added Source' : 'Student note'}
            </p>
            <RevealLabel text={source.filename} lines={2} className="mt-1 w-full text-sm font-medium" />
            <p className="mt-1 text-xs text-[#57534C] dark:text-[#A39E93]">{source.excerpt}</p>
            <p className="mt-1 text-xs">{source.citation}</p>
          </article>
        ))}
        {sources.length === 0 && (
          <p className="text-sm text-[#57534C]">Add the worksheet or board photo. The tutor stays more accurate with your class notes.</p>
        )}
      </div>
      <div className="border-t border-[#E6E3DC] p-4 dark:border-[#33302A]">
        <button type="button" className="min-h-11 w-full rounded border border-[#E6E3DC] text-sm dark:border-[#33302A]" onClick={() => void copyPrompt()}>
          {copied ? 'Copied' : 'Copy NotebookLM Prompt'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#1C1B19] dark:bg-[#161513] dark:text-[#F0EDE6]">
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-[#E6E3DC] bg-[#F7F6F2]/95 px-3 py-2 dark:border-[#33302A] dark:bg-[#161513]/95">
        <button type="button" className="min-h-11 min-w-11 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Menu">
          <Menu size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Lernheft — Study & Probe-LEK</p>
          <RevealLabel
            text={`${meta.name} · ${hub?.unitSubtitle ?? meta.nameDe}`}
            className="block w-full text-xs text-[#57534C] dark:text-[#A39E93]"
          />
        </div>
        <button
          type="button"
          className="hidden min-h-11 rounded border border-[#E6E3DC] px-3 text-sm dark:border-[#33302A] sm:inline-flex"
          onClick={() => setTimerOn((value) => !value)}
        >
          Focus · {formatFocus(seconds)}
        </button>
        <button type="button" className="min-h-11 px-2 text-sm" onClick={() => setBilingual((value) => !value)}>
          {bilingual ? 'EN+DE' : 'DE'}
        </button>
        <button type="button" className="min-h-11 px-2" onClick={() => setDark((value) => !value)} aria-label="Theme">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="relative hidden lg:block">
          <button type="button" className="min-h-11 px-2" onClick={() => setHelpOpen((value) => !value)} aria-label="Shortcuts">
            <HelpCircle size={18} />
          </button>
          {helpOpen && (
            <div className="absolute right-0 top-full mt-1 w-56 rounded border border-[#E6E3DC] bg-white p-3 text-xs shadow-paper dark:border-[#33302A] dark:bg-[#1F1E1B]">
              <p className="font-semibold">Desktop shortcuts</p>
              <p className="mt-2">⌘K / Ctrl+K Quick Jump</p>
              <p>N next card · H hint · G EN+DE/DE</p>
              <p>Space flip · P print A4</p>
            </div>
          )}
        </div>
        <button type="button" className="min-h-11 px-2 lg:hidden" onClick={() => setSourcesOpen(true)} aria-label="Sources">
          <BookOpen size={18} />
        </button>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        <aside className="no-print hidden w-56 shrink-0 border-r border-[#E6E3DC] py-4 dark:border-[#33302A] lg:block">
          {nav}
        </aside>

        <main className="min-w-0 flex-1 p-4">
          <ToolErrorBoundary resetKey={`${subjectId}:${tool}`} onResetToSafe={resetToPhysics}>
            <Suspense fallback={<PaperSkeleton />}>{toolOutlet}</Suspense>
          </ToolErrorBoundary>
        </main>

        <aside className="no-print hidden w-72 shrink-0 border-l border-[#E6E3DC] dark:border-[#33302A] xl:block">
          {sourcesPanel}
        </aside>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 overflow-auto bg-[#F7F6F2] py-4 dark:bg-[#161513]">
            <div className="flex items-center justify-between px-3 pb-3">
              <p className="font-semibold">Menu</p>
              <button type="button" className="min-h-11 px-2" onClick={() => setMenuOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            {nav}
          </div>
        </div>
      )}

      {sourcesOpen && (
        <div className="fixed inset-0 z-40 xl:hidden">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close sources" onClick={() => setSourcesOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-[min(100%,20rem)] bg-[#F7F6F2] dark:bg-[#161513]">{sourcesPanel}</div>
        </div>
      )}

      <QuickJumpModal
        open={jumpOpen}
        onClose={() => setJumpOpen(false)}
        subjects={SUBJECTS}
        onJump={(id, nextTool) => {
          if (id) setSubjectId(id as SubjectId);
          setTool(nextTool);
        }}
      />
    </div>
  );
}
