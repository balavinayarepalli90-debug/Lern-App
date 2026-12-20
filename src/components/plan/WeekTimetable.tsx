import { useState } from "react";
import type { TimetableWeek } from "../../types/timetable";
import { subjectById } from "../../types/subjects";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

export function WeekTimetable({
  week,
  todayIndex,
  onAddTask,
  onToggleWeekend,
}: {
  week: TimetableWeek;
  todayIndex: number;
  onAddTask: (blockId: string, text: string) => void;
  onToggleWeekend: () => void;
}) {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const tasks = week.blocks.flatMap((b) => b.tasks.map((t) => ({ ...t, block: b })));

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="world-a-heading text-xl">Week timetable</h2>
        <button type="button" className="text-sm underline" onClick={onToggleWeekend}>
          {week.showWeekend ? "Hide weekend" : "Weekend"}
        </button>
      </div>
      {week.holidayLabel ? <p className="muted mb-2">{week.holidayLabel}</p> : null}
      <div className="grid grid-cols-5 gap-2">
        {DAYS.map((day, index) => (
          <div
            key={day}
            className="min-h-[140px] rounded-md border p-2"
            style={{
              borderColor: todayIndex === index ? "var(--ink)" : "var(--hairline)",
              background: "var(--card)",
            }}
          >
            <p className="text-[12px] muted">{day}</p>
            {week.blocks
              .filter((b) => b.day === index)
              .map((block) => {
                const subject = subjectById(block.subject);
                return (
                  <div
                    key={block.id}
                    className="mt-2 rounded-sm border p-2 text-[12px]"
                    style={{ borderColor: "var(--hairline)", borderLeft: `3px solid ${subject.accent}`, background: "var(--card)" }}
                  >
                    <p>
                      {subject.short} · {block.room}
                    </p>
                    <p>{block.teacherInitials}</p>
                    <button
                      type="button"
                      className="mt-1 underline"
                      onClick={() => {
                        const text = draft[block.id]?.trim();
                        if (text) onAddTask(block.id, text);
                      }}
                    >
                      + task
                    </button>
                    <input
                      className="mt-1 w-full rounded-sm bg-white/90 px-1 text-[11px] text-black"
                      placeholder="bring worksheet"
                      value={draft[block.id] ?? ""}
                      onChange={(e) => setDraft({ ...draft, [block.id]: e.target.value })}
                    />
                  </div>
                );
              })}
          </div>
        ))}
      </div>
      {week.showWeekend ? (
        <p className="muted mt-3 text-sm">Weekend · no lessons unless you add a study block.</p>
      ) : null}
      <ul className="mt-4 space-y-1 text-sm">
        {tasks.map((task) => (
          <li key={task.id}>
            {task.done ? "Done · " : ""}
            {task.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
