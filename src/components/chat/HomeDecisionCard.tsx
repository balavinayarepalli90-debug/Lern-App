import type { HomeDecision } from '../../lib/homeDecision';

export function HomeDecisionCard({
  decision,
  onPrimary,
  onSkip,
}: {
  decision: HomeDecision;
  onPrimary: () => void;
  onSkip: () => void;
}) {
  return (
    <section className="mx-auto mt-10 w-full max-w-md rounded-[8px] border p-5" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
      <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
        {decision.eyebrow}
      </p>
      <h2 className="mt-2 font-brand text-xl">{decision.title}</h2>
      <p className="mt-2 text-sm" style={{ color: 'var(--secondary)' }}>
        {decision.detail}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="min-h-11 rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }} onClick={onPrimary}>
          {decision.primaryLabel}
        </button>
        <button type="button" className="min-h-11 px-3 text-sm underline" onClick={onSkip}>
          {decision.secondaryLabel}
        </button>
      </div>
    </section>
  );
}
