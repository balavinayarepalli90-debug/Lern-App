import { subjectByCode } from '../../data/subjects';
import { useLongPress } from '../../hooks/useLongPress';
import { slotBoxStyle } from '../../lib/overlapLayout';
import type { PositionedSlot } from '../../types/timetable';

export function ClassBlock({
  slot,
  roomChanged,
  taskCount,
  compact,
  onOpen,
  onAddTask,
}: {
  slot: PositionedSlot;
  roomChanged: boolean;
  taskCount: number;
  compact: boolean;
  onOpen: () => void;
  onAddTask: () => void;
}) {
  const meta = subjectByCode(slot.subject);
  const press = useLongPress(onAddTask);
  const box = slotBoxStyle(slot.columnIndex, slot.columnCount);
  const split = slot.columnCount > 1;

  return (
    <div className="group absolute" style={{ top: slot.topPx, height: slot.heightPx, width: box.width, left: box.left }}>
      <button
        type="button"
        className="relative h-full w-full overflow-hidden rounded-[6px] border text-left"
        style={{
          background: `var(${meta.tintVar})`,
          borderColor: 'var(--hairline)',
          borderLeft: `3.5px solid var(${meta.accentVar})`,
          padding: split ? '6px' : '8px 10px',
        }}
        onClick={() => {
          if (!press.consumedClick()) onOpen();
        }}
        onKeyDown={(event) => {
          if (event.key === 'T' && event.shiftKey) {
            event.preventDefault();
            onAddTask();
          }
        }}
        {...press.handlers}
      >
        {press.holding && <span className="hold-ring" />}
        <p className={`font-bold leading-tight ${split ? 'text-[12.5px]' : 'text-[13.5px]'}`}>{meta.short}</p>
        <p className={`mt-0.5 ${split ? 'text-[10.5px]' : 'text-[11.5px]'}`} style={{ color: 'var(--secondary)' }}>
          {slot.room}
          {roomChanged ? ' ⇄' : ''}
        </p>
        {!compact && (
          <p className={`${split ? 'text-[10.5px]' : 'text-[11.5px]'}`} style={{ color: 'var(--secondary)' }}>
            {slot.teacherCode}
          </p>
        )}
        {taskCount > 0 && (
          <span
            className="absolute bottom-1 right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px]"
            style={{ background: 'var(--ink)', color: 'var(--bg)' }}
          >
            {taskCount}
          </span>
        )}
      </button>
      <button
        type="button"
        className="absolute right-0 top-0 hidden min-h-11 min-w-11 items-center justify-center group-hover:inline-flex group-focus-within:inline-flex"
        aria-label={`Add task for ${meta.short}`}
        onClick={onAddTask}
      >
        +
      </button>
    </div>
  );
}
