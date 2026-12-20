import { useMemo, useState } from 'react';
import { DEMO_SLOTS } from '../data/demoFixtures';
import { subjectByCode } from '../data/subjects';
import { nextSchoolSlot } from '../lib/homeDecision';
import type { Mastery, SubjectHub, ToolId } from '../types';
import { LH_KEYS, readVersioned, writeVersioned } from '../lib/lhStorage';

export type HomeDestination = ToolId | 'tutor' | 'timetable';

type Energy = 'fresh' | 'normal' | 'fried';
type Density = 'simpler' | 'grades' | 'deeper';

const ENERGY_KEY = 'lh.v2.energy';
const DENSITY_KEY = 'lh.v2.homeDensity';

const MASTERY_LABEL: Record<Mastery, string> = {
  new: 'New',
  shaky: 'Shaky',
  solid: 'Solid',
  examReady: 'Exam-ready',
};

function daysUntil(iso: string): number {
  const target = new Date(`${iso}T12:00:00`);
  const now = new Date();
  now.setHours(12, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

function testLabel(hub: SubjectHub): string {
  const days = daysUntil(hub.lekDate);
  if (days < 0) return `${hub.name} test was on ${hub.lekDate}`;
  if (days === 0) return `${hub.name} test is today`;
  if (days === 1) return `${hub.name} test is tomorrow`;
  return `${hub.name} test in ${days} days (${hub.lekDate})`;
}

export function HomeDashboard({
  hub,
  displayName,
  onGo,
}: {
  hub: SubjectHub;
  displayName: string;
  onGo: (tool: HomeDestination) => void;
}) {
  const [energy, setEnergy] = useState<Energy>(() => readVersioned(ENERGY_KEY, 'normal'));
  const [density, setDensity] = useState<Density>(() => readVersioned(DENSITY_KEY, 'grades'));
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const notes = readVersioned<string[]>(LH_KEYS.notes, []);
  const cards = hub.cards;
  const ready = cards.filter((card) => card.mastery === 'solid' || card.mastery === 'examReady').length;
  const greeting = displayName.trim() ? `Hi ${displayName.trim()} — what do you want to do?` : 'Hi — what do you want to do?';
  const slots = readVersioned(LH_KEYS.slots, DEMO_SLOTS);
  const nextLesson = nextSchoolSlot(slots);
  const nextMeta = nextLesson ? subjectByCode(nextLesson.subject) : null;
  const nextTime = nextLesson
    ? `${String(Math.floor(nextLesson.startMin / 60)).padStart(2, '0')}:${String(nextLesson.startMin % 60).padStart(2, '0')}`
    : '';

  const masteryGroups = useMemo(() => {
    const groups: Record<Mastery, number> = { new: 0, shaky: 0, solid: 0, examReady: 0 };
    for (const card of cards) groups[card.mastery] += 1;
    return groups;
  }, [cards]);

  const chooseEnergy = (next: Energy) => {
    setEnergy(next);
    writeVersioned(ENERGY_KEY, next);
  };

  const chooseDensity = (next: Density) => {
    setDensity(next);
    writeVersioned(DENSITY_KEY, next);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--secondary)' }}>
        <p>
          {testLabel(hub)} · {hub.unitTitle}
        </p>
        <p>{hub.hasNumericGrade ? 'Numeric Probe-LEK grades' : 'Qualitative feedback'}</p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Lernheft · {hub.name} · Grade 8
          </p>
          <h1 className="font-brand mt-1 text-3xl">{greeting}</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            {hub.teacherRole} · {hub.unitSubtitle}
          </p>
        </div>
        <div className="flex rounded-full border p-1 text-xs" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          {(
            [
              ['simpler', 'Simpler'],
              ['grades', 'My Grades'],
              ['deeper', 'Go Deeper'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="min-h-9 rounded-full px-3"
              style={{
                background: density === id ? 'var(--ink)' : 'transparent',
                color: density === id ? 'var(--bg)' : 'var(--ink)',
              }}
              onClick={() => chooseDensity(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {nextLesson && nextMeta && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
              Next lesson
            </p>
            <p className="mt-1 text-lg font-semibold">
              {nextMeta.name} · {nextLesson.room}
            </p>
            <p className="text-sm" style={{ color: 'var(--secondary)' }}>
              {nextLesson.teacherCode} · {nextTime}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="min-h-11 rounded px-3 text-sm"
              style={{ background: 'var(--ink)', color: 'var(--bg)' }}
              onClick={() => onGo('timetable')}
            >
              Open timetable
            </button>
            <button type="button" className="min-h-11 rounded border px-3 text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => onGo('tutor')}>
              Ask Tutor
            </button>
          </div>
        </section>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        <button
          type="button"
          className="rounded-lg border p-4 text-left"
          style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
          onClick={() => onGo('flow')}
        >
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Drop Notes
          </p>
          <p className="mt-2 text-lg font-semibold">
            {notes.length > 0 ? `${notes.length} saved notes` : 'Add this week’s lessons'}
          </p>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            Photos, worksheets, and PDFs stay on this device.
          </p>
        </button>
        <button
          type="button"
          className="rounded-lg border p-4 text-left"
          style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
          onClick={() => onGo('workspace')}
        >
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Practice Today
          </p>
          <p className="mt-2 text-lg font-semibold">
            {ready}/{cards.length} cards ready
          </p>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            {energy === 'fried' ? 'Short review only. One card at a time.' : 'Open the study workspace for this subject.'}
          </p>
        </button>
        <button
          type="button"
          className="rounded-lg border p-4 text-left"
          style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
          onClick={() => onGo('probe')}
        >
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Check My Test
          </p>
          <p className="mt-2 text-lg font-semibold">Probe-LEK sheet</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            Empty answers stay at 0. Nothing is graded until you enter work.
          </p>
        </button>
      </div>

      <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
          1-tap energy check-in
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ['fresh', 'Fresh'],
              ['normal', 'Normal'],
              ['fried', 'Fried'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="min-h-11 rounded-full border px-4 text-sm"
              style={{
                borderColor: energy === id ? 'var(--ink)' : 'var(--hairline)',
                background: energy === id ? 'var(--ink)' : 'var(--bg)',
                color: energy === id ? 'var(--bg)' : 'var(--ink)',
              }}
              onClick={() => chooseEnergy(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {density !== 'simpler' && (
        <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
              Active subject hub
            </p>
            <button type="button" className="text-sm underline" onClick={() => onGo('workspace')}>
              Open {hub.name}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {cards.slice(0, density === 'deeper' ? cards.length : 6).map((card) => (
              <span
                key={card.id}
                className="rounded-full border px-3 py-1 text-xs"
                style={{ borderColor: 'var(--hairline)' }}
              >
                {card.keywords[0] ?? card.prompt.slice(0, 28)} · {MASTERY_LABEL[card.mastery]}
              </span>
            ))}
          </div>
        </section>
      )}

      {density === 'deeper' && (
        <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Memory forecast
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-4">
            {(Object.keys(masteryGroups) as Mastery[]).map((level) => (
              <div key={level} className="rounded border p-3" style={{ borderColor: 'var(--hairline)' }}>
                <p className="text-xs" style={{ color: 'var(--secondary)' }}>
                  {MASTERY_LABEL[level]}
                </p>
                <p className="text-xl font-semibold">{masteryGroups[level]}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-lg border" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <button
          type="button"
          className="flex min-h-11 w-full items-center justify-between px-4 text-left text-sm"
          onClick={() => setAdvancedOpen((value) => !value)}
        >
          <span>Advanced exam tools</span>
          <span style={{ color: 'var(--secondary)' }}>{advancedOpen ? 'Hide' : 'Show'}</span>
        </button>
        {advancedOpen && (
          <div className="grid gap-2 border-t p-3 sm:grid-cols-3" style={{ borderColor: 'var(--hairline)' }}>
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => onGo('dna')}>
              Teacher DNA
            </button>
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => onGo('predictor')}>
              LEK Predictor
            </button>
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => onGo('active')}>
              Active Learning
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
