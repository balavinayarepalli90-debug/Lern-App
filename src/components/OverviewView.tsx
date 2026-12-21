import React, { useMemo, useState } from 'react';
import type { InboxItem, LanguageMode, MainView, SubjectHub } from '../types/study';
import { getDaysUntilDate } from '../utils/gradingEngine';

interface OverviewViewProps {
  subjects: SubjectHub[];
  inboxItems: InboxItem[];
  languageMode: LanguageMode;
  onSelectView: (view: MainView) => void;
  onQuickSaveNote: (noteText: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  subjects,
  languageMode,
  onSelectView,
  onQuickSaveNote,
}) => {
  const isDe = languageMode === 'de_only';
  const [noteText, setNoteText] = useState('');

  const statusInfo = useMemo(() => {
    const upcoming = [...subjects]
      .map((s) => ({ subject: s, days: getDaysUntilDate(s.upcomingLekDate) }))
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days);
    const next = upcoming[0] ?? { subject: subjects[0], days: 3 };

    let dayLabel = 'Thu';
    if (next.subject?.upcomingLekDate) {
      const d = new Date(next.subject.upcomingLekDate);
      if (!Number.isNaN(d.getTime())) {
        dayLabel = d.toLocaleDateString(isDe ? 'de-DE' : 'en-US', { weekday: 'short' });
      }
    }

    const totalCards = subjects.reduce((sum, s) => sum + s.flashcards.length, 0);
    const weighted = subjects.reduce(
      (sum, s) =>
        sum +
        s.flashcards.reduce((cs, c) => {
          if (c.mastery === 'exam_ready') return cs + 1;
          if (c.mastery === 'solid') return cs + 0.85;
          if (c.mastery === 'shaky') return cs + 0.55;
          return cs + 0.35;
        }, 0),
      0
    );
    const matchedPct = totalCards > 0 ? Math.min(99, Math.max(60, Math.round((weighted / totalCards) * 100))) : 82;

    return {
      nextName: next.subject ? (isDe ? next.subject.germanName : next.subject.name) : 'Biology',
      dayLabel,
      matchedPct,
      subjectCount: subjects.length,
    };
  }, [subjects, isDe]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = noteText.trim();
    if (!cleaned) return;
    onQuickSaveNote(cleaned);
    setNoteText('');
  };

  return (
    <section aria-label="Overview dashboard" className="animate-page-enter">
      <div className="mb-5">
        <h2 className="page-h" style={{ margin: '0 0 4px' }}>
          {isDe ? 'Übersicht' : 'Overview'}
        </h2>
        <p className="m-0 text-[14.5px]" style={{ color: 'var(--muted)' }}>
          {isDe ? 'Nächster Test: ' : 'Next test: '}
          <strong style={{ color: 'var(--red)' }}>
            {statusInfo.nextName} ({statusInfo.dayLabel})
          </strong>{' '}
          · <strong>{statusInfo.matchedPct}%</strong>{' '}
          {isDe ? 'Notizen zugeordnet' : 'notes matched'} · <strong>{statusInfo.subjectCount}</strong>{' '}
          {isDe ? 'Fächer bereit' : 'subjects ready'}
        </p>
      </div>

      <div className="g3 mb-[18px]">
        <button type="button" onClick={() => onSelectView('inbox')} className="door slate">
          <h3>{isDe ? 'Schul-Posteingang' : 'School Dump Inbox'}</h3>
          <p>
            {isDe
              ? 'Fotos oder PDFs hochladen, gedrehte Scans drehen und Duplikate zusammenführen.'
              : 'Upload photos or PDFs, rotate sideways scans, and merge duplicates.'}
          </p>
          <span className="door-meta">Open Inbox &rarr;</span>
        </button>

        <button type="button" onClick={() => onSelectView('probe_lek')} className="door red">
          <h3>Probe-LEK &amp; Grader</h3>
          <p>
            {isDe
              ? 'A4-Übungstest mit Folgefehler-Punkten und Rotstift-Korrektur.'
              : 'Multi-task A4 practice test with Folgefehler credit and red-pen grading.'}
          </p>
          <span className="door-meta">Start Test &rarr;</span>
        </button>

        <button type="button" onClick={() => onSelectView('whiteboard')} className="door sage">
          <h3>Whiteboard</h3>
          <p>
            {isDe
              ? 'Sieh zu, wie Skizzen Schritt für Schritt gezeichnet und vorgelesen werden.'
              : 'Watch drawings sketch step by step with labels and voice narration.'}
          </p>
          <span className="door-meta">Open Board &rarr;</span>
        </button>
      </div>

      <div className="lh-card mb-3.5">
        <div className="flex justify-between items-center flex-wrap gap-2.5">
          <strong className="font-serif text-[16.5px]" style={{ color: 'var(--ink)' }}>
            {isDe ? 'Weitere Werkzeuge' : 'More Tools'}
          </strong>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onSelectView('subjects')} className="lh-btn sm">
              {subjects.length} Subjects
            </button>
            <button type="button" onClick={() => onSelectView('quiz')} className="lh-btn sm">
              Practice Quiz
            </button>
            <button type="button" onClick={() => onSelectView('teacher_dna')} className="lh-btn sm">
              Teacher DNA
            </button>
            <button type="button" onClick={() => onSelectView('lek_predictor')} className="lh-btn sm">
              LEK Predictor
            </button>
            <button type="button" onClick={() => onSelectView('timetable')} className="lh-btn sm">
              Timetable
            </button>
          </div>
        </div>
      </div>

      <div className="lh-card">
        <strong className="font-serif text-[16.5px]" style={{ color: 'var(--ink)' }}>
          {isDe ? 'Schnelle Notiz ablegen' : 'Quick Note Drop'}
        </strong>
        <form className="quick-cap" onSubmit={handleSubmit}>
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder={
              isDe
                ? 'Kurze Erinnerung oder Stundenthema direkt in den Posteingang speichern...'
                : 'Save a quick reminder or class topic straight to your Inbox...'
            }
            aria-label="Quick note to save to Inbox"
          />
          <button type="submit" className="lh-btn red sm" style={{ minHeight: '40px' }}>
            Save
          </button>
        </form>
      </div>
    </section>
  );
};
