import { safeArray } from '@/lib/safeArray';
import type { Flashcard, SubjectHub } from '@/data/subjects';

export function normalizeCards(cards: Flashcard[] | null | undefined): Flashcard[] {
  return safeArray(cards).map((card) => ({
    ...card,
    hints: safeArray(card?.hints),
  }));
}

export function normalizeSubject(raw: Partial<SubjectHub> | null | undefined, fallback: SubjectHub): SubjectHub {
  return {
    ...fallback,
    ...raw,
    cards: normalizeCards(raw?.cards ?? fallback.cards),
    sources: safeArray(raw?.sources ?? fallback.sources),
    drills: safeArray(raw?.drills ?? fallback.drills),
    penalties: safeArray(raw?.penalties ?? fallback.penalties),
  };
}
