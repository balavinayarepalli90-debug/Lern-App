import type { SubjectId } from "./subjects";
import type { SubjectCode } from "./chat";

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

export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Bundesland =
  | "BW"
  | "BY"
  | "BE"
  | "BB"
  | "HB"
  | "HH"
  | "HE"
  | "MV"
  | "NI"
  | "NW"
  | "RP"
  | "SL"
  | "SN"
  | "ST"
  | "SH"
  | "TH";

export type TimetableViewMode = "weekday" | "rolling5" | "phone3";

export interface TimetableSlot {
  id: string;
  subject: SubjectCode;
  dayOfWeek: 1 | 2 | 3 | 4 | 5;
  startMin: number;
  endMin: number;
  room: string;
  teacherCode: string;
  splitGroupId?: string;
  cohortLabel?: string;
}

export interface PositionedSlot extends TimetableSlot {
  columnIndex: number;
  columnCount: number;
  topPx: number;
  heightPx: number;
}

export interface ClassTask {
  id: string;
  subject: SubjectCode;
  slotId?: string;
  title: string;
  dueDate: string;
  done: boolean;
  createdAt: string;
}

export interface HolidayRange {
  id: string;
  bundesland: Bundesland;
  name: string;
  start: string;
  end: string;
}

export interface SetupChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface TimetableSetup {
  completedIds: string[];
  bundesland: Bundesland;
  dismissed: boolean;
}

export interface PeriodBell {
  index: number;
  startMin: number;
  endMin: number;
}

export interface OcrDraftSlot extends TimetableSlot {
  confidence: number;
  warning?: string;
}
