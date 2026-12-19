import { describe, expect, it } from 'vitest';
import { countMastery, formatMastery, revealSolution } from '@/lib/mastery';
import { loadState, migrateState, saveState, STORAGE_KEY } from '@/lib/storage';

describe('Storage, mastery, and recovery', () => {
  it('Show Solution does not mutate mastery counters', () => {
    const counts = countMastery(['new', 'new', 'shaky', 'shaky', 'solid', 'solid', 'examReady']);
    expect(formatMastery(counts)).toBe('2/2/2/1');
    expect(formatMastery(revealSolution(counts))).toBe('2/2/2/1');
  });

  it('recovers from corrupt JSON to the demo seed', () => {
    const storage = {
      getItem: () => '{broken json',
    };
    const state = loadState(storage);
    expect(state.subjectId).toBe('physics');
    expect(state.version).toBe(2);
  });

  it('migrates a legacy v1 object with default origin and spans', () => {
    const migrated = migrateState({
      subjectId: 'biology',
      sources: [{ id: 'legacy-1' }],
    });
    expect(migrated.version).toBe(2);
    expect(migrated.sources[0].origin).toBe('teacher');
    expect(migrated.sources[0].spans).toEqual([]);
  });

  it('falls back to memory when localStorage throws QuotaExceededError', () => {
    const storage = {
      setItem: () => {
        throw new DOMException('quota', 'QuotaExceededError');
      },
    };
    const result = saveState(
      {
        version: 2,
        subjectId: 'physics',
        toolId: 'workspace',
        language: 'bilingual',
        theme: 'light',
        cardIndex: 0,
        mastery: [],
        strictness: 97.5,
        sources: [],
      },
      storage,
    );
    expect(result.ok).toBe(false);
    expect(result.warning).toMatch(/memory/i);
    expect(STORAGE_KEY).toBe('lernheft.v2');
  });
});
