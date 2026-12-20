import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { localSearch } from '../lib/search';
import type { Source } from '../types/sources';
import type { SubjectMeta, ToolId } from '../types';
import type { SubjectId } from '../types/subjects';

const TOOLS: { id: ToolId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'workspace', label: 'Study Workspace' },
  { id: 'tutor', label: 'Tutor Chat' },
  { id: 'probe', label: 'Probe-LEK & Grader' },
  { id: 'dna', label: 'Teacher DNA' },
  { id: 'predictor', label: 'LEK Predictor' },
  { id: 'active', label: 'Active Learning' },
  { id: 'flow', label: 'Daily Flow & A4' },
  { id: 'plan', label: 'Week Timetable' },
];

export function QuickJumpModal({
  open,
  onClose,
  subjects,
  sources,
  terms,
  tests,
  gaps,
  onJump,
}: {
  open: boolean;
  onClose: () => void;
  subjects: SubjectMeta[];
  sources: Source[];
  terms: Array<{ term: string; subject: SubjectId }>;
  tests: Array<{ id: string; title: string; subject: SubjectId }>;
  gaps: Array<{ id: string; title: string; subject: SubjectId }>;
  onJump: (subjectId: string, tool: ToolId) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const items = useMemo(() => {
    const q = query.trim();
    if (q) {
      const hits = localSearch(q, sources, terms, tests, gaps);
      if (hits.length > 0) {
        return hits.map((hit) => ({
          key: `${hit.kind}-${hit.id}`,
          label: `${hit.title} · ${hit.detail}`,
          run: () => onJump(hit.subject, hit.kind === 'test' ? 'probe' : 'workspace'),
        }));
      }
    }
    const rows = [
      ...subjects.map((subject) => ({
        key: `s-${subject.id}`,
        label: `${subject.name} · Study Workspace`,
        run: () => onJump(subject.id, 'workspace'),
      })),
      ...TOOLS.map((tool) => ({
        key: `t-${tool.id}`,
        label: tool.label,
        run: () => onJump('', tool.id),
      })),
    ];
    const lower = q.toLowerCase();
    return lower ? rows.filter((row) => row.label.toLowerCase().includes(lower)) : rows;
  }, [gaps, onJump, query, sources, subjects, terms, tests]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 0);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Jump"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg rounded-md border border-[#E6E3DC] bg-white p-4 shadow-xl dark:border-[#33302A] dark:bg-[#1F1E1B]"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C] dark:text-[#A39E93]">Local search</p>
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActive((index) => Math.min(items.length - 1, index + 1));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive((index) => Math.max(0, index - 1));
            } else if (event.key === 'Enter') {
              event.preventDefault();
              items[active]?.run();
              onClose();
            }
          }}
          placeholder="Search notes, subjects, tools…"
          className="mt-2 w-full rounded border border-[#E6E3DC] bg-[#F7F6F2] px-3 py-2 text-sm outline-none focus:border-[#1C1B19] dark:border-[#33302A] dark:bg-[#161513] dark:text-[#F0EDE6]"
        />
        <ul className="mt-3 max-h-64 overflow-auto text-sm">
          {items.map((item, index) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => {
                  item.run();
                  onClose();
                }}
                className={`flex min-h-11 w-full items-center px-3 text-left ${
                  index === active ? 'bg-[#F7F6F2] dark:bg-[#161513]' : ''
                }`}
              >
                {item.label}
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="px-3 py-2 text-[#57534C]">Nothing in your notes yet.</li>}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
