import { CONCEPT_MAPS, mapForUnit } from "../data/conceptMaps";
import { BLOCKED_PROVIDER_HINTS, findProvider, isAllowlistedProvider } from "../data/providers";
import type { Concept, GapSuggestion, Source } from "../types/sources";
import type { SubjectId } from "../types/subjects";
import { applyCoverage, isGap } from "./coverage";
import { sortSourcesByWeight } from "./sourceRank";

export interface GapContext {
  subject: SubjectId;
  unitId: string;
  sources: Source[];
  gaps: GapSuggestion[];
  examLock: boolean;
  grade: number;
  practicedIds?: string[];
}

export function teacherSourcesForUnit(sources: Source[], unitId: string): Source[] {
  return sortSourcesByWeight(
    sources.filter((s) => s.unitId === unitId && s.origin === "teacher"),
  );
}

export function lockedLernzettel(sources: Source[], unitId: string): Source | undefined {
  return sources.find((s) => s.unitId === unitId && s.isLockedLernzettel);
}

export function conceptsForDetection(ctx: GapContext): Concept[] {
  const lock = lockedLernzettel(ctx.sources, ctx.unitId);
  const map = mapForUnit(ctx.subject, ctx.unitId);
  if (!lock) return map;
  const lockedText = `${lock.title}\n${lock.extractedText}`.toLowerCase();
  return map.filter(
    (concept) =>
      lockedText.includes(concept.name.toLowerCase()) ||
      concept.aliases.some((alias) => lockedText.includes(alias.toLowerCase())),
  );
}

export function rankGapConcepts(concepts: Concept[]): Concept[] {
  return [...concepts].sort((a, b) => scoreConcept(b) - scoreConcept(a));
}

function scoreConcept(concept: Concept): number {
  let score = 0;
  if (concept.isVergleich) score += 40;
  if (concept.isDefinition) score += 30;
  if (concept.isLastPart) score += 20;
  if (concept.isUnitConversion) score += 15;
  if (concept.comparisonPartnerId) score += 10;
  if (concept.coverage === "missing") score += 8;
  if (concept.coverage === "mentioned") score += 5;
  return score;
}

export function isUntrustedHint(value: string): boolean {
  const lower = value.toLowerCase();
  return BLOCKED_PROVIDER_HINTS.some((hint) => lower.includes(hint));
}

export function filterTrustedSuggestion(gap: GapSuggestion, grade: number): boolean {
  if (gap.gradeBand !== "8") return false;
  if (isUntrustedHint(`${gap.provider} ${gap.providerName} ${gap.urlOrRefId ?? ""}`)) {
    return false;
  }
  if (!isAllowlistedProvider(gap.provider, gap.subject, grade)) return false;
  const provider = findProvider(gap.provider);
  return Boolean(provider && provider.tier === gap.trustTier);
}

export function shouldStayQuiet(ctx: GapContext): boolean {
  if (ctx.examLock) return true;
  if (teacherSourcesForUnit(ctx.sources, ctx.unitId).length === 0) return true;
  return false;
}

export function visiblePendingGaps(ctx: GapContext): GapSuggestion[] {
  if (shouldStayQuiet(ctx)) return [];
  const detectedIds = new Set(detectGaps(ctx, ctx.gaps).map((gap) => gap.sourceId));
  const pending = ctx.gaps.filter((gap) => {
    if (gap.unitId !== ctx.unitId || gap.subject !== ctx.subject) return false;
    if (gap.status !== "pending_approval") return false;
    if (gap.skipCount >= 2) return false;
    if (!detectedIds.has(gap.sourceId)) return false;
    return filterTrustedSuggestion(gap, ctx.grade);
  });
  return pending.slice(0, 3);
}

export function currentGapCard(ctx: GapContext): { gap: GapSuggestion; index: number; total: number } | null {
  const visible = visiblePendingGaps(ctx);
  const gap = visible[0];
  if (!gap) return null;
  return { gap, index: 1, total: visible.length };
}

export function markStaleIfCovered(
  gaps: GapSuggestion[],
  sources: Source[],
  practicedIds: string[] = [],
): GapSuggestion[] {
  return gaps.map((gap) => {
    const teacher = teacherSourcesForUnit(sources, gap.unitId);
    const map = CONCEPT_MAPS[gap.subject] ?? [];
    const concept = map.find(
      (c) => c.unitId === gap.unitId && c.name === gap.missingSubtopic,
    );
    if (!concept) return gap;
    const covered = applyCoverage([concept], teacher, practicedIds)[0];
    if (covered && (covered.coverage === "explained" || covered.coverage === "practiced")) {
      if (gap.status === "pending_approval" || gap.status === "skipped") {
        return { ...gap, status: "stale" };
      }
    }
    return gap;
  });
}

export function detectGaps(ctx: GapContext, catalog: GapSuggestion[]): GapSuggestion[] {
  if (shouldStayQuiet(ctx)) return [];
  const teacher = teacherSourcesForUnit(ctx.sources, ctx.unitId);
  const concepts = applyCoverage(conceptsForDetection(ctx), teacher, ctx.practicedIds);
  const gapped = rankGapConcepts(concepts.filter((c) => isGap(c.coverage)));
  const names = new Set(gapped.map((c) => c.name));
  return catalog
    .filter((gap) => gap.subject === ctx.subject && gap.unitId === ctx.unitId)
    .filter((gap) => names.has(gap.missingSubtopic) || names.has(gap.title))
    .filter((gap) => filterTrustedSuggestion(gap, ctx.grade))
    .slice(0, 3);
}

export function contradictionNote(teacherText: string, fillIn: string): string | undefined {
  const teacherHas981 = /9[.,]81/.test(teacherText);
  const fillHas10 = /\b10\s*N\/kg\b/i.test(fillIn);
  const teacherHas10 = /\b10\s*N\/kg\b/i.test(teacherText);
  const fillHas981 = /9[.,]81/.test(fillIn);
  if ((teacherHas981 && fillHas10) || (teacherHas10 && fillHas981)) {
    return "Teacher sheet wins by default. Rounding for g differs.";
  }
  return undefined;
}

export function canAddAiSource(sources: Source[], unitId: string): boolean {
  return sources.filter((s) => s.unitId === unitId && s.origin === "ai_added").length < 5;
}

export function resetSkipsAfterUpload(gaps: GapSuggestion[], unitId: string): GapSuggestion[] {
  return gaps.map((gap) =>
    gap.unitId === unitId && gap.status === "skipped" && gap.skipCount < 2
      ? { ...gap, status: "pending_approval" }
      : gap,
  );
}
