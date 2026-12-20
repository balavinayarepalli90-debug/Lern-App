import type { ConceptSpec, CoverageState } from '../types/sources';

function normalize(text: string): string {
  return text.normalize('NFKC').toLowerCase();
}

export function classifyCoverage(
  notes: string,
  concept: ConceptSpec,
  practiced = false,
): CoverageState {
  const haystack = normalize(notes);
  const name = normalize(concept.name);
  if (!haystack.includes(name)) return 'missing';
  const hasRule = concept.ruleTokens.every((token) => haystack.includes(normalize(token)));
  const hasExample = concept.exampleTokens.some((token) => haystack.includes(normalize(token)));
  if (hasRule && hasExample) return practiced ? 'practiced' : 'explained';
  return 'mentioned';
}

export function shouldOfferGapCard(state: CoverageState): boolean {
  return state === 'missing' || state === 'mentioned';
}
