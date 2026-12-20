import { describe, expect, it } from 'vitest';
import { SUBJECT_SCHEMAS } from '@/data/subjectSchemas';
import { formatOpenBossCards } from '@/lib/formatters';
import { safeArray } from '@/lib/safeArray';

const PHYSICS_DRILL_MARKERS = ['units & formula', 'cm→m', 'g→kg→n', 'arrow labels'];

describe('Subject isolation and utilities', () => {
  it('keeps Silly-Error Drill and Teacher DNA schemas inside each subject', () => {
    for (const schema of Object.values(SUBJECT_SCHEMAS)) {
      const drillText =
        `${schema.sillyErrorDrill.title} ${schema.sillyErrorDrill.subtitle} ${schema.sillyErrorDrill.items.join(' ')}`.toLowerCase();
      const labels = schema.teacherPenalties.map((rule) => rule.label.toLowerCase()).join(' ');
      if (schema.id === 'physics') {
        expect(drillText).toMatch(/unit|formel|formula|cm/);
        expect(labels).toContain('missing unit');
      } else {
        for (const marker of PHYSICS_DRILL_MARKERS) {
          expect(drillText).not.toContain(marker);
        }
        expect(schema.sillyErrorDrill.title.toLowerCase()).not.toContain('units & formula');
      }
      if (schema.id === 'english') {
        expect(labels).not.toContain('missing unit');
        expect(labels).not.toContain('antwortsatz');
        expect(labels).not.toContain('sketch');
        expect(schema.hasNumericGrade).toBe(false);
      }
      if (schema.category === 'language') {
        expect(schema.sillyErrorDrill.title.toLowerCase()).not.toContain('formula');
      }
    }
  });

  it('normalizes missing arrays without throwing', () => {
    expect(safeArray(undefined).map((card) => card)).toEqual([]);
    expect(safeArray(null)).toEqual([]);
  });

  it('formats Weak Spots with singular and plural grammar', () => {
    expect(formatOpenBossCards(0)).toBe('0 Mistake Boss cards open');
    expect(formatOpenBossCards(1)).toBe('1 Mistake Boss card open');
    expect(formatOpenBossCards(2)).toBe('2 Mistake Boss cards open');
  });
});
