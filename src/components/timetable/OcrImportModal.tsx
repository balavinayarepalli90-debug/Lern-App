import { useState } from 'react';
import { DEMO_SLOTS } from '../../data/demoFixtures';
import type { OcrDraftSlot, TimetableSlot } from '../../types/timetable';

export function OcrImportModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: (slots: TimetableSlot[]) => void;
}) {
  const [drafts, setDrafts] = useState<OcrDraftSlot[] | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/30" aria-label="Close import" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="relative w-full max-w-lg rounded-[8px] border p-4" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
        <h2 className="font-brand text-lg">Import timetable photo</h2>
        <p className="mt-2 text-sm">OCR never writes to the grid until you confirm.</p>
        {!drafts && (
          <button
            type="button"
            className="mt-3 min-h-11 rounded border px-3 text-sm"
            onClick={() =>
              setDrafts(
                DEMO_SLOTS.slice(0, 4).map((slot, index) => ({
                  ...slot,
                  id: `ocr-${slot.id}`,
                  confidence: index === 1 ? 0.62 : 0.91,
                  warning: index === 1 ? 'Low-confidence room' : undefined,
                })),
              )
            }
          >
            Choose photo
          </button>
        )}
        {drafts && (
          <table className="mt-3 w-full text-left text-xs">
            <thead>
              <tr>
                <th>Subject</th>
                <th>Room</th>
                <th>Teacher</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {drafts.map((slot) => (
                <tr key={slot.id}>
                  <td>{slot.subject}</td>
                  <td>{slot.room}</td>
                  <td>{slot.teacherCode}</td>
                  <td>{slot.warning ?? `${Math.round(slot.confidence * 100)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="mt-4 flex gap-2">
          {drafts && (
            <button type="button" className="min-h-11 rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }} onClick={() => onConfirm(drafts)}>
              Confirm & Replace
            </button>
          )}
          <button type="button" className="min-h-11 px-3 text-sm" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
