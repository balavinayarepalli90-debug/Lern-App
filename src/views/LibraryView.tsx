import type { ToolId } from '../types';
import { LH_KEYS, readVersioned } from '../lib/lhStorage';

export function LibraryView({ onGo }: { onGo: (tool: ToolId) => void }) {
  const notes = readVersioned<string[]>(LH_KEYS.notes, []);
  const cards = readVersioned<Array<{ front: string }>>(LH_KEYS.flashcards, []);
  return (
    <div className="mx-auto max-w-xl space-y-3 py-4">
      <h1 className="font-brand text-2xl">Library</h1>
      <p className="text-sm" style={{ color: 'var(--secondary)' }}>
        Sources, saved Spickzettel notes, and local progress. Nothing is published.
      </p>
      <p className="text-sm">
        {notes.length} notes · {cards.length} flashcards
      </p>
      {(
        [
          ['flow', 'Daily Flow & A4'],
          ['dna', 'Teacher DNA'],
          ['home', 'Classic home'],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          className="min-h-11 w-full rounded border px-4 text-left"
          style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
          onClick={() => onGo(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
