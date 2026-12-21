import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Home,
  BookOpen,
  FileCheck2,
  UserCheck,
  TrendingUp,
  Layers,
  CalendarClock,
  FileText,
  CornerDownLeft,
  X,
} from 'lucide-react';
import type { GroundedSource, MainView, SubjectHub } from '../types/study';
import type { ActiveModeId } from './ActiveLearningView';
import { safeArray } from '../lib/safeArray';

interface QuickJumpModalProps {
  subjects: SubjectHub[];
  activeSubject: SubjectHub;
  onClose: () => void;
  onSelectSubject: (id: string) => void;
  onSelectView: (view: MainView) => void;
  onJumpToActiveMode: (modeId: ActiveModeId) => void;
  onInspectSource: (source: GroundedSource, pageNumber?: number) => void;
}

interface JumpEntry {
  id: string;
  group: string;
  label: string;
  meta: string;
  icon: React.ReactNode;
  run: () => void;
}

export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({
  subjects,
  activeSubject,
  onClose,
  onSelectSubject,
  onSelectView,
  onJumpToActiveMode,
  onInspectSource,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => {
      window.removeEventListener('keydown', onGlobalKey);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const entries = useMemo<JumpEntry[]>(() => {
    const list: JumpEntry[] = [
      {
        id: 'view-home',
        group: 'Core',
        label: 'Home (Chatbot)',
        meta: 'Chat-first study landing',
        icon: <Home className="w-3.5 h-3.5" />,
        run: () => onSelectView('home'),
      },
      {
        id: 'view-overview',
        group: 'Core',
        label: 'Overview Dashboard',
        meta: 'Status, quick doors & Quick Note Drop',
        icon: <BookOpen className="w-3.5 h-3.5" />,
        run: () => onSelectView('overview'),
      },
      {
        id: 'view-inbox',
        group: 'Core',
        label: 'School Dump Inbox',
        meta: 'Upload photos/PDFs, rotate & merge scans',
        icon: <FileText className="w-3.5 h-3.5" />,
        run: () => onSelectView('inbox'),
      },
      {
        id: 'view-subjects',
        group: 'Core',
        label: '8 Subjects Hub',
        meta: 'Isolated notes, study cards & sources',
        icon: <BookOpen className="w-3.5 h-3.5" />,
        run: () => onSelectView('subjects'),
      },
      {
        id: 'view-whiteboard',
        group: 'Core',
        label: 'Animated Whiteboard',
        meta: 'Stroke-by-stroke SVG with voice narration',
        icon: <Layers className="w-3.5 h-3.5" />,
        run: () => onSelectView('whiteboard'),
      },
      {
        id: 'view-probe-lek',
        group: 'Exam Tools',
        label: 'Probe-LEK & Red-Pen Grader',
        meta: 'A4 exam sheet, blank guard & scratch pad',
        icon: <FileCheck2 className="w-3.5 h-3.5 text-[#C62828] dark:text-[#E05252]" />,
        run: () => onSelectView('probe_lek'),
      },
      {
        id: 'view-quiz',
        group: 'Exam Tools',
        label: 'Practice Quiz',
        meta: 'Multiple-choice with Mistake Replay Queue',
        icon: <Layers className="w-3.5 h-3.5" />,
        run: () => onSelectView('quiz'),
      },
      {
        id: 'view-teacher-dna',
        group: 'Exam Tools',
        label: 'Teacher DNA Profiles',
        meta: activeSubject.teacherDna.teacherName,
        icon: <UserCheck className="w-3.5 h-3.5" />,
        run: () => onSelectView('teacher_dna'),
      },
      {
        id: 'view-predictor',
        group: 'Exam Tools',
        label: 'LEK Predictor',
        meta: 'Topic probability bars & traps',
        icon: <TrendingUp className="w-3.5 h-3.5" />,
        run: () => onSelectView('lek_predictor'),
      },
      {
        id: 'view-timetable',
        group: 'Exam Tools',
        label: 'Week Timetable',
        meta: 'Mon–Fri schedule & pinned tasks',
        icon: <CalendarClock className="w-3.5 h-3.5" />,
        run: () => onSelectView('timetable'),
      },
      {
        id: 'view-settings',
        group: 'System',
        label: 'Account, Scales & Pricing',
        meta: 'DE/US/UK/FR/CH/IN scales, safety & reset',
        icon: <FileText className="w-3.5 h-3.5" />,
        run: () => onSelectView('settings'),
      },
      {
        id: 'view-workspace',
        group: 'Views',
        label: 'Study Workspace (Cards)',
        meta: 'Mastery rings, flashcards & coach',
        icon: <BookOpen className="w-3.5 h-3.5" />,
        run: () => onSelectView('workspace'),
      },
      {
        id: 'view-daily',
        group: 'Views',
        label: 'Daily Flow & Full Spickzettel A4',
        meta: '15/30/15 timer, map, grade climb & archive',
        icon: <CalendarClock className="w-3.5 h-3.5" />,
        run: () => onSelectView('daily_flow'),
      },
      {
        id: 'mode-play',
        group: 'Active Learning',
        label: 'Play the Teacher (Spot Hidden Errors)',
        meta: 'Red-pen drill',
        icon: <Layers className="w-3.5 h-3.5" />,
        run: () => onJumpToActiveMode('play_teacher'),
      },
      {
        id: 'mode-podcast',
        group: 'Active Learning',
        label: 'Mistake-to-Podcast Studio Audio',
        meta: 'Two-host audio recap',
        icon: <Layers className="w-3.5 h-3.5" />,
        run: () => onJumpToActiveMode('podcast'),
      },
      {
        id: 'mode-feynman',
        group: 'Active Learning',
        label: 'Feynman Explain-It-Back Box',
        meta: 'Keyword verification',
        icon: <Layers className="w-3.5 h-3.5" />,
        run: () => onJumpToActiveMode('feynman'),
      },
      {
        id: 'mode-boss',
        group: 'Active Learning',
        label: 'Mistake Boss Loop (Weak Spots)',
        meta: `${safeArray(activeSubject?.weakSpots).filter((w) => !w.cleared).length} open`,
        icon: <Layers className="w-3.5 h-3.5 text-[#C62828] dark:text-[#E05252]" />,
        run: () => onJumpToActiveMode('weak_spots'),
      },
      {
        id: 'mode-lab',
        group: 'Active Learning',
        label: 'Interactive Formula Playground',
        meta: 'Live Hooke, Lever & Pulley SVG sliders',
        icon: <Layers className="w-3.5 h-3.5" />,
        run: () => onJumpToActiveMode('formula_playground'),
      },
      {
        id: 'mode-oral',
        group: 'Active Learning',
        label: 'Oral Exam / Mitarbeit Simulator',
        meta: '3-min cold-call trainer',
        icon: <Layers className="w-3.5 h-3.5" />,
        run: () => onJumpToActiveMode('oral_exam'),
      },
    ];

    for (const s of safeArray(subjects)) {
      list.push({
        id: `sub-${s.id}`,
        group: 'Subject Hubs',
        label: `${s.name} (${s.germanName})`,
        meta: s.unitName,
        icon: (
          <span
            className="w-2.5 h-2.5 rounded-full inline-block"
            style={{ backgroundColor: s.accentColor }}
          />
        ),
        run: () => onSelectSubject(s.id),
      });
    }

    for (const src of safeArray(activeSubject?.sources)) {
      list.push({
        id: `src-${src.id}`,
        group: 'Grounded Sources',
        label: src.fileName,
        meta: src.shortCitation,
        icon: <FileText className="w-3.5 h-3.5" />,
        run: () => onInspectSource(src, 1),
      });
    }

    for (const card of safeArray(activeSubject?.flashcards)) {
      for (const term of safeArray(card.fachbegriffe)) {
        list.push({
          id: `term-${card.id}-${term}`,
          group: 'Terms',
          label: term,
          meta: card.topicLabel,
          icon: <BookOpen className="w-3.5 h-3.5" />,
          run: () => onSelectView('workspace'),
        });
      }
    }

    for (const task of safeArray(activeSubject?.activeExam?.tasks)) {
      list.push({
        id: `test-${task.aufgabeId}`,
        group: 'Tests',
        label: task.promptDe || task.promptEn || task.aufgabeId,
        meta: activeSubject.activeExam.title,
        icon: <FileCheck2 className="w-3.5 h-3.5" />,
        run: () => onSelectView('probe_lek'),
      });
    }

    return list;
  }, [subjects, activeSubject, onSelectSubject, onSelectView, onJumpToActiveMode, onInspectSource]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 10);
    return entries
      .filter((e) => `${e.label} ${e.meta} ${e.group}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [entries, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].run();
      onClose();
    }
  };

  const modalContent = (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/70 p-4 animate-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump Palette"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-lg rounded-[8px] border border-[#1C1B19]/25 dark:border-[#F0EDE6]/25 bg-[#FFFFFF] dark:bg-[#1F1E1B] overflow-hidden shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420]">
          <Search className="w-4 h-4 text-[#57534C] dark:text-[#A39E93] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to subject, Probe-LEK, active drill, or source..."
            aria-label="Quick jump search"
            className="flex-1 bg-transparent text-sm text-[#1C1B19] dark:text-[#F0EDE6] placeholder:text-[#57534C] dark:placeholder:text-[#A39E93] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Jump"
            className="text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          role="listbox"
          aria-label="Quick jump results"
          className="max-h-[340px] overflow-y-auto divide-y divide-[#E6E3DC]/60 dark:divide-[#33302A]"
        >
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#57534C] dark:text-[#A39E93]">
              No matching subjects, tools, or uploaded sources.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    active
                      ? 'bg-[#F7F6F2] dark:bg-[#262420]'
                      : 'bg-white dark:bg-[#1F1E1B]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-[#57534C] dark:text-[#A39E93] shrink-0">{item.icon}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6] truncate">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[#57534C] dark:text-[#A39E93] truncate">{item.meta}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[10px] text-[#57534C] dark:text-[#A39E93] uppercase">
                      {item.group}
                    </span>
                    {active && <CornerDownLeft className="w-3 h-3 text-[#1C1B19] dark:text-[#F0EDE6]" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] flex items-center justify-between text-[10px] font-mono text-[#57534C] dark:text-[#A39E93]">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span>⌘K Quick Jump</span>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
};
