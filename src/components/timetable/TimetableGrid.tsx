import { holidayOn } from '../../lib/icsExport';
import { layoutDaySlots, roomsDifferForSubject } from '../../lib/overlapLayout';
import type { Bundesland, ClassTask, TimetableSlot } from '../../types/timetable';
import { ClassBlock } from './ClassBlock';

const DAY_START = 8 * 60;
const DAY_END = 16 * 60;
const PX_PER_HOUR = 60;

export interface DayColumn {
  iso: string;
  label: string;
  dateNum: number;
  dayOfWeek: number;
  weekend: boolean;
}

export function TimetableGrid({
  days,
  slots,
  tasks,
  bundesland,
  compact,
  todayIso,
  onOpen,
  onAddTask,
}: {
  days: DayColumn[];
  slots: TimetableSlot[];
  tasks: ClassTask[];
  bundesland: Bundesland;
  compact: boolean;
  todayIso: string;
  onOpen: (slot: TimetableSlot) => void;
  onAddTask: (slot: TimetableSlot) => void;
}) {
  const hours = [];
  for (let min = DAY_START; min <= DAY_END; min += 60) hours.push(min);
  const height = ((DAY_END - DAY_START) / 60) * PX_PER_HOUR;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nowTop = ((nowMin - DAY_START) / 60) * PX_PER_HOUR;

  return (
    <div className="overflow-x-auto" role="grid" aria-label="School timetable">
      <div
        className="grid"
        style={{
          gridTemplateColumns: `44px repeat(${days.length}, minmax(0, 1fr))`,
          minWidth: days.length > 3 ? 640 : undefined,
        }}
      >
        <div />
        {days.map((day) => (
          <div key={day.iso} className="px-1 pb-2 text-center text-xs" role="columnheader">
            <p>{day.label}</p>
            <p
              className={`mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-full ${day.iso === todayIso ? 'font-semibold' : ''}`}
              style={day.iso === todayIso ? { background: 'var(--ink)', color: 'var(--bg)' } : undefined}
            >
              {day.dateNum}
            </p>
          </div>
        ))}
        <div className="relative" style={{ height }}>
          {hours.map((min) => (
            <p key={min} className="absolute right-1 font-mono text-[11px]" style={{ top: ((min - DAY_START) / 60) * PX_PER_HOUR - 6, color: 'var(--secondary)' }}>
              {Math.floor(min / 60)}:00
            </p>
          ))}
        </div>
        {days.map((day) => {
          const holiday = holidayOn(bundesland, day.iso);
          const daySlots = slots.filter((slot) => slot.dayOfWeek === day.dayOfWeek);
          const positioned = layoutDaySlots(daySlots, { dayStartMin: DAY_START, pxPerHour: PX_PER_HOUR });
          return (
            <div
              key={day.iso}
              role="gridcell"
              className="relative border-l"
              style={{ height, borderColor: 'var(--hairline)', background: day.weekend || holiday ? 'color-mix(in srgb, var(--hairline) 35%, transparent)' : 'transparent' }}
            >
              {(day.weekend || holiday) && (
                <p className="absolute inset-x-2 top-8 text-center text-xs" style={{ color: 'var(--secondary)' }}>
                  {holiday ? holiday.name : 'Weekend'}
                </p>
              )}
              {!day.weekend && !holiday &&
                positioned.map((slot) => (
                  <ClassBlock
                    key={slot.id}
                    slot={slot}
                    compact={compact}
                    roomChanged={roomsDifferForSubject(slots, slot.subject, slot.room)}
                    taskCount={tasks.filter((task) => !task.done && task.slotId === slot.id).length}
                    onOpen={() => onOpen(slot)}
                    onAddTask={() => onAddTask(slot)}
                  />
                ))}
              {day.iso === todayIso && nowMin >= DAY_START && nowMin <= DAY_END && !holiday && (
                <div className="pointer-events-none absolute inset-x-0" style={{ top: nowTop }}>
                  <span className="absolute -left-1 h-1.5 w-1.5 rounded-full" style={{ background: 'var(--red-pen)' }} />
                  <span className="block h-[1.5px] w-full" style={{ background: 'var(--red-pen)' }} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
