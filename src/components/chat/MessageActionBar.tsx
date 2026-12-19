import { useState } from 'react';
import type { ChatMessage } from '../../types/chat';

export function MessageActionBar({
  message,
  onFeedback,
  onAddNotes,
  onShare,
}: {
  message: ChatMessage;
  onFeedback: (value: 'up' | 'down') => void;
  onAddNotes: () => void;
  onShare: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [more, setMore] = useState(false);

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          className="min-h-11 rounded px-3 text-sm"
          onClick={async () => {
            await navigator.clipboard.writeText(message.rawText);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button type="button" className="min-h-11 rounded px-3 text-sm" aria-pressed={message.feedback === 'up'} onClick={() => onFeedback('up')}>
          Helpful
        </button>
        <button type="button" className="min-h-11 rounded px-3 text-sm" aria-pressed={message.feedback === 'down'} onClick={() => onFeedback('down')}>
          Not helpful
        </button>
        <button type="button" className="min-h-11 rounded px-3 text-sm" onClick={onAddNotes}>
          Add to Notes
        </button>
        <div className="relative">
          <button type="button" className="min-h-11 min-w-11 rounded px-3 text-sm" aria-haspopup="menu" onClick={() => setMore((value) => !value)}>
            More
          </button>
          {more && (
            <div role="menu" className="absolute right-0 z-20 mt-1 w-40 rounded border p-1" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
              <button type="button" role="menuitem" className="min-h-11 w-full px-3 text-left text-sm" onClick={() => { setMore(false); onShare(); }}>
                Share
              </button>
            </div>
          )}
        </div>
      </div>
      <p className="mt-1 text-[11px]" style={{ color: 'var(--secondary)' }}>
        AI can make mistakes — verify important formulas with your teacher source.
      </p>
    </div>
  );
}
