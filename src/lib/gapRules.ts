import { ALLOWLIST, UNTRUSTED_HOST_MARKERS } from '@/data/providers';
import type { AllowlistDecision, CoverageState, GapSuggestion, SourceRecord } from '@/types/sources';
import { classifyCoverage, shouldOfferGapCard } from '@/lib/coverage';
import type { ConceptSpec } from '@/types/sources';

export const MAX_PENDING_GAPS = 3;

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function evaluateAllowlist(input: {
  url: string;
  gradeBand: string;
  hasAuthor?: boolean;
}): AllowlistDecision {
  const host = hostOf(input.url);
  if (!host) {
    return { allowed: false, status: 'rejected_untrusted', tier: null, reason: 'invalid_url' };
  }
  if (UNTRUSTED_HOST_MARKERS.some((marker) => host.includes(marker) || input.url.toLowerCase().includes(marker))) {
    return { allowed: false, status: 'rejected_untrusted', tier: null, reason: 'untrusted_host' };
  }
  if (input.hasAuthor === false) {
    return { allowed: false, status: 'rejected_untrusted', tier: null, reason: 'missing_author' };
  }
  if (input.gradeBand !== '8') {
    return { allowed: false, status: 'rejected_untrusted', tier: null, reason: 'grade_band' };
  }
  const provider = ALLOWLIST.find((entry) => entry.hosts.includes(host));
  if (!provider) {
    return { allowed: false, status: 'rejected_untrusted', tier: null, reason: 'not_allowlisted' };
  }
  return { allowed: true, status: 'pending_approval', tier: provider.tier, reason: 'allowlisted' };
}

export interface GapDetectInput {
  teacherSources: SourceRecord[];
  notesText: string;
  concept: ConceptSpec;
  practiced?: boolean;
  lockedTopics?: string[] | null;
  examMode?: boolean;
  skipCount?: number;
  candidates: Array<{
    sourceId: string;
    title: string;
    url: string;
    provider: string;
    gradeBand: string;
    whyItHelpsGrade: string;
    hasAuthor?: boolean;
  }>;
}

export interface GapDetectResult {
  coverage: CoverageState;
  quietReason: string | null;
  pending: GapSuggestion[];
  visibleCard: GapSuggestion | null;
  outsideLockedList: boolean;
}

export function detectGaps(input: GapDetectInput): GapDetectResult {
  const coverage = classifyCoverage(input.notesText, input.concept, input.practiced);
  if (input.examMode) {
    return { coverage, quietReason: 'strict_exam_mode', pending: [], visibleCard: null, outsideLockedList: false };
  }
  if (input.teacherSources.length === 0) {
    return { coverage, quietReason: 'empty_notebook', pending: [], visibleCard: null, outsideLockedList: false };
  }
  const locked = input.lockedTopics ?? null;
  const outsideLockedList = Boolean(locked && locked.length > 0 && !locked.includes(input.concept.name));
  if (outsideLockedList) {
    return { coverage, quietReason: 'not_on_teacher_list', pending: [], visibleCard: null, outsideLockedList: true };
  }
  if ((input.skipCount ?? 0) >= 2) {
    return { coverage, quietReason: 'double_skip', pending: [], visibleCard: null, outsideLockedList: false };
  }
  if (!shouldOfferGapCard(coverage)) {
    return { coverage, quietReason: null, pending: [], visibleCard: null, outsideLockedList: false };
  }

  const pending: GapSuggestion[] = [];
  for (const candidate of input.candidates) {
    if (pending.length >= MAX_PENDING_GAPS) break;
    const decision = evaluateAllowlist({
      url: candidate.url,
      gradeBand: candidate.gradeBand,
      hasAuthor: candidate.hasAuthor,
    });
    if (!decision.allowed) continue;
    pending.push({
      sourceId: candidate.sourceId,
      origin: 'ai_added',
      subject: input.teacherSources[0]?.subject ?? 'Biology',
      missingSubtopic: input.concept.name,
      title: candidate.title,
      url: candidate.url,
      provider: candidate.provider,
      gradeBand: candidate.gradeBand,
      whyItHelpsGrade: candidate.whyItHelpsGrade,
      status: 'pending_approval',
      trustTier: decision.tier ?? 4,
    });
  }

  return {
    coverage,
    quietReason: pending.length === 0 ? 'no_trusted_fill_in' : null,
    pending,
    visibleCard: pending[0] ?? null,
    outsideLockedList: false,
  };
}

export function previewGap(pending: GapSuggestion[]): { sourceCountDelta: 0; pending: GapSuggestion[] } {
  return { sourceCountDelta: 0, pending };
}

export function addGap(pending: GapSuggestion[], sourceId: string): GapSuggestion[] {
  return pending.map((gap) => (gap.sourceId === sourceId ? { ...gap, status: 'added' } : gap));
}

export function skipGap(pending: GapSuggestion[], sourceId: string): GapSuggestion[] {
  return pending.map((gap) => (gap.sourceId === sourceId ? { ...gap, status: 'skipped' } : gap));
}

export function markStaleIfTeacherCovers(
  gaps: GapSuggestion[],
  teacherNotes: string,
  concept: ConceptSpec,
): GapSuggestion[] {
  const coverage = classifyCoverage(teacherNotes, concept);
  if (coverage === 'explained' || coverage === 'practiced') {
    return gaps.map((gap) =>
      gap.missingSubtopic === concept.name && (gap.status === 'added' || gap.status === 'pending_approval')
        ? { ...gap, status: 'stale' }
        : gap,
    );
  }
  return gaps;
}

export function autoAddSources(_pending: GapSuggestion[]): never[] {
  return [];
}
