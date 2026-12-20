import { useEffect, useMemo, useState } from 'react';
import type { SubjectHub } from '../types';
import { formatPoints } from '../lib/formatters';
import { germanNoteFromPoints, noteLabel, percentOf } from '../lib/grades';
import { gradeTaskDeterministic, getExamBanner, mayShowNoteOneBanner } from '../lib/gradingGuard';
import { safeArray } from '../lib/safeArray';

type Tab = 'review' | 'exam' | 'stitch';

export function ProbeLekView({
  hub,
  examNameLine,
  onExamLock,
}: {
  hub: SubjectHub;
  examNameLine: string;
  onExamLock?: (locked: boolean) => void;
}) {
  const [tab, setTab] = useState<Tab>('review');
  const [fixed, setFixed] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const start: Record<string, string> = {};
    for (const task of safeArray(hub.probeTasks)) start[task.id] = task.studentAnswer;
    return start;
  });
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    onExamLock?.(tab === 'exam');
    return () => onExamLock?.(false);
  }, [onExamLock, tab]);

  const graded = useMemo(() => {
    return safeArray(hub.probeTasks).map((task) => {
      const proposed = fixed[task.id] && task.whatIf ? task.whatIf.pointsIfFixed : task.proposedPoints;
      return {
        task,
        result: gradeTaskDeterministic({
          studentAnswer: answers[task.id] ?? task.studentAnswer,
          proposedPoints: proposed,
          maxPoints: task.maxPoints,
        }),
      };
    });
  }, [answers, fixed, hub.probeTasks]);

  const awarded = graded.reduce((sum, row) => sum + row.result.awardedPoints, 0);
  const max = graded.reduce((sum, row) => sum + row.result.maxPoints, 0);
  const note = hub.hasNumericGrade ? germanNoteFromPoints(awarded, safeArray(hub.strictnessTable)) : null;
  const banner = getExamBanner(graded.map((row) => row.result));
  const allUnanswered = graded.length === 0 || graded.every((row) => row.result.isUnanswered);
  const showTopNote = !allUnanswered && hub.hasNumericGrade && mayShowNoteOneBanner(graded.map((row) => row.result)) && note === 1;
  const nextBand = safeArray(hub.strictnessTable).find((band) => band.note === 1);
  const gapToOne = nextBand ? Math.max(0, nextBand.minPoints - awarded) : 0;

  return (
    <div className="exam-sheet space-y-4 text-[#1C1B19]">
      <div className="no-print flex flex-wrap gap-2">
        {(
          [
            ['review', 'Red-Pen Review'],
            ['exam', 'Strict Exam Mode'],
            ['stitch', 'Auto-Stitcher'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-11 rounded px-3 text-sm ${tab === id ? 'bg-[#1C1B19] text-white' : 'border border-[#E6E3DC] bg-white'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <header className="rounded border border-[#1C1B19] bg-[#F7F6F2] p-4">
        <p className="text-xs uppercase tracking-[0.2em]">Probe-LEK · {hub.nameDe}</p>
        <h2 className="mt-1 text-2xl font-semibold">{hub.unitTitle}</h2>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
          <p>Name: {examNameLine}</p>
          <p>Klasse: ____________</p>
          <p>Datum: ____________</p>
          <p>
            Punkte:{' '}
            {hub.hasNumericGrade ? `${formatPoints(awarded)} / ${formatPoints(max)}` : 'qualitative sheet'}
          </p>
        </div>
        {!hub.hasNumericGrade && (
          <p className="mt-3 text-sm text-[#57534C]">{hub.qualitativeNote}</p>
        )}
      </header>

      {tab === 'review' && (
        <>
          <div className="rounded border border-[#E6E3DC] bg-white p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">{banner.label}</p>
            {hub.hasNumericGrade && !allUnanswered && (
              <p className="mt-2 text-lg">
                {formatPoints(awarded)} / {formatPoints(max)} P. · {noteLabel(note ?? 6)} ({percentOf(awarded, max)}%)
              </p>
            )}
            {showTopNote && <p className="mt-2 font-semibold text-[#3A5F4C]">Full marks on this printed table.</p>}
            {!showTopNote && hub.hasNumericGrade && gapToOne > 0 && awarded > 0 && (
              <p className="mt-2 text-sm text-[#C62828]">
                {formatPoints(gapToOne)} P. away from Note 1 (table starts at {formatPoints(nextBand?.minPoints ?? 0)}).
              </p>
            )}
            {graded.every((row) => row.result.isUnanswered) && (
              <p className="mt-2 text-sm">Keine Antwort · 0 P. No Note 1 banner on an unanswered paper.</p>
            )}
          </div>

          {hub.hasNumericGrade && (
            <section className="rounded border border-[#E6E3DC] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide">What If I Fix This?</p>
              <div className="mt-3 space-y-2">
                {graded.map(({ task, result }) =>
                  task.whatIf ? (
                    <label key={task.id} className="flex min-h-11 items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={Boolean(fixed[task.id])}
                        onChange={(event) => setFixed((current) => ({ ...current, [task.id]: event.target.checked }))}
                      />
                      <span>
                        <span className="font-medium">{task.whatIf.label}</span> — {task.whatIf.description}. Now{' '}
                        {formatPoints(result.awardedPoints)} / {formatPoints(task.maxPoints)} P.
                      </span>
                    </label>
                  ) : null,
                )}
              </div>
            </section>
          )}

          <div className="space-y-3">
            {graded.map(({ task, result }) => (
              <article key={task.id} className="rounded border border-[#E6E3DC] bg-white p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs uppercase tracking-wide text-[#57534C]">
                    Aufgabe {task.number} · {task.operator}
                  </p>
                  <p className="font-serif text-[#C62828]">
                    {result.isUnanswered ? '0,0' : formatPoints(result.awardedPoints)} / {formatPoints(task.maxPoints)} P.
                    {task.marginMark ? ` · ${task.marginMark}` : ''}
                  </p>
                </div>
                <p className="mt-2">{task.prompt}</p>
                <div className="mt-3 min-h-16 border border-dashed border-[#C62828]/40 p-2 text-sm">
                  {result.isUnanswered ? (
                    <span className="italic text-[#C62828]">(keine Antwort eingetragen) · Unanswered · 0 P.</span>
                  ) : (
                    answers[task.id]
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {tab === 'exam' && (
        <div className="space-y-3">
          <p className="text-sm text-[#57534C]">Hints and new sources stay closed until the paper is handed in.</p>
          {safeArray(hub.probeTasks).map((task) => (
            <label key={task.id} className="block rounded border border-[#E6E3DC] bg-white p-4">
              <span className="text-xs uppercase tracking-wide text-[#57534C]">Aufgabe {task.number}</span>
              <span className="mt-1 block">{task.prompt}</span>
              <textarea
                className="mt-3 min-h-24 w-full border border-[#E6E3DC] p-2 font-serif text-sm"
                value={answers[task.id] ?? ''}
                onChange={(event) => setAnswers((current) => ({ ...current, [task.id]: event.target.value }))}
              />
              <div className="mt-3 h-32 border border-[#E6E3DC] bg-[linear-gradient(#e6e3dc_1px,transparent_1px)] bg-[length:100%_24px] text-xs text-[#57534C]">
                Drawing pad
              </div>
            </label>
          ))}
        </div>
      )}

      {tab === 'stitch' && (
        <div className="rounded border border-[#E6E3DC] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide">Sample pages</p>
          <p className="mt-1 text-sm text-[#57534C]">Rotate the sample scan. Live camera is not opened here.</p>
          <div
            className="mt-4 h-48 border border-[#E6E3DC] bg-[#F7F6F2]"
            style={{ transform: `rotate(${rotation}deg)` }}
          />
          <button type="button" className="mt-4 min-h-11 rounded border border-[#E6E3DC] px-3 text-sm" onClick={() => setRotation((value) => value + 90)}>
            Rotate
          </button>
        </div>
      )}
    </div>
  );
}
