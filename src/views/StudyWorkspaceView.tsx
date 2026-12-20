import { useEffect, useMemo, useState } from 'react';
import type { Flashcard, Mastery, SubjectHub } from '../types';
import { formatOpenBossCards } from '../lib/formatters';
import { daysUntil } from '../lib/lekDate';
import { normalizeWorkspace, safeArray } from '../lib/safeArray';
import { readJson, writeJson } from '../lib/storage';

const MASTERY_ORDER: Mastery[] = ['new', 'shaky', 'solid', 'examReady'];
const MASTERY_LABEL: Record<Mastery, string> = {
  new: 'New',
  shaky: 'Shaky',
  solid: 'Solid',
  examReady: 'Exam-Ready',
};

export function StudyWorkspaceView({
  hub,
  bilingual,
  onOpenProbe,
}: {
  hub: SubjectHub;
  bilingual: boolean;
  onOpenProbe?: () => void;
}) {
  const workspace = useMemo(() => normalizeWorkspace(hub, hub.sillyErrorDrill), [hub]);
  const cards = workspace.cards;
  const storageKey = `lernheft_mastery_v1_${hub.id}`;

  const [mastery, setMastery] = useState<Record<string, Mastery>>({});
  const [index, setIndex] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confidence, setConfidence] = useState<string | null>(null);

  useEffect(() => {
    const stored = readJson<Record<string, Mastery>>(storageKey, {});
    const next: Record<string, Mastery> = {};
    for (const card of cards) {
      next[card.id] = stored[card.id] ?? card.mastery;
    }
    setMastery(next);
    setIndex(0);
    setHintLevel(0);
    setShowSolution(false);
    setConfidence(null);
  }, [cards, storageKey]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.key.toLowerCase() === 'n' && cards.length > 0) {
        setIndex((value) => (value + 1) % cards.length);
        setHintLevel(0);
        setShowSolution(false);
      }
      if (event.key.toLowerCase() === 'h') {
        setHintLevel((value) => value + 1);
      }
      if (event.key === ' ') {
        event.preventDefault();
        setShowSolution((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cards.length]);

  const active = cards[index];
  const counts = useMemo(() => {
    const tally = { new: 0, shaky: 0, solid: 0, examReady: 0 };
    for (const card of cards) {
      const bucket = mastery[card.id] ?? card.mastery;
      tally[bucket] += 1;
    }
    return tally;
  }, [cards, mastery]);

  const rate = (card: Flashcard, next: Mastery) => {
    setMastery((current) => {
      const updated = { ...current, [card.id]: next };
      writeJson(storageKey, updated);
      return updated;
    });
  };

  const openBoss = safeArray(workspace.weakSpots).filter((spot) => spot.open).length;
  const lekDays = daysUntil(hub.lekDate);
  const streakDays = Math.max(1, 7 - Math.max(lekDays, 0));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
          {hub.name} · {hub.unitTitle}
          {hub.unitSubtitle ? ` · ${hub.unitSubtitle}` : ''}
        </p>
        <p className="text-xs" style={{ color: 'var(--secondary)' }}>
          LEK in {lekDays} day{lekDays === 1 ? '' : 's'}
        </p>
      </div>

      {lekDays >= 0 && lekDays <= 3 && (
        <div className="rounded border px-4 py-3 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--red-pen-text)' }}>
            Night-Before Survival Mode
          </p>
          <p>
            LEK in {lekDays} day{lekDays === 1 ? '' : 's'} ({hub.lekDate}). Filter stays on shaky cards and the Spickzettel.
          </p>
        </div>
      )}

      <section className="rounded-xl border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
          Unit mastery · streak · {streakDays} days
        </p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {MASTERY_ORDER.map((key, step) => (
            <div key={key} className="text-center">
              <div
                className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border text-sm font-semibold"
                style={{ borderColor: 'var(--hairline)' }}
              >
                {counts[key]}
              </div>
              <p className="mt-1 text-[11px] uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
                {step + 1} · {MASTERY_LABEL[key]}
              </p>
            </div>
          ))}
        </div>
      </section>

      {cards.length === 0 || !active ? (
        <div className="rounded border p-6" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Empty notebook
          </p>
          <h2 className="mt-1 text-lg font-semibold">No flashcards yet for {hub.name}.</h2>
        </div>
      ) : (
        <article className="rounded-xl border p-5" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
              {hub.unitTitle} · Card {index + 1} / {cards.length}
            </p>
            <span className="rounded-full border px-2 py-0.5 text-xs" style={{ borderColor: 'var(--hairline)' }}>
              {MASTERY_LABEL[mastery[active.id] ?? active.mastery]} · {active.citation}
            </span>
          </div>
          <h2 className="mt-3 text-xl font-semibold leading-snug">{bilingual ? active.prompt : active.promptDe}</h2>
          {bilingual && (
            <p className="mt-2 text-sm" style={{ color: 'var(--secondary)' }}>
              DE: {active.promptDe}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {safeArray(active.keywords).map((word) => (
              <span key={word} className="rounded-full border px-2 py-1 text-xs" style={{ borderColor: 'var(--hairline)' }}>
                {word}
              </span>
            ))}
          </div>

          <div className="mt-4 rounded-lg border p-3 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}>
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
              Why it matters
            </p>
            <p className="mt-1">Connects the uploaded {hub.unitTitle} sources to the next Probe-LEK.</p>
          </div>

          <div className="mt-4 space-y-2">
            {safeArray(active.hints)
              .slice(0, hintLevel)
              .map((hint) => (
                <div key={hint.title} className="rounded p-3 text-sm" style={{ background: 'var(--bg)' }}>
                  <p className="text-xs font-semibold uppercase tracking-wide">{hint.title}</p>
                  <p className="mt-1">{hint.body}</p>
                </div>
              ))}
          </div>

          {showSolution && (
            <div className="mt-4 rounded border p-3 text-sm" style={{ borderColor: 'color-mix(in srgb, var(--red-pen) 30%, var(--hairline))' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--red-pen-text)' }}>
                Solution
              </p>
              <p className="mt-1">{bilingual ? active.solution : active.solutionDe}</p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className="min-h-11 rounded border px-3 text-sm"
              style={{ borderColor: 'var(--hairline)' }}
              onClick={() => setHintLevel((value) => Math.min(safeArray(active.hints).length, value + 1))}
            >
              Hint 1 Rule
            </button>
            <button
              type="button"
              className="min-h-11 rounded border px-3 text-sm"
              style={{ borderColor: 'var(--hairline)' }}
              onClick={() => setHintLevel(safeArray(active.hints).length)}
            >
              Hint 2 Setup
            </button>
            <button
              type="button"
              className="min-h-11 rounded px-3 text-sm"
              style={{ background: 'var(--ink)', color: 'var(--bg)' }}
              onClick={() => setShowSolution((value) => !value)}
            >
              {showSolution ? 'Hide Solution' : 'Show Solution'}
            </button>
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
              Confidence check
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {['Guess', 'Unsure', 'Sure'].map((label) => (
                <button
                  key={label}
                  type="button"
                  className="min-h-11 rounded-full border px-3 text-sm"
                  style={{
                    borderColor: 'var(--hairline)',
                    background: confidence === label ? 'var(--ink)' : 'transparent',
                    color: confidence === label ? 'var(--bg)' : 'var(--ink)',
                  }}
                  onClick={() => setConfidence(label)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {MASTERY_ORDER.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => rate(active, key)}
                className="min-h-11 rounded border px-3 text-sm"
                style={{
                  borderColor: 'var(--hairline)',
                  background: (mastery[active.id] ?? active.mastery) === key ? 'var(--ink)' : 'transparent',
                  color: (mastery[active.id] ?? active.mastery) === key ? 'var(--bg)' : 'var(--ink)',
                }}
              >
                Rate {MASTERY_LABEL[key]}
              </button>
            ))}
            <button
              type="button"
              className="ml-auto min-h-11 rounded border px-3 text-sm"
              style={{ borderColor: 'var(--hairline)' }}
              onClick={() => {
                setIndex((value) => (value + 1) % cards.length);
                setHintLevel(0);
                setShowSolution(false);
              }}
            >
              Next ({index + 1}/{cards.length})
            </button>
          </div>
        </article>
      )}

      <div className="grid gap-3 lg:grid-cols-3">
        <section className="rounded-xl border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Silly-Error Drill
          </p>
          <h3 className="mt-1 font-semibold">{workspace.sillyErrorDrill.title}</h3>
          <p className="text-sm" style={{ color: 'var(--secondary)' }}>
            {workspace.sillyErrorDrill.subtitle}
          </p>
        </section>
        <section className="rounded-xl border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Play the Teacher
          </p>
          <p className="mt-1 text-sm">Spot 2 hidden red-pen errors on the returned sheet.</p>
          <button type="button" className="mt-3 min-h-11 text-sm underline" onClick={() => onOpenProbe?.()}>
            Open Probe-LEK
          </button>
        </section>
        <section className="rounded-xl border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Weak Spots
          </p>
          <p className="mt-1 text-sm">{formatOpenBossCards(openBoss)}</p>
        </section>
      </div>

      <section className="rounded-xl border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
          All topics in your {hub.name} binder
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {safeArray(hub.topicWeights).map((topic) => (
            <li key={topic.topic} className="flex items-center justify-between gap-2 border-t pt-2" style={{ borderColor: 'var(--hairline)' }}>
              <span>{topic.topic}</span>
              <span className="text-xs" style={{ color: 'var(--green-ok)' }}>
                {topic.weight}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
          Grounded Notes Coach · Ask your {hub.name} sources
        </p>
        <p className="mt-2 text-sm" style={{ color: 'var(--secondary)' }}>
          Ask about a Fachbegriff, rule, or tricky trap from the uploaded worksheets.
        </p>
      </section>
    </div>
  );
}
