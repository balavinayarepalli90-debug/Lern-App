export function MustKnowRecap({
  lines,
  onSpickzettel,
  onQuiz,
}: {
  lines: string[];
  onSpickzettel: () => void;
  onQuiz: () => void;
}) {
  if (lines.length === 0) return null;
  return (
    <section className="paper-card print-sheet mt-4 p-4">
      <h3 className="world-a-heading">Must-know</h3>
      <ul className="mt-2 space-y-1">
        {lines.map((line) => (
          <li key={line} className="underline-must_know">
            {line}
          </li>
        ))}
      </ul>
      <p className="muted mt-2 text-[12px]">Built verbatim from stored spans (no rewrite).</p>
      <div className="no-print mt-3 flex flex-wrap gap-2">
        <button type="button" className="tap rounded-md border px-3" style={{ borderColor: "var(--hairline)" }} onClick={onSpickzettel}>
          Add these to Spickzettel
        </button>
        <button type="button" className="tap rounded-md border px-3" style={{ borderColor: "var(--hairline)" }} onClick={onQuiz}>
          Quiz me
        </button>
      </div>
    </section>
  );
}
