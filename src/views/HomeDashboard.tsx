import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Inbox, FileCheck } from 'lucide-react';
import { SUBJECTS, loadHub } from '../data/catalog';
import { daysUntil } from '../lib/lekDate';
import type { SubjectHub, SubjectId, ToolId } from '../types';
import { LH_KEYS, readVersioned, writeVersioned } from '../lib/lhStorage';

export type HomeDestination = ToolId | 'tutor' | 'timetable' | 'practice';

type Energy = 'fresh' | 'normal' | 'fried';
type Density = 'simpler' | 'grades' | 'deeper';

const ENERGY_KEY = 'lh.v2.energy';
const DENSITY_KEY = 'lh.v2.homeDensity';
const FREEZE_KEY = 'lh.v2.restFreeze';

function testLabel(hub: SubjectHub): string {
  const days = daysUntil(hub.lekDate);
  if (days < 0) return `${hub.name} test was on ${hub.lekDate}`;
  if (days === 0) return `${hub.name} test is today`;
  if (days === 1) return `${hub.name} test in 1 day (${hub.lekDate})`;
  return `${hub.name} test in ${days} days (${hub.lekDate})`;
}

export function HomeDashboard({
  hub,
  displayName,
  onGo,
  onOpenDump,
  onSelectSubject,
}: {
  hub: SubjectHub;
  displayName: string;
  onGo: (tool: HomeDestination) => void;
  onOpenDump: () => void;
  onSelectSubject: (id: SubjectId) => void;
}) {
  const [energy, setEnergy] = useState<Energy>(() => readVersioned(ENERGY_KEY, 'normal'));
  const [density, setDensity] = useState<Density>(() => readVersioned(DENSITY_KEY, 'grades'));
  const [freezeOn, setFreezeOn] = useState(() => readVersioned(FREEZE_KEY, true));
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [forecast, setForecast] = useState<SubjectHub[]>([]);
  const notes = readVersioned<string[]>(LH_KEYS.notes, []);
  const cards = hub.cards;
  const ready = cards.filter((card) => card.mastery === 'solid' || card.mastery === 'examReady').length;
  const readyPct = cards.length === 0 ? 0 : Math.round((ready / cards.length) * 100);
  const reviewCount = cards.filter((card) => card.mastery === 'new' || card.mastery === 'shaky').length;
  const firstName = displayName.trim().split(/\s+/)[0] ?? '';
  const greeting = firstName ? `Hi ${firstName} — what do you want to do?` : 'Hi — what do you want to do?';

  useEffect(() => {
    let cancelled = false;
    void Promise.all((['english', 'biology', 'physics'] as SubjectId[]).map((id) => loadHub(id))).then((hubs) => {
      if (!cancelled) setForecast(hubs);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const energyHint = useMemo(() => {
    if (energy === 'fresh') return 'Best for Probe-LEK or Step-Checker';
    if (energy === 'fried') return 'Swapped heavy exams for light audio wins';
    return 'Balanced cards + 1 active mode';
  }, [energy]);

  const chooseEnergy = (next: Energy) => {
    setEnergy(next);
    writeVersioned(ENERGY_KEY, next);
  };

  const chooseDensity = (next: Density) => {
    setDensity(next);
    writeVersioned(DENSITY_KEY, next);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <p>
          {testLabel(hub)} · {hub.unitTitle}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="rounded border px-2 py-1"
            style={{ borderColor: 'var(--hairline)' }}
            onClick={() => {
              const next = !freezeOn;
              setFreezeOn(next);
              writeVersioned(FREEZE_KEY, next);
            }}
          >
            {freezeOn ? 'Rest Freeze On' : 'No-Guilt Freeze'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--secondary)' }}>
            Lernheft · {hub.name} · Grade 8
          </p>
          <h1 className="font-brand mt-1 text-3xl sm:text-4xl">{greeting}</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            {hub.nameDe}: {hub.unitTitle} — {hub.unitSubtitle}
          </p>
        </div>
        <div className="flex rounded-md border p-0.5 text-[11px]" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}>
          {(
            [
              ['simpler', 'Simpler'],
              ['grades', 'My Grade'],
              ['deeper', 'Go Deeper'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="min-h-9 rounded px-2.5"
              style={{
                background: density === id ? 'var(--ink)' : 'transparent',
                color: density === id ? 'var(--bg)' : 'var(--secondary)',
              }}
              onClick={() => chooseDensity(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <button
          type="button"
          className="rounded-lg border p-4 text-left"
          style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
          onClick={onOpenDump}
        >
          <div className="flex items-start justify-between gap-2">
            <Inbox size={18} />
            <span className="rounded px-1.5 py-0.5 text-[11px]" style={{ background: 'color-mix(in srgb, var(--red-pen) 10%, transparent)', color: 'var(--red-pen-text)' }}>
              {notes.length > 0 ? `${notes.length} saved` : `${reviewCount} to review`}
            </span>
          </div>
          <p className="mt-3 text-lg font-semibold">Drop Notes</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            One inbox for every photo, worksheet & PDF. Auto-sorts Subject, Topic & duplicates.
          </p>
        </button>
        <button
          type="button"
          className="rounded-lg border p-4 text-left"
          style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
          onClick={() => onGo(energy === 'fried' ? 'practice' : 'workspace')}
        >
          <div className="flex items-start justify-between gap-2">
            <BookOpen size={18} />
            <span className="text-[11px]" style={{ color: 'var(--secondary)' }}>
              {readyPct}% ready
            </span>
          </div>
          <p className="mt-3 text-lg font-semibold">Practice Today</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            {cards.length} grounded cards, confidence check & page-cited tutor.
          </p>
        </button>
        <button
          type="button"
          className="rounded-lg border p-4 text-left"
          style={{ borderColor: 'color-mix(in srgb, var(--red-pen) 35%, var(--hairline))', background: 'var(--card)' }}
          onClick={() => onGo('probe')}
        >
          <div className="flex items-start justify-between gap-2">
            <FileCheck size={18} style={{ color: 'var(--red-pen)' }} />
            <span className="text-[11px] font-semibold" style={{ color: 'var(--red-pen-text)' }}>
              {hub.hasNumericGrade ? 'Note 2' : 'Qualitative'}
            </span>
          </div>
          <p className="mt-3 text-lg font-semibold" style={{ color: 'var(--red-pen-text)' }}>
            Check My Test
          </p>
          <p className="mt-1 text-sm" style={{ color: 'var(--secondary)' }}>
            {hub.probeTasks.length} Probe-LEK paper, red-pen margin marks, Mistake Mind Map & What-if simulator.
          </p>
        </button>
      </div>

      {density !== 'simpler' && (
        <div className="grid gap-3 lg:grid-cols-2">
          <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
                1-tap energy check-in
              </p>
              <p className="text-[11px]" style={{ color: 'var(--secondary)' }}>
                {energyHint}
              </p>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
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
                  className="min-h-11 rounded-md border text-sm"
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

          <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
                Active subject hub
              </p>
              <button type="button" className="text-xs underline" onClick={() => onGo('tutor')}>
                Ask Grounded Tutor (T)
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SUBJECTS.map((subject) => {
                const active = subject.id === hub.id;
                return (
                  <button
                    key={subject.id}
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs"
                    style={{
                      borderColor: active ? 'var(--ink)' : 'var(--hairline)',
                      background: active ? 'var(--bg)' : 'transparent',
                    }}
                    onClick={() => onSelectSubject(subject.id)}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ background: subject.accent }} />
                    {subject.name}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {density !== 'simpler' && (
        <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--secondary)' }}>
              Memory Decay Forecast · 3-Question Refresh
            </h2>
            <span className="text-[11px]" style={{ color: 'var(--secondary)' }}>
              Catches 2–3 week fading units early
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {forecast.map((item) => {
              const shaky = item.cards.filter((card) => card.mastery === 'new' || card.mastery === 'shaky').length;
              return (
                <div key={item.id} className="rounded-lg border p-3" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}>
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <span className="h-2 w-2 rounded-full" style={{ background: item.accent }} />
                    {item.name}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
                    {item.unitTitle}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
                    {item.cards.length} cards · {shaky} open weak spots
                  </p>
                  <button
                    type="button"
                    className="mt-3 text-xs underline"
                    onClick={() => {
                      onSelectSubject(item.id);
                      onGo('workspace');
                    }}
                  >
                    Start 3-question refresh
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold">Advanced Exam Tools</p>
            <p className="text-xs" style={{ color: 'var(--secondary)' }}>
              Teacher DNA, Operatoren-Coach, LEK Predictor & Spickzettel
            </p>
          </div>
          <button
            type="button"
            className="rounded-md border px-3 py-1.5 text-xs"
            style={{ borderColor: 'var(--hairline)' }}
            onClick={() => setAdvancedOpen((value) => !value)}
          >
            {advancedOpen ? 'Hide Tools' : 'Show Power Tools'}
          </button>
        </div>
        {advancedOpen && (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => onGo('dna')}>
              Teacher DNA
            </button>
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => onGo('predictor')}>
              LEK Predictor
            </button>
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => onGo('flow')}>
              Calm Flow & A4 Sheet
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
