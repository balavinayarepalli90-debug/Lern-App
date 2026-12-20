import { useEffect, useMemo, useState } from 'react';
import type { SubjectHub } from '../types';
import { SUBJECTS } from '../data/catalog';
import { formatProfileCountLabel } from '../lib/formatters';
import { daysUntil, formatLekDate } from '../lib/lekDate';
import { safeArray } from '../lib/safeArray';

type Tab = 'flow' | 'spick' | 'map' | 'drive';

const HABITS = [
  {
    id: 'fachbegriff',
    logged: '10× logged',
    title: 'Vague phrasing or missing Fachbegriff in Begründe tasks',
    subjects: 'Physics, German, English, History, Biology',
    reminder: 'Pair every claim with “weil …” plus at least one exact German Fachbegriff.',
  },
  {
    id: 'einheit',
    logged: '4× logged',
    title: 'Missing units on numeric results (Einheit!)',
    subjects: 'Physics, Math',
    reminder: 'Check every final number for its unit (N, cm, m/s, EUR, °C) before handing in.',
  },
  {
    id: 'antwortsatz',
    logged: '2× logged',
    title: 'Skipping concluding Antwortsatz on word problems',
    subjects: 'Physics',
    reminder: 'Write one full concluding Antwortsatz on every text task — easy +1,0 P.',
  },
];

const START_SECONDS = 24 * 60 + 10;

