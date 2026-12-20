import { describe, expect, it } from 'vitest';
import { formatOpenBossCards, formatProfileCountLabel } from './formatters';

describe('formatOpenBossCards', () => {
  it('pluralizes Mistake Boss cards', () => {
    expect(formatOpenBossCards(0)).toBe('0 Mistake Boss cards open');
    expect(formatOpenBossCards(1)).toBe('1 Mistake Boss card open');
    expect(formatOpenBossCards(2)).toBe('2 Mistake Boss cards open');
  });
});

describe('formatProfileCountLabel', () => {
  it('uses the live subject count', () => {
    expect(formatProfileCountLabel(8)).toBe('Alle 8 Profile');
  });
});
