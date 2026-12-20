import { describe, expect, it } from 'vitest';
import { validateMessageSpans } from './spanValidator';

describe('validateMessageSpans', () => {
  it('keeps joined marked spans', () => {
    const result = validateMessageSpans('unit N', [
      { text: 'unit N', kind: 'must_know' },
    ]);
    expect(result.fallbackPlain).toBe(false);
    expect(result.spans[0]?.reason).toBe('Required for full points');
  });

  it('falls back on unknown kinds or mismatched text', () => {
    expect(validateMessageSpans('abc', [{ text: 'abc', kind: 'glow' }]).fallbackPlain).toBe(true);
    expect(validateMessageSpans('abc', [{ text: 'ab', kind: 'plain' }]).fallbackPlain).toBe(true);
  });
});
