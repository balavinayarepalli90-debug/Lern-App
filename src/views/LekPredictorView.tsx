import { useState } from 'react';
import type { PredictorItem, SubjectHub } from '../types';
import { safeArray } from '../lib/safeArray';

type Tab = 'predictions' | 'traps' | 'weights' | 'drills';

function Tier({
  title,
  count,
  items,
}: {
  title: string;
  count: number;
  items: PredictorItem[];
}) {
  const list = safeArray(items);
  return (
    <section className="rounded border border-[#E6E3DC] bg-white p-4 dark:border-[#33302A] dark:bg-[#1F1E1B]">
      <h3 className="font-semibold">
        {title} ({count})
      </h3>
      {list.length === 0 ? (
        <p className="mt-2 text-sm text-[#57534C] dark:text-[#A39E93]">
          Thin notebook — add another worksheet or review Source Gaps to populate this tier.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {list.map((item) => (
            <li key={item.title} className="border-t border-[#E6E3DC] pt-3 text-sm dark:border-[#33302A]">
              <p className="font-medium">{item.title}</p>
              <p className="mt-1 text-[#57534C] dark:text-[#A39E93]">{item.reason}</p>
              <p className="mt-1 text-xs">{item.citation}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function LekPredictorView({ hub }: { hub: SubjectHub }) {
  const [tab, setTab] = useState<Tab>('predictions');
  const high = safeArray(hub.highLikelihood);
  const medium = safeArray(hub.mediumLikelihood);
  const wild = safeArray(hub.wildcard);
  const traps = safeArray(hub.traps);
  const weights = safeArray(hub.topicWeights);
  const drills = safeArray(hub.drills);
  const teacherCards = 2;

  const tabs: { id: Tab; label: string }[] = [
    { id: 'predictions', label: `Predictions (${high.length + medium.length + wild.length})` },
    { id: 'traps', label: `Traps (${traps.length})` },
    { id: 'weights', label: 'Weights' },
    { id: 'drills', label: `Drills (${drills.length})` },
  ];

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">
          {teacherCards === 2 ? 'PRO FACH EINE REGEL' : 'EIN SATZ ÜBER JEDEM FACH'}
        </p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <article className="rounded border border-[#E6E3DC] bg-white p-4 text-sm dark:border-[#33302A] dark:bg-[#1F1E1B]">
            <p className="text-xs uppercase tracking-wide">Teacher pattern</p>
            <p className="mt-1 font-medium">Mark the required last part.</p>
            <p className="mt-2 text-[#57534C] dark:text-[#A39E93]">
              {safeArray(hub.teacherHabits)[0] ?? 'Returned papers decide the curve.'}
            </p>
          </article>
          <article className="rounded border border-[#E6E3DC] bg-white p-4 text-sm dark:border-[#33302A] dark:bg-[#1F1E1B]">
            <p className="text-xs uppercase tracking-wide">Honesty rule</p>
            <p className="mt-1 font-medium">No fake percentages.</p>
            <p className="mt-2 text-[#57534C] dark:text-[#A39E93]">
              Each card carries a one-line reason and a citation from this notebook.
            </p>
          </article>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-11 rounded px-3 text-sm ${
              tab === item.id
                ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                : 'border border-[#E6E3DC] dark:border-[#33302A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'predictions' && (
        <div className="grid gap-3 lg:grid-cols-3">
          <Tier title="High" count={high.length} items={high} />
          <Tier title="Medium" count={medium.length} items={medium} />
          <Tier title="Wildcard" count={wild.length} items={wild} />
        </div>
      )}

      {tab === 'traps' && (
        <section className="rounded border border-[#E6E3DC] bg-white p-4 dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <h3 className="font-semibold">Classic Trap Alert ({traps.length} Teacher Twists)</h3>
          <ul className="mt-3 space-y-3">
            {traps.map((trap) => (
              <li key={trap.title} className="border-t border-[#E6E3DC] pt-3 text-sm dark:border-[#33302A]">
                <p className="font-medium">{trap.title}</p>
                <p className="text-[#57534C] dark:text-[#A39E93]">{trap.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'weights' && (
        <table className="w-full border-collapse bg-white text-sm dark:bg-[#1F1E1B]">
          <thead>
            <tr className="border-b border-[#E6E3DC] text-left dark:border-[#33302A]">
              <th className="p-2">Topic</th>
              <th className="p-2">Weight</th>
              <th className="p-2">Reason</th>
            </tr>
          </thead>
          <tbody>
            {weights.map((row) => (
              <tr key={row.topic} className="border-b border-[#E6E3DC] dark:border-[#33302A]">
                <td className="p-2">{row.topic}</td>
                <td className="p-2">{row.weight}</td>
                <td className="p-2 text-[#57534C] dark:text-[#A39E93]">{row.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === 'drills' && (
        <ul className="space-y-2">
          {drills.map((drill) => (
            <li key={drill.title} className="rounded border border-[#E6E3DC] bg-white p-4 text-sm dark:border-[#33302A] dark:bg-[#1F1E1B]">
              <p className="font-medium">{drill.title}</p>
              <p className="text-[#57534C] dark:text-[#A39E93]">{drill.focus}</p>
              <button type="button" className="mt-2 min-h-11 text-left text-sm underline">
                Log HW Struggle
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
