import type { Flashcard, SillyErrorDrill, SourceDoc, SubjectHub, WeakSpot } from '../types';

export function safeArray<T>(value: readonly T[] | null | undefined): T[] {
  return Array.isArray(value) ? [...value] : [];
}

const FALLBACK_DRILL: SillyErrorDrill = {
  title: '2-minute focus drill',
  subtitle: 'Open a subject worksheet to load the matching drill',
  durationLabel: '2 min',
  items: ['Add a class sheet so this drill can follow your teacher’s habits.'],
};

export interface NormalizedWorkspace {
  cards: Flashcard[];
  sources: SourceDoc[];
  weakSpots: WeakSpot[];
  sillyErrorDrill: SillyErrorDrill;
}

export function normalizeWorkspace(
  raw: Partial<SubjectHub> | undefined,
  fallbackDrill: SillyErrorDrill = FALLBACK_DRILL,
): NormalizedWorkspace {
  return {
    cards: safeArray(raw?.cards).map((card) => ({
      ...card,
      hints: safeArray(card?.hints),
      keywords: safeArray(card?.keywords),
    })),
    sources: safeArray(raw?.sources),
    weakSpots: safeArray(raw?.weakSpots),
    sillyErrorDrill: raw?.sillyErrorDrill ?? fallbackDrill,
  };
}
