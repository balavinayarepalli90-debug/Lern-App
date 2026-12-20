import { useState } from 'react';
import type { UnderlineSpan } from '../../types/chat';
import { splitTextWithSpans } from '../../lib/spanValidator';
import { ReasonPopover } from './ReasonPopover';

const KIND_ARIA: Record<UnderlineSpan['kind'], string> = {
  key_term: 'Key term',
  must_know: 'Must-know exam point',
  mistake: 'Mistake to correct',
  correct: 'Correct concept',
};

export function UnderlinedText({
  text,
  spans,
  onSaveFlashcard,
}: {
  text: string;
  spans: UnderlineSpan[];
  onSaveFlashcard: (span: UnderlineSpan) => void;
}) {
  const [open, setOpen] = useState<UnderlineSpan | null>(null);
  const tokens = splitTextWithSpans(text, spans);

  return (
    <>
      <span>
        {tokens.map((token, index) => {
          if (token.type === 'text' || !token.span) return <span key={`t-${index}`}>{token.text}</span>;
          const span = token.span;
          return (
            <button
              key={span.id}
              type="button"
              className="lh-span"
              data-kind={span.kind}
              aria-expanded={open?.id === span.id}
              aria-label={`${span.text} — ${KIND_ARIA[span.kind]}. Open explanation.`}
              onClick={() => setOpen(span)}
              onFocus={() => setOpen(span)}
            >
              {token.text}
            </button>
          );
        })}
      </span>
      {open && (
        <ReasonPopover
          span={open}
          onClose={() => setOpen(null)}
          onSaveFlashcard={(span) => {
            onSaveFlashcard(span);
            setOpen(null);
          }}
        />
      )}
    </>
  );
}
