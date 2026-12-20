import { ORIGIN_WEIGHT, type Source, type SourceOrigin, type SourceRecord } from "../types/sources";

export { ORIGIN_WEIGHT };

export function originWeight(origin: SourceOrigin): number {
  return ORIGIN_WEIGHT[origin];
}

export function sortSourcesByWeight(sources: Source[], teacherTerm?: string): Source[] {
  return [...sources].sort((a, b) => {
    const weightDiff = originWeight(b.origin) - originWeight(a.origin);
    if (weightDiff !== 0) return weightDiff;
    if (teacherTerm) {
      const aHit = a.extractedText.toLowerCase().includes(teacherTerm.toLowerCase()) ? 1 : 0;
      const bHit = b.extractedText.toLowerCase().includes(teacherTerm.toLowerCase()) ? 1 : 0;
      if (bHit !== aHit) return bHit - aHit;
    }
    return a.title.localeCompare(b.title);
  });
}

export function teacherWordingWins(sources: Source[]): Source | undefined {
  return sortSourcesByWeight(sources).find((s) => s.origin === "teacher");
}

export function canCreateTeacherDna(origin: SourceOrigin): boolean {
  return origin === "teacher";
}

export function rankSources(sources: SourceRecord[]): SourceRecord[] {
  return [...sources].sort((a, b) => originWeight(b.origin) - originWeight(a.origin));
}

export function canMutateTeacherDna(origin: SourceOrigin): boolean {
  return origin === "teacher";
}

export function preferredWording(teacherText: string, aiText: string): string {
  return teacherText.trim() ? teacherText : aiText;
}
