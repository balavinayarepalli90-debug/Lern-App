export function SetupStrip({
  done,
  total,
  onOpen,
  onDismiss,
  onAdd,
}: {
  done: number;
  total: number;
  onOpen: () => void;
  onDismiss: () => void;
  onAdd: () => void;
}) {
  if (done >= total) return null;
  return (
    <div className="no-print mb-2 flex items-center gap-2">
      <button
        type="button"
        className="flex min-h-11 flex-1 items-center justify-between rounded-full border px-4 text-left text-sm"
        style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}
        onClick={onOpen}
      >
        <span>
          Finish your schedule ({done}/{total})
          <span className="ml-2 text-xs" style={{ color: 'var(--secondary)' }}>
            {total - done} quick things left
          </span>
        </span>
        <span>›</span>
      </button>
      <button type="button" className="min-h-11 min-w-11 rounded-full border" style={{ borderColor: 'var(--hairline)' }} aria-label="Dismiss setup" onClick={onDismiss}>
        ×
      </button>
      <button type="button" className="min-h-11 min-w-11 rounded-full" style={{ background: 'var(--ink)', color: 'var(--bg)' }} aria-label="Add task" onClick={onAdd}>
        +
      </button>
    </div>
  );
}
