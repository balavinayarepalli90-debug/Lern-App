import type { StudentEcho } from '../../types/chat';

export function UnderlineLegend({ compact, onToggle }: { compact: boolean; onToggle: () => void }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--secondary)' }}>
      <button type="button" className="min-h-11 underline" onClick={onToggle}>
        {compact ? 'Show legend' : 'Hide legend'}
      </button>
      {!compact && (
        <p>
          <span className="lh-span" data-kind="key_term">
            Term
          </span>
          {' · '}
          <span className="lh-span" data-kind="must_know">
            Must-know
          </span>
          {' · '}
          <span className="lh-span" data-kind="mistake">
            Mistake
          </span>
          {' · '}
          <span className="lh-span" data-kind="correct">
            Correct
          </span>
        </p>
      )}
    </div>
  );
}

export function StudentEchoCard({ echo }: { echo: StudentEcho }) {
  return (
    <aside className="mt-3 rounded-[8px] border p-3 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
      <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
        StudentEcho · your last message
      </p>
      <p className="mt-2 italic">“{echo.quotedExcerpt}”</p>
      <p className="mt-2">
        {echo.correctCount} correct · {echo.mistakeCount} traps
        {echo.missingNote ? ` · ${echo.missingNote}` : ''}
      </p>
    </aside>
  );
}
