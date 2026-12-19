import { subjectByCode } from '../data/subjects';
import type { SubjectCode } from '../types/chat';
import type { TimetableSlot } from '../types/timetable';

export function SubjectHubLite({
  code,
  slot,
  onAskTutor,
  onBack,
}: {
  code: SubjectCode;
  slot?: TimetableSlot;
  onAskTutor: () => void;
  onBack: () => void;
}) {
  const meta = subjectByCode(code);
  return (
    <section className="mx-auto max-w-xl rounded-[8px] border p-5" style={{ background: 'var(--card)', borderColor: 'var(--hairline)', borderLeft: `4px solid var(${meta.accentVar})` }}>
      <p className="text-xs uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
        Subject Hub
      </p>
      <h1 className="mt-2 font-brand text-2xl">
        {meta.name} · {meta.nameDe}
      </h1>
      {slot && (
        <p className="mt-2 text-sm" style={{ color: 'var(--secondary)' }}>
          {slot.room} · {slot.teacherCode}
        </p>
      )}
      <p className="mt-3 text-sm">Open the current unit, class tasks, and a tutor scoped to this subject.</p>
      <div className="mt-4 flex gap-2">
        <button type="button" className="min-h-11 rounded px-3 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }} onClick={onAskTutor}>
          Ask Tutor
        </button>
        <button type="button" className="min-h-11 px-3 text-sm underline" onClick={onBack}>
          Back to timetable
        </button>
      </div>
    </section>
  );
}
