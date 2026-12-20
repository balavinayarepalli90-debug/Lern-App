import { Mic, Plus, Send, Square } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { StreamState } from '../../types/chat';

export function ChatComposer({
  value,
  onChange,
  onSend,
  onStop,
  streamState,
  onAttach,
  onMic,
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  streamState: StreamState;
  onAttach: () => void;
  onMic: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [value]);

  const streaming = streamState === 'streaming';

  return (
    <div className="composer-bar no-print flex items-end gap-2 rounded-[26px] border px-2 py-1" style={{ borderColor: 'var(--ink)', background: 'var(--card)', minHeight: 52 }}>
      <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center" aria-label="Add attachment" onClick={onAttach}>
        <Plus size={18} />
      </button>
      <textarea
        ref={ref}
        rows={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Ask Tutor or attach a worksheet photo..."
        className="max-h-[120px] min-h-11 flex-1 resize-none bg-transparent py-2 text-sm outline-none"
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            if (!streaming) onSend();
          }
        }}
      />
      {streaming ? (
        <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full" style={{ background: 'var(--ink)', color: 'var(--bg)' }} aria-label="Stop" onClick={onStop}>
          <Square size={14} />
        </button>
      ) : value.trim() ? (
        <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center" aria-label="Send" onClick={onSend}>
          <Send size={18} />
        </button>
      ) : (
        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center"
          aria-label="Record voice transcript"
          onClick={onMic}
        >
          <Mic size={18} />
        </button>
      )}
    </div>
  );
}
