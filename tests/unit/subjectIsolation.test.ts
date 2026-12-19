import { describe, expect, it } from 'vitest';
import { PHYSICS_ONLY_DRILL, PHYSICS_PENALTIES, SUBJECTS } from '@/data/subjects';
import { normalizeCards, normalizeSubject } from '@/lib/normalizeWorkspace';
import { pluralizeCard } from '@/lib/pluralize';
import { safeArray } from '@/lib/safeArray';
import { SUBJECTS as HUBS } from '@/data/subjects';

describe('Subject isolation and utilities', () => {
  it('keeps Silly-Error Drill and Teacher DNA schemas inside each subject category', () => {
    for (const subject of SUBJECTS) {
      const drillText = subject.drills.map((drill) => `${drill.title} ${drill.body}`).join(' ');
      if (subject.id !== 'physics') {
        expect(drillText.toLowerCase()).not.toContain(PHYSICS_ONLY_DRILL);
        expect(subject.drills.every((drill) => drill.category === subject.category || subject.category === 'stem')).toBe(true);
      } else {
        expect(drillText.toLowerCase()).toContain(PHYSICS_ONLY_DRILL);
      }
      const labels = subject.penalties.map((rule) => rule.label);
      if (subject.id === 'english') {
        for (const banned of PHYSICS_PENALTIES) {
          expect(labels).not.toContain(banned);
        }
      }
      if (subject.category !== 'stem') {
        expect(labels).not.toContain('Missing Unit');
        expect(labels).not.toContain('Sketch');
      }
    }
  });

  it('English workspace survives undefined cards, hints, and sources', () => {
    const english = HUBS.find((subject) => subject.id === 'english')!;
    expect(() => normalizeCards(undefined)).not.toThrow();
    expect(normalizeCards(undefined)).toEqual([]);
    const normalized = normalizeSubject(
      { ...english, cards: undefined as never, sources: undefined as never, drills: undefined as never },
      english,
    );
    expect(normalized.cards.length).toBeGreaterThan(0);
    expect(() => normalized.cards.flatMap((card) => card.hints)).not.toThrow();
  });

  it('safeArray handles undefined and null', () => {
    expect(safeArray(undefined)).toEqual([]);
    expect(safeArray(null)).toEqual([]);
    expect(safeArray([1, 2])).toEqual([1, 2]);
  });

  it('formats Weak Spots singular and plural', () => {
    expect(pluralizeCard(0)).toBe('0 Mistake Boss cards open');
    expect(pluralizeCard(1)).toBe('1 Mistake Boss card open');
    expect(pluralizeCard(2)).toBe('2 Mistake Boss cards open');
  });
});
