export function RecapStrip({ onOpen }: { onOpen: () => void }) {
  return (
    <div
      className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border px-3 py-2"
      style={{ borderColor: 'var(--hairline)', background: 'var(--card)', borderLeft: '3.5px solid var(--red-pen)' }}
    >
      <p className="text-sm">That's a lot to learn</p>
      <button
        type="button"
        className="min-h-11 rounded border px-3 text-sm"
        style={{ borderColor: 'var(--ink)' }}
        onClick={onOpen}
      >
        Spickzettel
      </button>
    </div>
  );
}
