import { describe, expect, it } from 'vitest';
import { layoutDaySlots, slotBoxStyle } from './overlapLayout';
import type { TimetableSlot } from '../types/timetable';

const base = { dayOfWeek: 4 as const, startMin: 690, endMin: 780, teacherCode: 'T-LER' };

describe('overlapLayout', () => {
  it('keeps a single slot full width', () => {
    const slots: TimetableSlot[] = [{ id: 'a', subject: 'Ma', room: 'R. 222', dayOfWeek: 1, startMin: 480, endMin: 570, teacherCode: 'T-MATH' }];
    const laid = layoutDaySlots(slots, { dayStartMin: 480, pxPerHour: 60 });
    expect(laid[0]?.columnCount).toBe(1);
    expect(slotBoxStyle(0, 1).width).toBe('100%');
  });

  it('splits LER | Rel into two columns', () => {
    const slots: TimetableSlot[] = [
      { id: 'ler', subject: 'LER', room: 'R. 230', ...base, cohortLabel: 'LER' },
      { id: 'rel', subject: 'Rel', room: 'R. 22', ...base, teacherCode: 'T-REL', cohortLabel: 'Rel' },
    ];
    const laid = layoutDaySlots(slots, { dayStartMin: 480, pxPerHour: 60 });
    expect(laid).toHaveLength(2);
    expect(laid.every((slot) => slot.columnCount === 2)).toBe(true);
    expect(new Set(laid.map((slot) => slot.columnIndex))).toEqual(new Set([0, 1]));
  });

  it('packs a 3-way split and leaves non-adjacent slots alone', () => {
    const slots: TimetableSlot[] = [
      { id: 'a', subject: 'LER', room: 'R. 1', ...base },
      { id: 'b', subject: 'Rel', room: 'R. 2', ...base, teacherCode: 'T-REL' },
      { id: 'c', subject: 'PB', room: 'R. 3', ...base, teacherCode: 'T-PB' },
      { id: 'd', subject: 'Ma', room: 'R. 222', dayOfWeek: 4, startMin: 480, endMin: 570, teacherCode: 'T-MATH' },
    ];
    const laid = layoutDaySlots(slots, { dayStartMin: 480, pxPerHour: 60 });
    const split = laid.filter((slot) => slot.id !== 'd');
    expect(split.every((slot) => slot.columnCount === 3)).toBe(true);
    expect(laid.find((slot) => slot.id === 'd')?.columnCount).toBe(1);
  });
});
