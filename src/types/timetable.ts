import type { SubjectId } from "./subjects";

export interface LessonTask {
  id: string;
  text: string;
  done: boolean;
}

export interface TimetableBlock {
  id: string;
  day: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  startTime: string;
  endTime: string;
  subject: SubjectId;
  room: string;
  teacherInitials: string;
  tasks: LessonTask[];
}

export interface TimetableWeek {
  blocks: TimetableBlock[];
  holidayLabel?: string;
  showWeekend: boolean;
}
