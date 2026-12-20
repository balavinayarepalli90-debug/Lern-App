import type { Bundesland, HolidayRange, TimetableSlot } from '../types/timetable';
import { subjectByCode } from '../data/subjects';
import holidays from '../data/holidays-de-2026-2027.json';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function minutesToStamp(day: Date, minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${day.getFullYear()}${pad(day.getMonth() + 1)}${pad(day.getDate())}T${pad(hours)}${pad(mins)}00`;
}

function isoDate(day: Date): string {
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

function nextWeekday(from: Date, dayOfWeek: number): Date {
  const date = new Date(from);
  const current = date.getDay() === 0 ? 7 : date.getDay();
  const delta = (dayOfWeek - current + 7) % 7;
  date.setDate(date.getDate() + delta);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function holidayDatesFor(bundesland: Bundesland): string[] {
  const ranges = (holidays as HolidayRange[]).filter((range) => range.bundesland === bundesland);
  const dates: string[] = [];
  for (const range of ranges) {
    const cursor = new Date(`${range.start}T12:00:00`);
    const end = new Date(`${range.end}T12:00:00`);
    while (cursor <= end) {
      dates.push(isoDate(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return dates;
}

export function holidayOn(bundesland: Bundesland, iso: string): HolidayRange | undefined {
  return (holidays as HolidayRange[]).find(
    (range) => range.bundesland === bundesland && iso >= range.start && iso <= range.end,
  );
}

export function exportTimetableIcs(slots: TimetableSlot[], bundesland: Bundesland, from = new Date()): string {
  const holidayDates = holidayDatesFor(bundesland);
  const stamp = `${from.getUTCFullYear()}${pad(from.getUTCMonth() + 1)}${pad(from.getUTCDate())}T${pad(from.getUTCHours())}${pad(from.getUTCMinutes())}${pad(from.getUTCSeconds())}Z`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lernheft//Timetable//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const slot of slots) {
    const first = nextWeekday(from, slot.dayOfWeek);
    const meta = subjectByCode(slot.subject);
    const exdates = holidayDates
      .filter((iso) => {
        const date = new Date(`${iso}T12:00:00`);
        const dow = date.getDay() === 0 ? 7 : date.getDay();
        return dow === slot.dayOfWeek;
      })
      .map((iso) => iso.replaceAll('-', ''));

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${slot.id}@lernheft.local`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${minutesToStamp(first, slot.startMin)}`);
    lines.push(`DTEND:${minutesToStamp(first, slot.endMin)}`);
    lines.push('RRULE:FREQ=WEEKLY');
    if (exdates.length > 0) {
      lines.push(`EXDATE:${exdates.map((day) => `${day}T${pad(Math.floor(slot.startMin / 60))}${pad(slot.startMin % 60)}00`).join(',')}`);
    }
    lines.push(`SUMMARY:${meta.nameDe}${slot.cohortLabel ? ` (${slot.cohortLabel})` : ''}`);
    lines.push(`LOCATION:${slot.room}`);
    lines.push(`DESCRIPTION:${slot.teacherCode}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
