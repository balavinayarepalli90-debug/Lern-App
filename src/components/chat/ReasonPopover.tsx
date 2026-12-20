import { useEffect, useRef } from 'react';
import type { UnderlineSpan } from '../../types/chat';

const KIND_LABEL: Record<UnderlineSpan['kind'], string> = {
  key_term: 'Key term',
  must_know: 'Must-know',
  mistake: 'Mistake',
  correct: 'Correct',
};

export function ReasonPopover({
  span,
  onClose,
  onSaveFlashcard,
}: {
  span: UnderlineSpan;
  onClose: () => void;
  onSaveFlashcard: (span: UnderlineSpan) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const sheet = typeof window !== 'undefined' && window.innerWidth < 640;

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <button type="button" className="absolute inset-0 bg-black/20" aria-label="Close explanation" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reason-title"
        className={`absolute border p-4 shadow-paper ${sheet ? 'inset-x-0 bottom-0 rounded-t-2xl' : 'left-1/2 top-24 w-[min(300px,calc(100%-24px))] -translate-x-1/2 rounded-[8px]'}`}
        style={{ background: 'var(--card)', borderColor: 'var(--hairline)', color: 'var(--ink)' }}
      >
        <div className="flex items-start justify-between gap-2">
          <p id="reason-title" className="text-xs font-semibold uppercase tracking-wide">
            {KIND_LABEL[span.kind]} · {span.text}
          </p>
          <button ref={closeRef} type="button" className="min-h-11 min-w-11" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <p className="mt-2 text-sm leading-6">Why underlined: {span.reason}</p>
        {span.echoNote && (
          <p className="mt-2 text-sm" style={{ color: 'var(--secondary)' }}>
            StudentEcho: {span.echoNote}
          </p>
        )}
        {span.citation && (
          <p className="mt-2 text-xs" style={{ color: 'var(--secondary)' }}>
            {span.citation.label}
          </p>
        )}
        <button
          type="button"
          className="mt-3 min-h-11 rounded border px-3 text-sm"
          style={{ borderColor: 'var(--hairline)' }}
          onClick={() => onSaveFlashcard(span)}
        >
          + Save to Flashcards
        </button>
      </div>
    </div>
  );
}
