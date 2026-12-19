export function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <p className="muted mb-2 text-[12px]" aria-label={`Step ${current} of ${total}`}>
      Step {current} of {total}{" "}
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="ml-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: i < current ? "var(--ink)" : "var(--hairline)" }} />
      ))}
    </p>
  );
}
