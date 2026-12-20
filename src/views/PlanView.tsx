import { useState } from "react";
import { SetupStrip } from "../components/plan/SetupStrip";
import { WeekTimetable } from "../components/plan/WeekTimetable";
import { DEMO_TIMETABLE } from "../data/demoSeeds/timetable";
import type { TimetableWeek } from "../types/timetable";

export function PlanView() {
  const [week, setWeek] = useState<TimetableWeek>(DEMO_TIMETABLE);
  const [setupLeft, setSetupLeft] = useState(2);
  const today = new Date().getDay();
  const todayIndex = today === 0 || today === 6 ? -1 : today - 1;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <SetupStrip remaining={setupLeft} onDismiss={() => setSetupLeft(0)} />
      <WeekTimetable
        week={week}
        todayIndex={todayIndex}
        onAddTask={(blockId, text) => {
          setWeek((current) => ({
            ...current,
            blocks: current.blocks.map((block) =>
              block.id === blockId
                ? { ...block, tasks: [...block.tasks, { id: `${blockId}-${block.tasks.length + 1}`, text, done: false }] }
                : block,
            ),
          }));
        }}
        onToggleWeekend={() => setWeek((current) => ({ ...current, showWeekend: !current.showWeekend }))}
      />
    </div>
  );
}
