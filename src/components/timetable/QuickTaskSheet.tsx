import { useState } from 'react';
import type { SubjectCode } from '../../types/chat';
import { subjectByCode } from '../../data/subjects';

export function QuickTaskSheet({
  subject,
  slotId,
  onClose,
  onSave,
}: {
  subject: SubjectCode;
  slotId?: string;
  onClose: () => void;
  onSave: (title: string, dueDate: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-21');
  const meta = subjectByCode(subject);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <button type="button" className="absolute inset-0 bg-black/30" aria-label="Close task" onClick={onClose} />
      <form
        className="relative w-full max-w-md rounded-[8px] border p-4"
        style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim()) return;
          onSave(title.trim(), dueDate);
        }}
      >
        <h2 className="font-brand text-lg">Add task · {meta.short}</h2>
        {slotId && (
          <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
            Linked to this class
          </p>
        )}
        <label className="mt-3 block text-sm">
          Title
          <input className="mt-1 min-h-11 w-full rounded border px-2" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }} value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="mt-3 block text-sm">
          Due
          <input type="date" className="mt-1 min-h-11 w-full rounded border px-2" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }} value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
        <div className="mt-4 flex gap-2">
          <button type="submit" className="min-h-11 rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
            Save
          </button>
          <button type="button" className="min-h-11 px-3 text-sm" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
