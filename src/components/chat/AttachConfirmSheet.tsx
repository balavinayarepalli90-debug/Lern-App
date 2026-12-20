import { useState } from 'react';

type AttachKind = 'ocr' | 'pdf' | 'voice';

export function AttachConfirmSheet({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: (text: string) => void;
}) {
  const [kind, setKind] = useState<AttachKind | null>(null);
  const [draft, setDraft] = useState('');

  const start = (next: AttachKind) => {
    setKind(next);
    if (next === 'ocr') setDraft('Board photo: Zellatmung needs oxygen in the mitochondria.');
    if (next === 'pdf') setDraft('Teacher Source · p. 42: Cells break down glucose using oxygen.');
    if (next === 'voice') setDraft('Explain the Zellatmung');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button type="button" className="absolute inset-0 bg-black/30" aria-label="Close attach" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="relative w-full max-w-md rounded-[8px] border p-4" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
        <h2 className="font-brand text-lg">Attach</h2>
        {!kind && (
          <div className="mt-3 grid gap-2">
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => start('ocr')}>
              Photo OCR
            </button>
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => start('pdf')}>
              PDF attach
            </button>
            <button type="button" className="min-h-11 rounded border px-3 text-left text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => start('voice')}>
              Voice transcript
            </button>
          </div>
        )}
        {kind && (
          <div className="mt-3">
            <p className="text-sm">Confirm the extracted text before it enters the composer.</p>
            <textarea className="mt-2 min-h-24 w-full rounded border p-2 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <div className="mt-3 flex gap-2">
              <button type="button" className="min-h-11 rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }} onClick={() => onConfirm(draft)}>
                Use text
              </button>
              <button type="button" className="min-h-11 px-3 text-sm" onClick={onClose}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
