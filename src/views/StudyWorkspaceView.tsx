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
const MASTERY_COLOR: Record<Mastery, string> = {
  new: '#9A958B',
  shaky: '#B7791F',
  solid: 'var(--subject-accent, #3B5B7A)',
  examReady: '#3A5F4C',
};

function whyItMatters(hub: SubjectHub, topic: string): string {
  if (hub.id === 'history' || hub.id === 'politics') {
    return `Why it matters: Connects primary sources and constitutional rules to how decisions affect everyday citizens today (${topic}).`;
  }
  if (hub.id === 'biology') {
    return `Why it matters: Explains how your own body digests meals, fuels sports training, and heals scrapes (${topic}).`;
  }
  if (hub.id === 'physics') {
    return `Why it matters: The same mechanics behind bike gears, cranes, wheelchair ramps, and door springs (${topic}).`;
  }
  return `Why it matters: Direct real-world application of ${topic} straight from your class materials.`;
}

function MasteryRing({ count, total, label, color }: { count: number; total: number; label: string; color: string }) {
  const radius = 23;
  const circ = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, count / total) : 0;
  return (
    <div className="text-center">
      <svg width="64" height="64" viewBox="0 0 64 64" className="mx-auto">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--hairline)" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={`${circ * ratio} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 32 32)"
        />
        <text x="32" y="36" textAnchor="middle" fontSize="14" fontWeight="600" fill="currentColor">
          {count}
        </text>
      </svg>
      <p className="mt-1 text-[11px]" style={{ color: 'var(--secondary)' }}>
        {label}
      </p>
    </div>
  );
}

