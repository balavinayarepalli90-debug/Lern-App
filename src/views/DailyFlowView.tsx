import { useMemo, useState } from 'react';
import type { SubjectHub } from '../types';
import { SUBJECTS } from '../data/catalog';
import { formatProfileCountLabel } from '../lib/formatters';
import { safeArray } from '../lib/safeArray';

type Tab = 'flow' | 'spick' | 'map' | 'drive';

const HABITS = [
  'Write the last required part before you hand in.',
  'Use the lesson word, not the sentence from home.',
  'Keep the small cash register: unit, sign, rounding, for/since, spelling, comma, exact number.',
];

export function DailyFlowView({ hub }: { hub: SubjectHub }) {
  const [tab, setTab] = useState<Tab>('flow');
  const profileLabel = useMemo(() => formatProfileCountLabel(SUBJECTS.length), []);

  return (
    <div className="space-y-4">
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
            className={`min-h-11 rounded px-3 text-sm ${
              tab === id
                ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                : 'border border-[#E6E3DC] dark:border-[#33302A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'flow' && (
        <section className="rounded border border-[#E6E3DC] bg-white p-5 dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <p className="text-xs font-semibold uppercase tracking-wide">Top 3 Habits</p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
            {HABITS.map((habit) => (
              <li key={habit}>{habit}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-[#57534C]">
            Focus block for {hub.name}: 15 min warm-up, 30 min drill, 15 min review. Use the Focus chip in the header
            (also inside the phone menu).
          </p>
        </section>
      )}

      {tab === 'spick' && (
        <section className="exam-sheet rounded border border-[#1C1B19] bg-[#F7F6F2] p-5">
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
        <section className="rounded border border-[#E6E3DC] bg-white p-5 text-sm dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <p>Archive of Probe-LEK papers stays on this device. No cloud grade book is attached yet.</p>
        </section>
      )}

      {tab === 'drive' && (
        <section className="rounded border border-[#E6E3DC] bg-white p-5 dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">/Lernheft_Backups/Demo_Workspace/</p>
            <span className="rounded border border-[#E6E3DC] px-2 py-0.5 text-xs uppercase tracking-wide dark:border-[#33302A]">
              Sample data
            </span>
          </div>
          <p className="mt-3 text-sm text-[#57534C] dark:text-[#A39E93]">
            These files are demo backups until live Drive OAuth sync is connected. Nothing is uploaded from this
            preview.
          </p>
        </section>
      )}
    </div>
  );
}
