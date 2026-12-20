import type { SubjectId } from "./subjects";

export type SourceOrigin = "teacher" | "classmate" | "student_note" | "ai_added";

export type CoverageState = "missing" | "mentioned" | "explained" | "practiced";

export type GapStatus =
  | "pending_approval"
  | "added"
  | "skipped"
  | "rejected_untrusted"
  | "stale";

export interface Source {
  id: string;
  subject: SubjectId;
  unitId: string;
  title: string;
  origin: SourceOrigin;
  pages: number;
  extractedText: string;
  citationLabel: string;
  addedAt: string;
  citationCount: number;
  isLockedLernzettel?: boolean;
}

export interface Concept {
  id: string;
  subject: SubjectId;
  unitId: string;
  name: string;
  aliases: string[];
  requiredPieces: string[];
  coverage: CoverageState;
  evidenceSourceIds: string[];
  comparisonPartnerId?: string;
  isDefinition?: boolean;
  isLastPart?: boolean;
  isUnitConversion?: boolean;
  isVergleich?: boolean;
}

export interface GapSuggestion {
  sourceId: string;
  origin: "ai_added";
  subject: SubjectId;
  unitId: string;
  missingSubtopic: string;
  coverageBefore: "missing" | "mentioned";
  title: string;
  provider: string;
  providerName: string;
  urlOrRefId?: string;
  gradeBand: string;
  language: "de" | "en";
  whyItHelpsGrade: string;
  trustTier: 1 | 2 | 3 | 4;
  previewExcerpt: string;
  status: GapStatus;
  skipCount: number;
  teacherWeight: 0.35;
  unlocks: Array<"flashcards" | "coherence_questions" | "probe_lek" | "tutor_citations">;
  contradictionNote?: string;
}

export interface AllowlistedProvider {
  id: string;
  name: string;
  tier: 1 | 2 | 3 | 4;
  subjects: SubjectId[];
  gradeMin: number;
  gradeMax: number;
}

export const ORIGIN_WEIGHT: Record<SourceOrigin, number> = {
  teacher: 1.0,
  classmate: 0.6,
  student_note: 0.4,
  ai_added: 0.35,
};

export const ORIGIN_LABEL: Record<SourceOrigin, { en: string; de: string }> = {
  teacher: { en: "Teacher", de: "Lehrkraft" },
  classmate: { en: "Classmate catch-up", de: "Mitschüler-Notiz" },
  student_note: { en: "Student note", de: "Eigene Notiz" },
  ai_added: { en: "AI-added", de: "KI-ergänzt" },
};

export interface SourceRecord {
  id: string;
  subject: string;
  title: string;
  origin: SourceOrigin;
  excerpt: string;
  url?: string;
}

export interface ConceptSpec {
  id: string;
  name: string;
  ruleTokens: string[];
  exampleTokens: string[];
}

export interface AllowlistedGapSuggestion {
  sourceId: string;
  origin: "ai_added";
  subject: string;
  missingSubtopic: string;
  title: string;
  url: string;
  provider: string;
  gradeBand: string;
  whyItHelpsGrade: string;
  status: GapStatus;
  trustTier: number;
}

export interface AllowlistDecision {
  allowed: boolean;
  status: GapStatus | "pending_approval";
  tier: number | null;
  reason: string;
}
