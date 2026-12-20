import type { PositionedSlot, TimetableSlot } from '../types/timetable';

export interface LayoutOptions {
  dayStartMin: number;
  pxPerHour: number;
}

function overlaps(a: TimetableSlot, b: TimetableSlot): boolean {
  return a.startMin < b.endMin && b.startMin < a.endMin;
}

export function layoutDaySlots(slots: TimetableSlot[], options: LayoutOptions): PositionedSlot[] {
  const sorted = [...slots].sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin || a.id.localeCompare(b.id));
  const positioned: PositionedSlot[] = [];
  let cluster: TimetableSlot[] = [];
  let clusterEnd = -1;

  const flush = () => {
    if (cluster.length === 0) return;
    const columns: TimetableSlot[][] = [];
    for (const slot of cluster) {
      let placed = false;
      for (const column of columns) {
        const last = column[column.length - 1];
        if (last && !overlaps(last, slot) && last.endMin <= slot.startMin) {
          column.push(slot);
          placed = true;
          break;
        }
      }
      if (!placed) columns.push([slot]);
    }
    const columnCount = columns.length;
    columns.forEach((column, columnIndex) => {
      for (const slot of column) {
        positioned.push({
          ...slot,
          columnIndex,
          columnCount,
          topPx: ((slot.startMin - options.dayStartMin) / 60) * options.pxPerHour,
          heightPx: Math.max(36, ((slot.endMin - slot.startMin) / 60) * options.pxPerHour - 4),
        });
      }
    });
    cluster = [];
    clusterEnd = -1;
  };

  for (const slot of sorted) {
    if (cluster.length === 0) {
      cluster = [slot];
      clusterEnd = slot.endMin;
      continue;
    }
    if (slot.startMin < clusterEnd) {
      cluster.push(slot);
      clusterEnd = Math.max(clusterEnd, slot.endMin);
    } else {
      flush();
      cluster = [slot];
      clusterEnd = slot.endMin;
    }
  }
  flush();
  return positioned;
}

export function slotBoxStyle(columnIndex: number, columnCount: number): { width: string; left: string } {
  if (columnCount <= 1) {
    return { width: '100%', left: '0%' };
  }
  return {
    width: `calc((100% - (${columnCount} - 1) * 4px) / ${columnCount})`,
    left: `calc(${columnIndex} * ((100% + 4px) / ${columnCount}))`,
  };
}

export function roomsDifferForSubject(slots: TimetableSlot[], subject: TimetableSlot['subject'], room: string): boolean {
  const ordered = slots
    .filter((slot) => slot.subject === subject)
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startMin - b.startMin);
  const firstRoom = ordered[0]?.room;
  const unique = new Set(ordered.map((slot) => slot.room));
  return unique.size > 1 && Boolean(firstRoom) && room !== firstRoom;
}