export function DailyFlowView({ hub }: { hub: SubjectHub }) {
  const [tab, setTab] = useState<Tab>('flow');
  const [seconds, setSeconds] = useState(START_SECONDS);
  const [running, setRunning] = useState(false);
  const [survivalOn, setSurvivalOn] = useState(false);
  const profileLabel = useMemo(() => formatProfileCountLabel(SUBJECTS.length), []);
  const lekDays = daysUntil(hub.lekDate);
  const inSurvivalWindow = lekDays >= 0 && lekDays <= 3;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSeconds((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')} : ${String(seconds % 60).padStart(2, '0')}`;
  const covered = safeArray(hub.topicWeights);
  const missing = safeArray(hub.weakSpots).filter((spot) => spot.open);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Daily Study Flow, Spickzettel & Organization · {hub.name}</h1>
        <p className="sr-only">Calm Flow & A4 Sheet</p>
        <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
          1-hour weekday study block, Survival Mode, printable A4 Spickzettel, Grade Climb, Catch-Up Packs & Drive backup.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['flow', 'Flow & Habits'],
            ['spick', `Spickzettel A4 · ${profileLabel}`],
            ['map', 'Map & Archive'],
            ['drive', 'Catch-Up & Drive'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className="min-h-11 rounded-full px-3 text-sm"
            style={{
              background: tab === id ? 'var(--ink)' : 'transparent',
              color: tab === id ? 'var(--bg)' : 'var(--secondary)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'flow' && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border p-5" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">1-Hour Study Block Mode (15 / 30 / 15)</p>
                  <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
                    Weekday rhythm: 15 min warm-up → 30 min drill/Probe-LEK → 15 min red-pen review.
                  </p>
                </div>
                <p className="shrink-0 whitespace-nowrap font-mono text-2xl tabular-nums">{clock}</p>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border p-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
                  <p className="font-semibold">15 min Warm-Up</p>
                  <p style={{ color: 'var(--secondary)' }}>Flashcards & hooks</p>
                </div>
                <div className="rounded-lg border p-3 text-sm" style={{ borderColor: 'var(--ink)' }}>
                  <p className="font-semibold">30 min Drill / LEK</p>
                  <p style={{ color: 'var(--secondary)' }}>Probe-LEK or drills</p>
                </div>
                <div className="rounded-lg border p-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
                  <p className="font-semibold">15 min Red-Pen</p>
                  <p style={{ color: 'var(--secondary)' }}>Mistake Boss review</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="min-h-11 rounded px-3 text-sm"
                  style={{ background: 'var(--ink)', color: 'var(--bg)' }}
                  onClick={() => setRunning(true)}
                >
                  Start Phase Timer
                </button>
                <button
                  type="button"
                  className="min-h-11 rounded border px-3 text-sm"
                  style={{ borderColor: 'var(--hairline)' }}
                  onClick={() => {
                    setRunning(false);
                    setSeconds(START_SECONDS);
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="min-h-11 rounded border px-3 text-sm"
                  style={{ borderColor: 'var(--hairline)' }}
                  onClick={() => {
                    setSeconds(5 * 60);
                    setRunning(true);
                  }}
                >
                  5-Min Morning Warm-Up
                </button>
              </div>
            </section>

            <section className="rounded-xl border p-5" style={{ borderColor: 'color-mix(in srgb, var(--red-pen) 45%, var(--hairline))', background: 'var(--card)' }}>
              <p className="text-sm font-semibold" style={{ color: 'var(--red-pen-text)' }}>
                Night-Before Survival Mode
              </p>
              <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
                Auto-triggers in the final 3 days before your real LEK date to focus only on shaky/red concepts.
              </p>
              <label className="mt-4 block text-xs" style={{ color: 'var(--secondary)' }}>
                Upcoming Real LEK Date ({hub.name})
                <input
                  readOnly
                  value={formatLekDate(hub.lekDate)}
                  className="mt-1 min-h-11 w-full rounded border px-3 text-sm"
                  style={{ borderColor: 'var(--hairline)', background: 'var(--bg)', color: 'var(--ink)' }}
                />
              </label>
              <p className="mt-2 text-sm">
                {lekDays < 0
                  ? 'LEK date has passed'
                  : `${lekDays} day${lekDays === 1 ? '' : 's'} remaining · ${inSurvivalWindow ? 'Inside 3-day survival window' : 'Outside the 3-day window'}`}
              </p>
              <button
                type="button"
                className="mt-4 min-h-11 w-full rounded border px-3 text-sm"
                style={{ borderColor: 'var(--hairline)' }}
                onClick={() => setSurvivalOn(true)}
              >
                {survivalOn ? 'Survival Mode is on' : 'Activate Survival Mode Now'}
              </button>
            </section>
          </div>

          <section className="rounded-xl border p-5" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
            <h2 className="text-lg font-semibold">Cross-Subject “Top 3 Habits” Radar</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
              Detects recurring grading habits across all 8 Subject Hubs and surfaces a 1-line pre-exam reminder.
            </p>
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              {HABITS.map((habit, index) => (
                <article key={habit.id} className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)' }}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span style={{ color: 'var(--secondary)' }}>Habit #{index + 1}</span>
                    <span style={{ color: 'var(--red-pen-text)' }}>{habit.logged}</span>
                  </div>
                  <p className="mt-2 font-semibold">{habit.title}</p>
                  <p className="mt-2 text-xs" style={{ color: 'var(--secondary)' }}>
                    Subjects: {habit.subjects}
                  </p>
                  <p className="mt-2 text-sm">Pre-exam reminder: {habit.reminder}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="rounded-xl border p-5" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
            <h2 className="text-lg font-semibold">Source-Diff “What’s Missing?” Check ({hub.unitTitle})</h2>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              <div className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)' }}>
                <p className="text-sm font-semibold">Covered in Uploaded Sources ({covered.length})</p>
                <ul className="mt-3 space-y-2 text-sm">
                  {covered.map((topic) => (
                    <li key={topic.topic}>
                      ✓ {topic.topic} — {topic.reason}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border p-4" style={{ borderColor: 'color-mix(in srgb, var(--red-pen) 40%, var(--hairline))' }}>
                <p className="text-sm font-semibold" style={{ color: 'var(--red-pen-text)' }}>
                  Missing vs. Subject Curriculum ({missing.length})
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  {missing.map((spot) => (
                    <li key={spot.id}>
                      {spot.title} — {spot.reason}
                    </li>
                  ))}
                  {missing.length === 0 && <li>No open curriculum gaps in this hub.</li>}
                </ul>
              </div>
            </div>
          </section>
        </>
      )}

      {tab === 'spick' && (
        <section className="exam-sheet rounded border p-5" style={{ borderColor: 'var(--ink)', background: '#F7F6F2', color: '#1C1B19' }}>
          <p className="text-xs uppercase tracking-[0.2em]">Spickzettel · {hub.unitTitle}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
            {safeArray(hub.sillyErrorDrill.items).map((item) => (
              <li key={item}>{item}</li>
            ))}
            {safeArray(hub.highLikelihood).map((item) => (
              <li key={item.title}>
                {item.title} — {item.citation}
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'map' && (
        <section className="rounded border p-5 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p>Archive of Probe-LEK papers stays on this device. No cloud grade book is attached yet.</p>
        </section>
      )}

      {tab === 'drive' && (
        <section className="rounded border p-5" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">/Lernheft_Backups/Demo_Workspace/</p>
            <span className="rounded border px-2 py-0.5 text-xs uppercase tracking-wide" style={{ borderColor: 'var(--hairline)' }}>
              Sample data
            </span>
          </div>
          <p className="mt-3 text-sm" style={{ color: 'var(--secondary)' }}>
            These files are demo backups until live Drive sync is connected. Nothing is uploaded from this preview.
          </p>
        </section>
      )}
    </div>
  );
}
