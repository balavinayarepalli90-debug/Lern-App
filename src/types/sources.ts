export type SourceOrigin = 'teacher' | 'classmate' | 'student_note' | 'ai_added';
export type CoverageState = 'missing' | 'mentioned' | 'explained' | 'practiced';
export type GapStatus = 'pending_approval' | 'added' | 'skipped' | 'rejected_untrusted' | 'stale';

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

export interface GapSuggestion {
  sourceId: string;
  origin: 'ai_added';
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
  status: GapStatus | 'pending_approval';
  tier: number | null;
  reason: string;
}
