export function ContradictionCard({
  teacherLine,
  fillInLine,
  onKeep,
  onRemove,
}: {
  teacherLine: string;
  fillInLine: string;
  onKeep: () => void;
  onRemove: () => void;
}) {
  return (
    <article className="paper-card mb-3 p-4">
      <p className="text-[12px] uppercase tracking-wide muted">Contradiction</p>
      <p className="mt-2 text-sm">Teacher sheet wins by default.</p>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <p className="rounded-md border p-2 text-sm" style={{ borderColor: "var(--hairline)" }}>
          {teacherLine}
        </p>
        <p className="rounded-md border p-2 text-sm" style={{ borderColor: "var(--hairline)" }}>
          {fillInLine}
        </p>
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" className="tap rounded-md border px-3" style={{ borderColor: "var(--hairline)" }} onClick={onKeep}>
          Keep as background
        </button>
        <button type="button" className="tap rounded-md border px-3" style={{ borderColor: "var(--hairline)" }} onClick={onRemove}>
          Remove fill-in
        </button>
      </div>
    </article>
  );
}
