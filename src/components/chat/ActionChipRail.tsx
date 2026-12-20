const CHIPS = ['Scan', 'Quiz', 'Exam prep', 'Practice test', 'Summarize', 'Flashcards', 'Spickzettel'] as const;

export function ActionChipRail({ onChip }: { onChip: (label: (typeof CHIPS)[number]) => void }) {
  return (
    <div className="action-chip-rail no-print flex gap-2 overflow-x-auto pb-2" style={{ scrollSnapType: 'x proximity' }}>
      {CHIPS.map((chip) => (
        <button
          key={chip}
          type="button"
          className="min-h-11 shrink-0 rounded-full border px-3 text-xs font-semibold"
          style={{ borderColor: 'var(--hairline)', scrollSnapAlign: 'start', background: 'var(--card)' }}
          onClick={() => onChip(chip)}
        >
          {chip}
        </button>
      ))}
    </div>
  );
}