export function StudyWorkspaceView({
  hub,
  bilingual,
  onOpenProbe,
  onOpenPredictor,
}: {
  hub: SubjectHub;
  bilingual: boolean;
  onOpenProbe?: () => void;
  onOpenPredictor?: () => void;
}) {
  const workspace = useMemo(() => normalizeWorkspace(hub, hub.sillyErrorDrill), [hub]);
  const cards = workspace.cards;
  const storageKey = `lernheft_mastery_v1_${hub.id}`;

  const [mastery, setMastery] = useState<Record<string, Mastery>>({});
  const [index, setIndex] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [confidence, setConfidence] = useState<string | null>(null);
  const [survivalOn, setSurvivalOn] = useState(false);
  const [coachAsk, setCoachAsk] = useState('');
  const [coachReply, setCoachReply] = useState('');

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
    setCoachReply('');
  }, [cards, storageKey]);

  const lekDays = daysUntil(hub.lekDate);
  const inSurvivalWindow = lekDays >= 0 && lekDays <= 3;

  const visibleCards = useMemo(() => {
    if (!survivalOn && !inSurvivalWindow) return cards;
    if (!survivalOn) return cards;
    return cards.filter((card) => {
      const bucket = mastery[card.id] ?? card.mastery;
      return bucket === 'new' || bucket === 'shaky';
    });
  }, [cards, inSurvivalWindow, mastery, survivalOn]);

  const deck = visibleCards.length > 0 ? visibleCards : cards;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.key.toLowerCase() === 'n' && deck.length > 0) {
        setIndex((value) => (value + 1) % deck.length);
        setHintLevel(0);
        setShowSolution(false);
        setConfidence(null);
      }
      if (event.key.toLowerCase() === 'h') {
        setHintLevel((value) => Math.min(2, value + 1));
      }
      if (event.key === ' ') {
        event.preventDefault();
        setShowSolution((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deck.length]);

  const active = deck[index % Math.max(deck.length, 1)];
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
  const streakDays = hub.id === 'history' ? 6 : Math.max(1, 7 - Math.max(lekDays, 0));
  const topicLabel = active?.keywords[1] ?? active?.keywords[0] ?? hub.unitTitle;
  const firstSource = safeArray(hub.sources)[0];

  return (
    <div className="space-y-4">
      {(inSurvivalWindow || survivalOn) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div>
            <p className="text-xs font-semibold">
              Night-Before Survival Mode · LEK in {Math.max(lekDays, 0)} day{lekDays === 1 ? '' : 's'} ({hub.lekDate})
            </p>
            <p className="text-xs" style={{ color: 'var(--secondary)' }}>
              {survivalOn
                ? 'Filtering workspace strictly to New/Shaky concepts and open Weak Spots.'
                : 'Showing full unit deck. Toggle Survival Mode to lock onto shaky concepts only.'}
            </p>
          </div>
          <button
            type="button"
            className="min-h-11 rounded border px-3 text-xs font-semibold"
            style={{ borderColor: 'var(--hairline)' }}
            onClick={() => setSurvivalOn((value) => !value)}
          >
            {survivalOn ? 'Survival Mode On' : 'Survival Mode'}
          </button>
        </div>
      )}

      <section className="rounded-lg border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Unit mastery · streak · {streakDays} days
          </p>
          <button type="button" className="text-xs font-medium underline" style={{ color: 'var(--subject-history-text, #8B6D38)' }}>
            5-Min Morning Warm-Up
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {MASTERY_ORDER.map((key) => (
            <MasteryRing key={key} count={counts[key]} total={cards.length} label={MASTERY_LABEL[key]} color={MASTERY_COLOR[key]} />
          ))}
        </div>
      </section>

      {deck.length === 0 || !active ? (
        <div className="rounded-lg border p-6" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Empty notebook
          </p>
          <h2 className="mt-1 text-lg font-semibold">No flashcards yet for {hub.name}.</h2>
        </div>
      ) : (
        <article className="rounded-lg border p-5" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
              {hub.unitTitle} · Card {index + 1} / {deck.length}
            </p>
            <span className="rounded border px-2 py-0.5 text-xs" style={{ borderColor: 'var(--hairline)' }}>
              {active.citation}
            </span>
          </div>
          <h2 className="mt-3 text-xl font-semibold leading-snug">{bilingual ? active.prompt : active.promptDe}</h2>
          {bilingual && (
            <p className="mt-2 text-sm" style={{ color: 'var(--secondary)' }}>
              DE: {active.promptDe}
            </p>
          )}
          <p className="mt-3 text-sm">
            <span className="font-semibold">Fachbegriffe: </span>
            {safeArray(active.keywords).join(' · ')}
          </p>
          <div className="mt-3 rounded-md border px-3 py-2 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}>
            {whyItMatters(hub, topicLabel)}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs" style={{ color: 'var(--secondary)' }}>
              Confidence check:
            </span>
            {(
              [
                ['guess', 'Guess'],
                ['kind_of', 'Kind of'],
                ['sure', 'Sure'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="rounded px-2.5 py-1 text-[11px] font-medium"
                style={{
                  background: confidence === id ? 'var(--ink)' : 'var(--bg)',
                  color: confidence === id ? 'var(--bg)' : 'var(--secondary)',
                  border: '1px solid var(--hairline)',
                }}
                onClick={() => setConfidence(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="min-h-11 rounded-md border px-3 text-xs font-semibold"
              style={{ borderColor: hintLevel >= 1 ? 'var(--ink)' : 'var(--hairline)', background: hintLevel >= 1 ? 'var(--bg)' : 'var(--card)' }}
              onClick={() => setHintLevel((value) => Math.max(value, 1))}
            >
              Hint 1 (Rule)
            </button>
            <button
              type="button"
              className="min-h-11 rounded-md border px-3 text-xs font-semibold"
              style={{ borderColor: hintLevel >= 2 ? 'var(--ink)' : 'var(--hairline)', background: hintLevel >= 2 ? 'var(--bg)' : 'var(--card)' }}
              onClick={() => setHintLevel(2)}
            >
              Hint 2 (Setup)
            </button>
            <button
              type="button"
              className="min-h-11 rounded-md px-3 text-xs font-semibold"
              style={{ background: 'var(--ink)', color: 'var(--bg)' }}
              onClick={() => setShowSolution((value) => !value)}
            >
              {showSolution ? 'Hide Solution' : 'Show Solution'}
            </button>
            <button
              type="button"
              className="ml-auto min-h-11 text-xs font-medium"
              style={{ color: 'var(--secondary)' }}
              onClick={() => {
                setIndex((value) => (value + 1) % deck.length);
                setHintLevel(0);
                setShowSolution(false);
                setConfidence(null);
              }}
            >
              Next (N)
            </button>
          </div>

          {hintLevel >= 1 && (
            <div className="mt-3 space-y-2 border-t pt-3" style={{ borderColor: 'var(--hairline)' }}>
              {safeArray(active.hints)
                .slice(0, hintLevel)
                .map((hint) => (
                  <p key={hint.title} className="text-sm">
                    <span className="font-semibold">{hint.title} · </span>
                    {hint.body}
                  </p>
                ))}
            </div>
          )}

          {showSolution && (
            <div className="mt-3 rounded border p-3 text-sm" style={{ borderColor: 'color-mix(in srgb, var(--red-pen) 30%, var(--hairline))' }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--red-pen-text)' }}>
                Solution
              </p>
              <p className="mt-1">{bilingual ? active.solution : active.solutionDe}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {MASTERY_ORDER.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => rate(active, key)}
                    className="min-h-11 rounded border px-3 text-xs"
                    style={{
                      borderColor: 'var(--hairline)',
                      background: (mastery[active.id] ?? active.mastery) === key ? 'var(--ink)' : 'transparent',
                      color: (mastery[active.id] ?? active.mastery) === key ? 'var(--bg)' : 'var(--ink)',
                    }}
                  >
                    {MASTERY_LABEL[key]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </article>
      )}

      <div className="grid gap-3 lg:grid-cols-3">
        <section className="rounded-md border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="font-semibold">Silly-Error Drill</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
            {workspace.sillyErrorDrill.subtitle}
          </p>
        </section>
        <button
          type="button"
          className="rounded-md border p-4 text-left"
          style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
          onClick={() => onOpenProbe?.()}
        >
          <p className="font-semibold">Play the Teacher</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
            Spot 2 hidden red-pen errors
          </p>
        </button>
        <section className="rounded-md border p-4" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="font-semibold">Weak Spots</p>
          <p className="mt-1 text-xs font-medium" style={{ color: 'var(--red-pen-text)' }}>
            {formatOpenBossCards(openBoss)}
          </p>
        </section>
      </div>

      <section className="rounded-lg border p-5" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold">
              All Topics in Your {hub.name} Binder{' '}
              <span className="ml-1 rounded border px-1.5 py-0.5 text-[11px] font-normal" style={{ borderColor: 'var(--hairline)' }}>
                {safeArray(hub.topicWeights).length}
              </span>
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
              Complete topic index from your uploaded school binder photos & returned tests.
            </p>
          </div>
        </div>
        <ul className="mt-3 space-y-2 text-sm">
          {safeArray(hub.topicWeights).map((topic, topicIndex) => (
            <li key={topic.topic} className="flex items-center justify-between gap-2 border-t pt-2" style={{ borderColor: 'var(--hairline)' }}>
              <span>
                {String(topicIndex + 1).padStart(2, '0')}　{topic.topic}
              </span>
              <span className="rounded border px-2 py-0.5 text-[11px]" style={{ borderColor: 'var(--hairline)', color: 'var(--green-ok)' }}>
                In Hefter
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--secondary)' }}>
          <span>
            {safeArray(hub.sources).length} grounded sources linked · {cards.length} flashcard{cards.length === 1 ? '' : 's'}
          </span>
          <div className="flex gap-2">
            <button type="button" className="rounded border px-2 py-1" style={{ borderColor: 'var(--hairline)', color: 'var(--ink)' }}>
              Inspect First Source
            </button>
            <button type="button" className="rounded border px-2 py-1" style={{ borderColor: 'var(--hairline)', color: 'var(--ink)' }} onClick={() => onOpenPredictor?.()}>
              Open LEK Predictor
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-lg border p-5" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">Grounded Notes Coach · Ask Your {hub.name} Sources</p>
          <span className="text-[10px]" style={{ color: 'var(--secondary)' }}>
            Locked to {safeArray(hub.sources).length} uploaded source{safeArray(hub.sources).length === 1 ? '' : 's'}
          </span>
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const ask = coachAsk.trim();
            if (!ask) return;
            const excerpt = firstSource?.excerpt ?? hub.unitTitle;
            setCoachReply(`${excerpt} Citation: ${firstSource?.citation ?? '[notes]'}.`);
          }}
        >
          <input
            value={coachAsk}
            onChange={(event) => setCoachAsk(event.target.value)}
            placeholder="Ask about a Fachbegriff, rule, or tricky trap from your uploaded worksheets…"
            className="min-h-11 flex-1 rounded border px-3 text-sm"
            style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}
          />
          <button type="submit" className="min-h-11 rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
            Ask Notes
          </button>
        </form>
        {coachReply && <p className="mt-3 text-sm">{coachReply}</p>}
      </section>
    </div>
  );
}
