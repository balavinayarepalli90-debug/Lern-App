import { useEffect, useMemo, useState } from 'react';
import type { Flashcard, Mastery, SubjectHub } from '../types';
import { HOOKE_DEMO_RAW, HOOKE_DEMO_SPANS } from '../data/f102Demo';
import { buildCleanShare } from '../lib/cleanShare';
import { formatOpenBossCards } from '../lib/formatters';
import { normalizeWorkspace, safeArray } from '../lib/safeArray';
import { validateSpans } from '../lib/spanValidator';
import { readJson, writeJson } from '../lib/storage';

const MASTERY_ORDER: Mastery[] = ['new', 'shaky', 'solid', 'examReady'];
const MASTERY_LABEL: Record<Mastery, string> = {
  new: 'New',
  shaky: 'Shaky',
  solid: 'Solid',
  examReady: 'Exam-Ready',
};

function daysUntil(iso: string): number {
  const target = new Date(`${iso}T12:00:00`);
  const now = new Date();
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

export function StudyWorkspaceView({
  hub,
  bilingual,
  examMode = false,
}: {
  hub: SubjectHub;
  bilingual: boolean;
  examMode?: boolean;
}) {
  const workspace = useMemo(() => normalizeWorkspace(hub, hub.sillyErrorDrill), [hub]);
  const cards = workspace.cards;
  const storageKey = `lernheft_mastery_v1_${hub.id}`;

  const [mastery, setMastery] = useState<Record<string, Mastery>>({});
  const [index, setIndex] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const tutor = useMemo(() => validateSpans(HOOKE_DEMO_RAW, HOOKE_DEMO_SPANS), []);
  const share = useMemo(
    () =>
      buildCleanShare({
        id: 'demo-turn',
        title: 'Hooke worksheet recap',
        date: 'demo-day',
        answer: 'Convert cm to m before D = F / s, then attach the unit.',
        laterMessages: ['later private note'],
        points: 19,
        note: 2,
        redPen: ['Missing Unit'],
        teacherDna: ['Antwortsatz'],
        studentName: '<student>',
        school: '<school>',
        drivePath: '/Lernheft_Backups/<class>/',
      }),
    [],
  );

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
      if (event.key.toLowerCase() === 'h' && !examMode) {
        setHintLevel((value) => value + 1);
      }
      if (event.key === ' ' && !examMode) {
        event.preventDefault();
        setShowSolution((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cards.length, examMode]);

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

  return (
    <div className="space-y-4" data-testid="study-workspace">
      {lekDays >= 0 && lekDays <= 3 && (
        <div className="rounded border border-[#E6E3DC] bg-white px-4 py-3 text-sm dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#C62828]">Night-Before Survival Mode</p>
          <p>
            LEK in {lekDays} day{lekDays === 1 ? '' : 's'} ({hub.lekDate}). Filter stays on shaky cards and the
            Spickzettel.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="mastery-counts">
        {MASTERY_ORDER.map((key) => (
          <div key={key} className="rounded border border-[#E6E3DC] bg-white p-3 text-center dark:border-[#33302A] dark:bg-[#1F1E1B]">
            <p className="text-2xl font-semibold tabular-nums">{counts[key]}</p>
            <p className="text-xs uppercase tracking-wide text-[#57534C] dark:text-[#A39E93]">{MASTERY_LABEL[key]}</p>
          </div>
        ))}
      </div>

      {cards.length === 0 || !active ? (
        <div className="rounded border border-[#E6E3DC] bg-white p-6 dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">Empty notebook</p>
          <h2 className="mt-1 text-lg font-semibold">No flashcards yet for {hub.name}.</h2>
          <p className="mt-2 text-sm text-[#57534C] dark:text-[#A39E93]">
            Add your {hub.name} worksheet or board photo to generate flashcards.
          </p>
        </div>
      ) : (
        <article className="rounded border border-[#E6E3DC] bg-white p-5 shadow-paper dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
            Card {index + 1} / {cards.length} · {active.citation}
          </p>
          <h2 className="mt-2 text-xl font-semibold leading-snug">
            {bilingual ? active.prompt : active.promptDe}
          </h2>
          {bilingual && <p className="mt-2 text-sm text-[#57534C]">{active.promptDe}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            {safeArray(active.keywords).map((word) => (
              <span key={word} className="rounded border border-[#E6E3DC] px-2 py-1 text-xs dark:border-[#33302A]">
                {word}
              </span>
            ))}
          </div>

          <div className="mt-4 space-y-2">
            {safeArray(active.hints)
              .slice(0, hintLevel)
              .map((hint) => (
                <div key={hint.title} className="rounded bg-[#F7F6F2] p-3 text-sm dark:bg-[#161513]">
                  <p className="text-xs font-semibold uppercase tracking-wide">{hint.title}</p>
                  <p className="mt-1">{hint.body}</p>
                </div>
              ))}
          </div>

          {showSolution && (
            <div className="mt-4 rounded border border-[#C62828]/30 p-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#C62828]">Solution</p>
              <p className="mt-1">{bilingual ? active.solution : active.solutionDe}</p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="min-h-11 rounded border border-[#E6E3DC] px-3 text-sm dark:border-[#33302A]" onClick={() => setHintLevel((value) => Math.min(safeArray(active.hints).length, value + 1))}>
              Next hint (H)
            </button>
            <button type="button" data-testid="show-solution" className="min-h-11 rounded border border-[#E6E3DC] px-3 text-sm dark:border-[#33302A]" onClick={() => setShowSolution((value) => !value)} disabled={examMode}>
              {showSolution ? 'Hide Solution' : 'Show Solution'}
            </button>
            <button
              type="button"
              className="min-h-11 rounded border border-[#E6E3DC] px-3 text-sm dark:border-[#33302A]"
              onClick={() => {
                setIndex((value) => (value + 1) % cards.length);
                setHintLevel(0);
                setShowSolution(false);
              }}
            >
              Next card (N)
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {MASTERY_ORDER.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => rate(active, key)}
                className={`min-h-11 rounded px-3 text-sm ${
                  (mastery[active.id] ?? active.mastery) === key
                    ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                    : 'border border-[#E6E3DC] dark:border-[#33302A]'
                }`}
              >
                Rate {MASTERY_LABEL[key]}
              </button>
            ))}
          </div>
        </article>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded border border-[#E6E3DC] bg-white p-4 dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">Quick drill</p>
          <h3 className="mt-1 font-semibold">{workspace.sillyErrorDrill.title}</h3>
          <p className="text-sm text-[#57534C] dark:text-[#A39E93]">{workspace.sillyErrorDrill.subtitle}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
            {safeArray(workspace.sillyErrorDrill.items).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="rounded border border-[#E6E3DC] bg-white p-4 dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">Weak Spots</p>
          <p className="mt-1 text-sm">{formatOpenBossCards(openBoss)}</p>
          <ul className="mt-3 space-y-2 text-sm">
            {safeArray(workspace.weakSpots).map((spot) => (
              <li key={spot.id} className="border-t border-[#E6E3DC] pt-2 dark:border-[#33302A]">
                <span className="font-medium">{spot.title}</span>
                <span className="text-[#57534C]"> — {spot.open ? 'open' : 'cleared'}. {spot.reason}</span>
              </li>
            ))}
            {workspace.weakSpots.length === 0 && <li>No Mistake Boss cards in this notebook yet.</li>}
          </ul>
        </section>
      </div>

      {!examMode && (
        <section className="rounded border border-[#E6E3DC] bg-white p-4 dark:border-[#33302A] dark:bg-[#1F1E1B]" data-testid="f102-demo">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">Tutor marks</p>
          <p className="mt-2 text-sm">
            {tutor.spans.map((span, index) => (
              <span key={`${span.kind}-${index}`} className={span.kind === 'plain' ? undefined : `underline-${span.kind}`} title={span.reason}>
                {span.text}
              </span>
            ))}
          </p>
          <div className="print-world mt-3 rounded border border-[#E6E3DC] bg-[#F7F6F2] p-3 text-sm" data-testid="must-know-recap">
            Must-Know Recap: convert cm to m and attach unit N.
          </div>
          <button type="button" className="mt-3 min-h-11 rounded border border-[#E6E3DC] px-3 text-sm dark:border-[#33302A]" onClick={() => setShareOpen(true)}>
            Clean Study Share
          </button>
          {shareOpen && (
            <div className="mt-3 rounded border border-[#E6E3DC] p-3 text-sm" data-testid="share-preview">
              <p className="font-semibold">{share.title}</p>
              <p>{share.answer}</p>
              <p className="text-[#57534C]">{share.privacyNotice}</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
