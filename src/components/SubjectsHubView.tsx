import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type { LanguageMode, MainView, SubjectHub } from '../types/study';

interface SubjectsHubViewProps {
  subjects: SubjectHub[];
  activeSubjectId: string;
  languageMode: LanguageMode;
  onSelectSubject: (subjectId: string) => void;
  onSelectView: (view: MainView) => void;
  onAddSubject: (name: string, unitName: string, accentColor: string) => void;
  onOpenSources: () => void;
  onToast: (message: string) => void;
}

const ACCENT_CYCLE = ['#3B5B7A', '#2E6F4E', '#A15A07', '#C62828'];

export const SubjectsHubView: React.FC<SubjectsHubViewProps> = ({
  subjects,
  activeSubjectId,
  languageMode,
  onSelectSubject,
  onSelectView,
  onAddSubject,
  onOpenSources,
  onToast,
}) => {
  const isDe = languageMode === 'de_only';
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('');

  const doorTone = (id: string): string => {
    if (id === 'biology' || id === 'english') return 'sage';
    if (id === 'physics' || id === 'math') return 'slate';
    if (id === 'german' || id === 'politische_bildung') return 'amber';
    return '';
  };

  const computeCoverage = (s: SubjectHub) => {
    if (!s.flashcards.length) return 60;
    const score = s.flashcards.reduce((acc, c) => {
      if (c.mastery === 'exam_ready') return acc + 100;
      if (c.mastery === 'solid') return acc + 82;
      if (c.mastery === 'shaky') return acc + 60;
      return acc + 42;
    }, 0);
    return Math.round(score / s.flashcards.length);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const accent = ACCENT_CYCLE[subjects.length % ACCENT_CYCLE.length];
    onAddSubject(newName.trim(), newUnit.trim() || 'Core Unit', accent);
    setNewName('');
    setNewUnit('');
    setAdding(false);
    onToast(`Added ${newName.trim()}`);
  };

  return (
    <section aria-label="All Subjects" className="animate-page-enter">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h2 className="page-h" style={{ margin: '0 0 6px' }}>
            {isDe ? `Alle ${subjects.length} Fächer` : `All ${subjects.length} Subjects`}
          </h2>
          <p className="sub-lead" style={{ margin: 0 }}>
            {isDe
              ? 'Jedes Fach hat isolierte Notizen, Tutor-Speicher, Lehrer-DNA und LEK-Vorhersage.'
              : 'Each subject keeps its own isolated notes, Tutor memory, Teacher DNA profile, and LEK forecast.'}
          </p>
        </div>

        <button type="button" onClick={() => setAdding((v) => !v)} className="lh-btn sm">
          <Plus className="w-4 h-4" />
          <span>{isDe ? 'Fach hinzufügen' : 'Add Subject'}</span>
        </button>
      </div>

      {adding && (
        <form onSubmit={handleCreate} className="lh-card mb-4 flex flex-wrap gap-2.5 items-end">
          <label className="flex-1 min-w-[160px] flex flex-col gap-1 text-xs font-semibold">
            <span style={{ color: 'var(--muted)' }}>Subject Name</span>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Chemistry"
              className="subj-select"
              style={{ minHeight: '38px' }}
            />
          </label>
          <label className="flex-1 min-w-[180px] flex flex-col gap-1 text-xs font-semibold">
            <span style={{ color: 'var(--muted)' }}>Current Unit</span>
            <input
              type="text"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="e.g. Acids & Bases"
              className="subj-select"
              style={{ minHeight: '38px' }}
            />
          </label>
          <button type="submit" className="lh-btn red sm" style={{ minHeight: '38px' }}>
            Save Subject
          </button>
        </form>
      )}

      <div className="g4">
        {subjects.map((subj) => {
          const isCurrent = subj.id === activeSubjectId;
          const cov = computeCoverage(subj);
          const noteCount = subj.sources.length + subj.flashcards.length;
          return (
            <div
              key={subj.id}
              className={`door ${doorTone(subj.id)}`}
              style={isCurrent ? { borderColor: 'var(--red)' } : undefined}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectSubject(subj.id);
                  onSelectView('home');
                  onToast(`Locked chat to ${subj.name}`);
                }}
                className="text-left bg-transparent border-0 p-0 flex flex-col gap-1.5 flex-1"
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <strong className="font-serif text-[17px]" style={{ color: 'var(--ink)' }}>
                    {isDe ? subj.germanName : subj.name}
                  </strong>
                  {isCurrent && <span className="lh-badge red">Active</span>}
                </div>
                <span className="text-[12.5px] font-mono tabular-nums" style={{ color: 'var(--muted)' }}>
                  {noteCount} notes · {cov}% coverage
                </span>
                <span className="text-[12px] line-clamp-1" style={{ color: 'var(--subtle)' }}>
                  {subj.unitName}
                </span>
              </button>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                <button
                  type="button"
                  data-compact-target="true"
                  onClick={() => {
                    onSelectSubject(subj.id);
                    onSelectView('workspace');
                  }}
                  className="mini-act"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Study Cards
                </button>
                <button
                  type="button"
                  data-compact-target="true"
                  onClick={() => {
                    onSelectSubject(subj.id);
                    onSelectView('active_learning');
                  }}
                  className="mini-act"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Practice
                </button>
                <button
                  type="button"
                  data-compact-target="true"
                  onClick={() => {
                    onSelectSubject(subj.id);
                    onSelectView('probe_lek');
                  }}
                  className="mini-act"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Probe-LEK
                </button>
                <button
                  type="button"
                  data-compact-target="true"
                  onClick={() => {
                    onSelectSubject(subj.id);
                    onOpenSources();
                  }}
                  className="mini-act"
                  style={{ borderColor: 'var(--border)' }}
                >
                  Sources
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
