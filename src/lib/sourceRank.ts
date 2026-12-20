import type { SourceOrigin, SourceRecord } from '../types/sources';

export const ORIGIN_WEIGHT: Record<SourceOrigin, number> = {
  teacher: 1.0,
  classmate: 0.6,
  student_note: 0.4,
  ai_added: 0.35,
};

export function originWeight(origin: SourceOrigin): number {
  return ORIGIN_WEIGHT[origin];
}

export function rankSources(sources: SourceRecord[]): SourceRecord[] {
  return [...sources].sort((a, b) => originWeight(b.origin) - originWeight(a.origin));
}

export function canMutateTeacherDna(origin: SourceOrigin): boolean {
  return origin === 'teacher';
}

export function preferredWording(teacherText: string, aiText: string): string {
  return teacherText.trim() ? teacherText : aiText;
}
