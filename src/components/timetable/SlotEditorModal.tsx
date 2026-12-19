import { useState } from 'react';
import { SUBJECT_PALETTE } from '../../data/subjects';
import type { SubjectCode } from '../../types/chat';
import type { TimetableSlot } from '../../types/timetable';

export function SlotEditorModal({
  slot,
  onClose,
  onSave,
  onDelete,
}: {
  slot?: TimetableSlot;
  onClose: () => void;
  onSave: (slot: TimetableSlot) => void;
  onDelete?: () => void;
}) {
  const [subject, setSubject] = useState<SubjectCode>(slot?.subject ?? 'Ma');
  const [dayOfWeek, setDayOfWeek] = useState<TimetableSlot['dayOfWeek']>(slot?.dayOfWeek ?? 1);
  const [room, setRoom] = useState(slot?.room ?? 'R. 100');
  const [teacherCode, setTeacherCode] = useState(slot?.teacherCode ?? 'T-MATH');
  const [startMin, setStartMin] = useState(slot?.startMin ?? 8 * 60);
  const [endMin, setEndMin] = useState(slot?.endMin ?? 9 * 60 + 30);
  const [cohortLabel, setCohortLabel] = useState(slot?.cohortLabel ?? '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/30" aria-label="Close editor" onClick={onClose} />
      <form
        className="relative w-full max-w-md rounded-[8px] border p-4"
        style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            id: slot?.id ?? `slot-${Date.now()}`,
            subject,
            dayOfWeek,
            startMin,
            endMin,
            room,
            teacherCode,
            splitGroupId: cohortLabel ? slot?.splitGroupId ?? `split-${dayOfWeek}-${startMin}` : undefined,
            cohortLabel: cohortLabel || undefined,
          });
        }}
      >
        <h2 className="font-brand text-lg">{slot ? 'Edit class' : 'Add class'}</h2>
        <label className="mt-3 block text-sm">
          Subject
          <select className="mt-1 min-h-11 w-full rounded border px-2" value={subject} onChange={(event) => setSubject(event.target.value as SubjectCode)}>
            {SUBJECT_PALETTE.map((item) => (
              <option key={item.code} value={item.code}>
                {item.short} · {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-3 block text-sm">
          Day
          <select className="mt-1 min-h-11 w-full rounded border px-2" value={dayOfWeek} onChange={(event) => setDayOfWeek(Number(event.target.value) as TimetableSlot['dayOfWeek'])}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((label, index) => (
              <option key={label} value={index + 1}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="text-sm">
            Start min
            <input type="number" className="mt-1 min-h-11 w-full rounded border px-2" value={startMin} onChange={(event) => setStartMin(Number(event.target.value))} />
          </label>
          <label className="text-sm">
            End min
            <input type="number" className="mt-1 min-h-11 w-full rounded border px-2" value={endMin} onChange={(event) => setEndMin(Number(event.target.value))} />
          </label>
        </div>
        <label className="mt-3 block text-sm">
          Room
          <input className="mt-1 min-h-11 w-full rounded border px-2" value={room} onChange={(event) => setRoom(event.target.value)} />
        </label>
        <label className="mt-3 block text-sm">
          Teacher code
          <input className="mt-1 min-h-11 w-full rounded border px-2" value={teacherCode} onChange={(event) => setTeacherCode(event.target.value)} />
        </label>
        <label className="mt-3 block text-sm">
          Split cohort label
          <input className="mt-1 min-h-11 w-full rounded border px-2" value={cohortLabel} onChange={(event) => setCohortLabel(event.target.value)} placeholder="LER or Rel" />
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" className="min-h-11 rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
            Save
          </button>
          {onDelete && (
            <button type="button" className="min-h-11 px-3 text-sm" style={{ color: 'var(--red-pen-text)' }} onClick={onDelete}>
              Delete
            </button>
          )}
          <button type="button" className="min-h-11 px-3 text-sm" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
