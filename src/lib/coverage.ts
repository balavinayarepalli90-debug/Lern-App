import type { Concept, ConceptSpec, CoverageState, Source } from "../types/sources";

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

function mentions(haystack: string, needle: string): boolean {
  return normalize(haystack).includes(normalize(needle));
}

export function extractCoverage(
  concept: Concept,
  teacherSources: Source[],
  practicedIds: string[] = [],
): { coverage: CoverageState; evidenceSourceIds: string[] } {
  const evidence = teacherSources.filter((source) => {
    const blob = `${source.title}\n${source.extractedText}`;
    return mentions(blob, concept.name) || concept.aliases.some((alias) => mentions(blob, alias));
  });

  if (evidence.length === 0) {
    return { coverage: "missing", evidenceSourceIds: [] };
  }

  const blob = evidence.map((s) => `${s.title}\n${s.extractedText}`).join("\n");
  const piecesHit = concept.requiredPieces.filter((piece) => mentions(blob, piece)).length;
  const explained = piecesHit >= Math.max(2, Math.ceil(concept.requiredPieces.length * 0.6));

  if (!explained) {
    return { coverage: "mentioned", evidenceSourceIds: evidence.map((s) => s.id) };
  }

  if (practicedIds.includes(concept.id)) {
    return { coverage: "practiced", evidenceSourceIds: evidence.map((s) => s.id) };
  }

  return { coverage: "explained", evidenceSourceIds: evidence.map((s) => s.id) };
}

export function applyCoverage(
  concepts: Concept[],
  teacherSources: Source[],
  practicedIds: string[] = [],
): Concept[] {
  return concepts.map((concept) => {
    const result = extractCoverage(concept, teacherSources, practicedIds);
    return { ...concept, ...result };
  });
}

export function isGap(coverage: CoverageState): coverage is "missing" | "mentioned" {
  return coverage === "missing" || coverage === "mentioned";
}

function normalizeNotes(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

export function classifyCoverage(
  notes: string,
  concept: ConceptSpec,
  practiced = false,
): CoverageState {
  const haystack = normalizeNotes(notes);
  const name = normalizeNotes(concept.name);
  if (!haystack.includes(name)) return "missing";
  const hasRule = concept.ruleTokens.every((token) => haystack.includes(normalizeNotes(token)));
  const hasExample = concept.exampleTokens.some((token) => haystack.includes(normalizeNotes(token)));
  if (hasRule && hasExample) return practiced ? "practiced" : "explained";
  return "mentioned";
}

export function shouldOfferGapCard(state: CoverageState): boolean {
  return state === "missing" || state === "mentioned";
}
