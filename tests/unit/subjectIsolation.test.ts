import { describe, expect, it } from 'vitest';
import { biologyHub } from '@/data/biology';
import { englishHub } from '@/data/english';
import { germanHub } from '@/data/german';
import { historyHub } from '@/data/history';
import { mathHub } from '@/data/math';
import { physicsHub } from '@/data/physics';
import { politicsHub } from '@/data/politics';
import { watHub } from '@/data/wat';
import { formatOpenBossCards } from '@/lib/formatters';
import { normalizeWorkspace, safeArray } from '@/lib/safeArray';
import type { SubjectHub } from '@/types';

const HUBS: SubjectHub[] = [
  physicsHub,
  mathHub,
  germanHub,
  biologyHub,
  politicsHub,
  watHub,
  englishHub,
  historyHub,
];

const PHYSICS_MARKERS = ['missing unit', 'cm → m', 'g → kg', 'units & formula'];

describe('Subject isolation and utilities', () => {
  it('keeps Silly-Error Drill and Teacher DNA schemas inside each subject', () => {
    for (const hub of HUBS) {
      const drillText = `${hub.sillyErrorDrill.title} ${hub.sillyErrorDrill.subtitle} ${hub.sillyErrorDrill.items.join(' ')}`.toLowerCase();
      const labels = hub.teacherPenalties.map((rule) => rule.label.toLowerCase()).join(' ');
      if (hub.id === 'physics') {
        expect(drillText).toMatch(/unit|formel|formula|cm/);
        expect(labels).toContain('missing unit');
      } else {
        for (const marker of PHYSICS_MARKERS) {
          expect(drillText).not.toContain(marker);
        }
        expect(labels).not.toContain('missing unit');
      }
      if (hub.category === 'language') {
        expect(hub.sillyErrorDrill.title.toLowerCase()).not.toContain('units & formula');
      }
    }
  });

  it('normalizes a missing English workspace without throwing', () => {
    const normalized = normalizeWorkspace({ cards: undefined as never, sources: undefined as never });
    expect(normalized.cards).toEqual([]);
    expect(safeArray(undefined).map((card) => card)).toEqual([]);
    expect(safeArray(null)).toEqual([]);
  });

  it('formats Weak Spots with singular and plural grammar', () => {
    expect(formatOpenBossCards(0)).toBe('0 Mistake Boss cards open');
    expect(formatOpenBossCards(1)).toBe('1 Mistake Boss card open');
    expect(formatOpenBossCards(2)).toBe('2 Mistake Boss cards open');
  });
});
