export function SetupStrip({
  remaining,
  onDismiss,
}: {
  remaining: number;
  onDismiss: () => void;
}) {
  if (remaining <= 0) return null;
  return (
    <div className="mb-4 flex items-center justify-between rounded-md border px-3 py-2 text-sm" style={{ borderColor: "var(--hairline)" }}>
      <span>Setup · {remaining} left (alias, timetable, returned test)</span>
      <button type="button" className="underline" onClick={onDismiss}>
        Dismiss for today
      </button>
    </div>
  );
}
