import type { SubjectCode } from '../types/chat';
import type { ClassTask, TimetableSlot } from '../types/timetable';
import { SOURCE_GAPS } from '../data/demoFixtures';
import { subjectByCode } from '../data/subjects';

export type DecisionKind = 'overdue' | 'gap' | 'three_lines' | 'exam' | 'next_lesson';

export interface HomeDecision {
  kind: DecisionKind;
  eyebrow: string;
  title: string;
  detail: string;
  primaryLabel: string;
  secondaryLabel: string;
  subject?: SubjectCode;
}

function isoDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function nextSchoolSlot(slots: TimetableSlot[], now = new Date()): TimetableSlot | undefined {
  const dow = now.getDay() === 0 ? 7 : now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const upcomingToday = slots
    .filter((slot) => slot.dayOfWeek === dow && slot.startMin >= minutes)
    .sort((a, b) => a.startMin - b.startMin)[0];
  if (upcomingToday) return upcomingToday;
  for (let offset = 1; offset <= 7; offset += 1) {
    const day = ((dow + offset - 1) % 7) + 1;
    if (day > 5) continue;
    const next = slots.filter((slot) => slot.dayOfWeek === day).sort((a, b) => a.startMin - b.startMin)[0];
    if (next) return next;
  }
  return slots[0];
}

export function pickHomeDecision(slots: TimetableSlot[], tasks: ClassTask[], now = new Date()): HomeDecision {
  const today = isoDay(now);
  const overdue = tasks.find((task) => !task.done && task.dueDate < today);
  if (overdue) {
    return {
      kind: 'overdue',
      eyebrow: 'Open task',
      title: overdue.title,
      detail: `${subjectByCode(overdue.subject).name} · due ${overdue.dueDate}`,
      primaryLabel: 'Open task',
      secondaryLabel: 'Skip for now',
      subject: overdue.subject,
    };
  }

  const next = nextSchoolSlot(slots, now);
  if (next && SOURCE_GAPS[next.subject]) {
    const meta = subjectByCode(next.subject);
    return {
      kind: 'gap',
      eyebrow: 'Next period',
      title: `${meta.name} — ${meta.nameDe}`,
      detail: SOURCE_GAPS[next.subject] ?? 'Source gap before class',
      primaryLabel: 'Fill gap (F101)',
      secondaryLabel: 'Skip for now',
      subject: next.subject,
    };
  }

  const hour = now.getHours();
  if (hour >= 19 || hour < 8) {
    return {
      kind: 'three_lines',
      eyebrow: hour < 8 ? 'Morning warm-up' : "Tonight's 3 Lines",
      title: next ? `${subjectByCode(next.subject).name} · recap` : 'Tonight’s 3 Lines',
      detail: '2 min recap from underlined terms',
      primaryLabel: 'Start recap',
      secondaryLabel: 'Skip for now',
      subject: next?.subject,
    };
  }

  if (next) {
    const meta = subjectByCode(next.subject);
    return {
      kind: 'next_lesson',
      eyebrow: 'Next lesson',
      title: `${meta.name} · ${next.room}`,
      detail: `${next.teacherCode} · ${Math.floor(next.startMin / 60)}:${String(next.startMin % 60).padStart(2, '0')}`,
      primaryLabel: 'Open subject',
      secondaryLabel: 'Skip for now',
      subject: next.subject,
    };
  }

  return {
    kind: 'exam',
    eyebrow: 'Upcoming exam',
    title: 'Review the next Probe-LEK',
    detail: 'Open practice when you are ready',
    primaryLabel: 'Exam prep',
    secondaryLabel: 'Skip for now',
  };
}
