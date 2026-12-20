import { useMemo, useState } from 'react';
import type { SubjectHub } from '../types';
import { formatPoints } from '../lib/formatters';
import { germanNoteFromPoints, noteLabel, percentOf } from '../lib/grades';
import { gradeTaskDeterministic, getExamBanner, mayShowNoteOneBanner } from '../lib/gradingGuard';
import { safeArray } from '../lib/safeArray';

type Tab = 'review' | 'exam' | 'stitch';
type GradeMode = 'my_teacher' | 'standard';
type ReviewTab = 'whiteboard' | 'mindmap' | 'check';

export function ProbeLekView({
  hub,
  examNameLine,
}: {
  hub: SubjectHub;
  examNameLine: string;
}) {
  const [tab, setTab] = useState<Tab>('review');
  const [gradeMode, setGradeMode] = useState<GradeMode>('my_teacher');
  const [cleanShare, setCleanShare] = useState(false);
  const [fixed, setFixed] = useState<Record<string, boolean>>({});
  const [curve, setCurve] = useState(90);
  const [reviewTab, setReviewTab] = useState<ReviewTab>('mindmap');
  const [rebuilt, setRebuilt] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const start: Record<string, string> = {};
    for (const task of safeArray(hub.probeTasks)) start[task.id] = task.studentAnswer;
    return start;
  });
  const [rotation, setRotation] = useState(0);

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
  const paperTitle =
    hub.id === 'physics' ? `Test Kräfte & Mechanik · ${hub.nameDe} Grade 8` : `Probe-LEK · ${hub.nameDe} · ${hub.unitTitle}`;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        {(
          [
            ['review', 'Red-Pen Graded Paper'],
            ['exam', 'Strict Exam Mode'],
            ['stitch', 'Photo Auto-Stitcher'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className="min-h-11 rounded-md px-3 text-xs font-medium"
            style={{
              background: tab === id ? (id === 'exam' ? 'var(--red-pen)' : 'var(--ink)') : 'transparent',
              color: tab === id ? '#fff' : 'var(--secondary)',
            }}
          >
            {label}
          </button>
        ))}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border p-0.5 text-[11px]" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}>
            <button
              type="button"
              className="rounded px-2 py-1"
              style={{ background: gradeMode === 'my_teacher' ? 'var(--card)' : 'transparent' }}
              onClick={() => setGradeMode('my_teacher')}
            >
              My Teacher
            </button>
            <button
              type="button"
              className="rounded px-2 py-1"
              style={{ background: gradeMode === 'standard' ? 'var(--card)' : 'transparent' }}
              onClick={() => setGradeMode('standard')}
            >
              Standard
            </button>
          </div>
          <button type="button" className="min-h-11 rounded-md border px-2.5 text-xs" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
            New Probe-LEK
          </button>
          <button
            type="button"
            className="min-h-11 rounded-md border px-2.5 text-xs"
            style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
            onClick={() => window.print()}
          >
            Print A4
          </button>
          <button
            type="button"
            className="min-h-11 rounded-md border px-2.5 text-xs"
            style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}
            onClick={() => setCleanShare((value) => !value)}
          >
            {cleanShare ? 'Show Marks' : 'Clean Share'}
          </button>
          <button
            type="button"
            className="min-h-11 rounded-md px-2.5 text-xs font-semibold"
            style={{ background: 'var(--ink)', color: 'var(--bg)' }}
            onClick={() => window.print()}
          >
            Print Pack
          </button>
        </div>
      </div>

      {tab === 'review' && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="exam-sheet space-y-3">
            <div className="no-print flex flex-wrap gap-2 text-xs">
              <span className="rounded-md px-3 py-1.5 font-medium" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
                Clean Marked Sheet
              </span>
              <span className="rounded-md border px-3 py-1.5" style={{ borderColor: 'var(--hairline)', color: 'var(--secondary)' }}>
                Raw Photo + Red Margin Pins
              </span>
            </div>

            <header className="rounded border p-4" style={{ borderColor: 'var(--ink)', background: '#F7F6F2', color: '#1C1B19' }}>
              <p className="text-[11px] uppercase tracking-[0.16em]">
                {hub.nameDe} · {hub.unitTitle} · Grade 8 · Operatoren-Coach
              </p>
              <h2 className="mt-1 text-2xl font-semibold">{paperTitle}</h2>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
                <p>Name: {cleanShare ? '____________' : examNameLine}</p>
                <p>Datum: {hub.lekDate}</p>
                <p>Klasse: Grade 8</p>
                <p>Punkte: {hub.hasNumericGrade && !cleanShare ? `${formatPoints(awarded)} / ${formatPoints(max)}` : '____________'}</p>
              </div>
              {!hub.hasNumericGrade && <p className="mt-3 text-sm text-[#57534C]">{hub.qualitativeNote}</p>}
            </header>

            <div className="space-y-3">
              {graded.map(({ task, result }) => (
                <article key={task.id} className="rounded border bg-white p-4 text-[#1C1B19]" style={{ borderColor: '#E6E3DC' }}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs uppercase tracking-wide text-[#57534C]">
                      Aufgabe {task.number} · {task.operator}
                    </p>
                    {!cleanShare && (
                      <p className="font-serif text-[#C62828]">
                        {result.isUnanswered ? '0,0' : formatPoints(result.awardedPoints)} / {formatPoints(task.maxPoints)} P.
                        {task.marginMark ? ` · ${task.marginMark}` : ''}
                      </p>
                    )}
                  </div>
                  <p className="mt-2">{task.prompt}</p>
                  <div className="mt-3 min-h-16 border border-dashed border-[#C62828]/40 p-2 text-sm">
                    {result.isUnanswered ? (
                      <span className="italic text-[#C62828]">(keine Antwort eingetragen) · Unanswered · 0 P.</span>
                    ) : (
                      answers[task.id]
                    )}
                  </div>
                  <p className="mt-2 text-[11px] text-[#57534C]">Practice Correction on Apple Pencil</p>
                </article>
              ))}
            </div>

            {safeArray(hub.weakSpots)
              .filter((spot) => spot.open)
              .map((spot) => (
                <article key={spot.id} className="rounded border bg-white p-4 text-[#1C1B19]" style={{ borderColor: '#E6E3DC' }}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#C62828]">Aufgabe · Red-Pen Note</p>
                  <p className="mt-2 text-sm">{spot.title}</p>
                  <p className="mt-1 text-sm text-[#57534C]">{spot.reason}</p>
                </article>
              ))}
          </div>

          <aside className="space-y-3">
            <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
                Country Grade Card
              </p>
              {hub.hasNumericGrade && !allUnanswered && !cleanShare ? (
                <>
                  <p className="mt-2 text-2xl font-semibold">
                    {formatPoints(awarded)} / {formatPoints(max)} P.
                  </p>
                  <p className="text-xl font-semibold" style={{ color: 'var(--red-pen-text)' }}>
                    {noteLabel(note ?? 6)}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
                    {percentOf(awarded, max)}% · {banner.label}
                  </p>
                  {showTopNote && <p className="mt-2 text-sm" style={{ color: 'var(--green-ok)' }}>Full marks on this printed table.</p>}
                  {!showTopNote && gapToOne > 0 && awarded > 0 && (
                    <p className="mt-2 text-xs" style={{ color: 'var(--red-pen-text)' }}>
                      One to next better grade: {formatPoints(gapToOne)} P.
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-sm">Keine Antwort · 0 P. No Note 1 banner on an unanswered paper.</p>
              )}
              <label className="mt-4 block text-xs" htmlFor="curve-slider">
                Grade Curve Strictness
                <span className="ml-2 font-mono" style={{ color: 'var(--secondary)' }}>
                  Top grade ≥ {curve}%
                </span>
              </label>
              <input
                id="curve-slider"
                type="range"
                min={80}
                max={98}
                step={1}
                value={curve}
                onChange={(event) => setCurve(Number(event.target.value))}
                className="mt-2 w-full"
              />
            </section>

            {hub.hasNumericGrade && (
              <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
                <h3 className="text-sm font-semibold">“What If I Fix This?” Simulator</h3>
                <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
                  Tick any red deduction to recalculate points and grade live.
                </p>
                <div className="mt-3 space-y-2">
                  {graded.map(({ task, result }) =>
                    task.whatIf ? (
                      <label key={task.id} className="flex min-h-11 items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="mt-1"
                          aria-label={task.whatIf.label}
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
                  {graded.every(({ task }) => !task.whatIf) && (
                    <p className="text-xs" style={{ color: 'var(--green-ok)' }}>
                      Zero deductions on this paper.
                    </p>
                  )}
                </div>
                <p className="mt-3 text-xs" style={{ color: 'var(--secondary)' }}>
                  Simulated result: {noteLabel(note ?? 6)} · {formatPoints(awarded)} / {formatPoints(max)} P.
                </p>
              </section>
            )}
          </aside>
        </div>
      )}

      {tab === 'review' && (
        <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
                Upgraded Mistake Review · Whiteboard & Mind Map
              </p>
              <p className="text-sm">2 red-pen deductions broken down visually</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="min-h-11 rounded border px-3 text-xs" style={{ borderColor: 'var(--hairline)' }}>
                Mistake Podcast
              </button>
              <button
                type="button"
                className="min-h-11 rounded px-3 text-xs"
                style={{ background: 'var(--ink)', color: 'var(--bg)' }}
                onClick={() => setRebuilt(true)}
              >
                {rebuilt ? 'Study Plan Rebuilt ✓' : 'Auto-Rebuild Study Plan'}
              </button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 border-b pb-3" style={{ borderColor: 'var(--hairline)' }}>
            {(
              [
                ['whiteboard', 'AI Whiteboard'],
                ['mindmap', 'Mistake Mind Map'],
                ['check', 'Inline Check Quiz'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="rounded-md px-2.5 py-1 text-xs"
                style={{
                  background: reviewTab === id ? 'var(--ink)' : 'transparent',
                  color: reviewTab === id ? 'var(--bg)' : 'var(--secondary)',
                }}
                onClick={() => setReviewTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
          {reviewTab === 'mindmap' && (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {graded
                .filter(({ result, task }) => result.awardedPoints < task.maxPoints)
                .slice(0, 2)
                .map(({ task, result }) => (
                  <div key={task.id} className="rounded border p-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
                    <p className="text-xs" style={{ color: 'var(--red-pen-text)' }}>
                      Aufgabe {task.number} · {formatPoints(result.awardedPoints)} / {formatPoints(task.maxPoints)} P.
                    </p>
                    <p className="mt-1">{task.marginMark ?? task.operator}</p>
                    <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
                      {task.solution}
                    </p>
                  </div>
                ))}
              {graded.every(({ result, task }) => result.awardedPoints >= task.maxPoints) && (
                <p className="text-sm">No open red-pen deductions on this paper.</p>
              )}
            </div>
          )}
          {reviewTab === 'whiteboard' && (
            <div className="mt-3 rounded border p-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
              Whiteboard: rewrite the missed step with unit and Antwortsatz before the next Probe-LEK.
            </div>
          )}
          {reviewTab === 'check' && (
            <div className="mt-3 rounded border p-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
              Inline check: write F = m · g with g ≈ 10 N/kg, then add the unit.
            </div>
          )}
        </section>
      )}

      {tab === 'exam' && (
        <div className="space-y-3">
          <p className="rounded border p-3 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--card)', color: 'var(--secondary)' }}>
            Hints and new sources stay closed until the paper is handed in.
          </p>
          {safeArray(hub.probeTasks).map((task) => (
            <label key={task.id} className="block rounded border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
              <span className="text-xs uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
                Aufgabe {task.number}
              </span>
              <span className="mt-1 block">{task.prompt}</span>
              <textarea
                className="mt-3 min-h-24 w-full border p-2 font-serif text-sm"
                style={{ borderColor: 'var(--hairline)' }}
                value={answers[task.id] ?? ''}
                onChange={(event) => setAnswers((current) => ({ ...current, [task.id]: event.target.value }))}
              />
            </label>
          ))}
        </div>
      )}

      {tab === 'stitch' && (
        <div className="rounded border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide">Sample pages</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            Rotate the sample scan. Live camera is not opened here.
          </p>
          <div className="mt-4 h-48 border" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)', transform: `rotate(${rotation}deg)` }} />
          <button type="button" className="mt-4 min-h-11 rounded border px-3 text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => setRotation((value) => value + 90)}>
            Rotate
          </button>
        </div>
      )}
    </div>
  );
}
