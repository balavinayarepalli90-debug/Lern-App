import { describe, expect, it } from 'vitest';
import { normalizeWorkspace, safeArray } from './safeArray';

describe('safeArray', () => {
  it('returns a copy of real arrays and [] for missing values', () => {
    expect(safeArray([1, 2])).toEqual([1, 2]);
    expect(safeArray(undefined)).toEqual([]);
    expect(safeArray(null)).toEqual([]);
  });
});

describe('normalizeWorkspace', () => {
  it('does not throw when cards and hints are missing', () => {
    const normalized = normalizeWorkspace({ cards: undefined as never, sources: undefined as never });
    expect(normalized.cards).toEqual([]);
    expect(normalized.sources).toEqual([]);
    expect(normalized.cards.map((card) => card.id)).toEqual([]);
  });
});
