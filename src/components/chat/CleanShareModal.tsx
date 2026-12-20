import { useEffect, useState } from 'react';
import type { ChatThread, ShareSnapshot } from '../../types/chat';
import { buildShareSnapshot, redactThread } from '../../lib/shareRedactor';

export function CleanShareModal({
  thread,
  onClose,
}: {
  thread: ChatThread;
  onClose: () => void;
}) {
  const cutoff = thread.messages.at(-1)?.id ?? '';
  const redacted = redactThread(thread, { cutoffMessageId: cutoff, hideRooms: true, hideTeachers: true });
  const [snapshot, setSnapshot] = useState<ShareSnapshot | null>(null);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/30" aria-label="Close share" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="share-title" className="relative w-full max-w-md rounded-[8px] border p-4" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
        <div className="flex items-center justify-between">
          <h2 id="share-title" className="font-brand text-xl">
            Share link to chat
          </h2>
          <button type="button" className="min-h-11 min-w-11" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <p className="mt-3 rounded border px-3 py-2 text-sm" style={{ borderColor: 'var(--hairline)' }}>
          Messages sent or received after sharing this link won't be shared.
        </p>
        <article className="mt-3 max-h-40 overflow-auto rounded border p-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
          <p className="font-semibold">{thread.title}</p>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-xs">{redacted.previewText}</pre>
        </article>
        <p className="mt-2 text-xs" style={{ color: 'var(--secondary)' }}>
          Snapshot date: {new Date().toLocaleDateString('en-GB')} · Expires in 30 days
        </p>
        <ul className="mt-2 list-disc pl-5 text-xs" style={{ color: 'var(--secondary)' }}>
          {(redacted.redactedFields.length ? redacted.redactedFields : ['personal identifiers', 'grades']).map((field) => (
            <li key={field}>Stripped: {field}</li>
          ))}
        </ul>
        <button
          type="button"
          className="mt-4 min-h-11 w-full rounded text-sm"
          style={{ background: 'var(--ink)', color: 'var(--bg)' }}
          onClick={async () => {
            const next = await buildShareSnapshot(thread, cutoff);
            setSnapshot(next);
            await navigator.clipboard.writeText(`${next.snapshotId} · ${next.sha256.slice(0, 16)}`);
            setShared(true);
          }}
        >
          {shared ? 'Share link copied' : 'Share Link'}
        </button>
        {snapshot && (
          <p className="mt-2 font-mono text-[11px]" style={{ color: 'var(--secondary)' }}>
            {snapshot.snapshotId}
          </p>
        )}
      </div>
    </div>
  );
}
