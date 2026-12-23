import { describe, expect, it } from 'vitest';
import {
  demoModeAvailable,
  extractMustKnow,
  parseTutorPayload,
  preserveStudentRawText,
  validateChatSpans,
} from '@/lib/spanValidator';
import type { ChatSpan } from '@/types/chat';

const HOOKE_DEMO_RAW =
  'Nice setup with F = D · s! Watch the missing cm → m conversion — always convert cm to m and attach unit N.';

const HOOKE_DEMO_SPANS: ChatSpan[] = [
  { text: 'Nice setup with ', kind: 'plain' },
  { text: 'F = D · s', kind: 'correct', reason: 'Correct formula recalled' },
  { text: '! Watch the ', kind: 'plain' },
  { text: 'missing cm → m conversion', kind: 'mistake', reason: 'Most common test trap' },
  { text: ' — always convert cm to m and attach unit N.', kind: 'must_know', reason: 'Required for full points' },
];

const STUDENT_ECHO_RAW = "For Hooke's law I got F = 25 · 4 = 100.";

describe('F102 spanValidator', () => {
  it('accepts a valid 4-kind span array when joined text matches', () => {
    const result = validateChatSpans(HOOKE_DEMO_RAW, HOOKE_DEMO_SPANS);
    expect(result.fallbackPlain).toBe(false);
    expect(result.spans.map((span) => span.text).join('')).toBe(HOOKE_DEMO_RAW);
  });

  it('rejects a broken join and falls back to plain text', () => {
    const result = validateChatSpans(HOOKE_DEMO_RAW, [{ text: 'Nice setup', kind: 'plain' }]);
    expect(result.fallbackPlain).toBe(true);
    expect(result.spans).toEqual([{ text: HOOKE_DEMO_RAW, kind: 'plain' }]);
  });

  it('coerces unknown kinds to plain and drops empty marked spans', () => {
    const raw = 'Keep this';
    const result = validateChatSpans(raw, [
      { text: 'Keep ', kind: 'highlight_yellow' },
      { text: '', kind: 'must_know' },
      { text: 'this', kind: 'plain' },
    ]);
    expect(result.spans.every((span) => span.kind === 'plain')).toBe(true);
    expect(result.spans.some((span) => span.text === '')).toBe(false);
  });

  it('caps marked spans at 6 and converts the rest to plain', () => {
    const parts = Array.from({ length: 11 }, (_, i) => `m${i}`);
    const raw = parts.join('');
    const spans: ChatSpan[] = parts.map((text) => ({ text, kind: 'must_know', reason: 'rule' }));
    const result = validateChatSpans(raw, spans);
    expect(result.spans.filter((span) => span.kind === 'must_know')).toHaveLength(6);
    expect(result.spans.filter((span) => span.kind === 'plain')).toHaveLength(5);
    expect(result.trimmed).toBe(true);
  });

  it('injects default reasons when a marked span has none', () => {
    const raw = 'unit N';
    const result = validateChatSpans(raw, [{ text: 'unit N', kind: 'must_know' }]);
    expect(result.spans[0].reason).toBe('Required for full points');
  });

  it('preserves raw student text immutably', () => {
    const message = { id: 's1', role: 'student' as const, rawText: STUDENT_ECHO_RAW, spans: [] };
    const next = preserveStudentRawText(message, [{ text: STUDENT_ECHO_RAW, kind: 'mistake' }]);
    expect(next.rawText).toBe(STUDENT_ECHO_RAW);
    expect(message.rawText).toBe(STUDENT_ECHO_RAW);
  });

  it('falls back cleanly on malformed JSON', () => {
    const result = parseTutorPayload('{truncated', 'Plain tutor text');
    expect(result.marksUnavailable).toBe(true);
    expect(result.retryMarks).toBe(true);
    expect(result.spans[0].text).toBe('Plain tutor text');
  });

  it('runs demo mode with no API key and extracts must-know spans verbatim', () => {
    expect(demoModeAvailable('')).toBe(true);
    expect(demoModeAvailable(undefined)).toBe(true);
    const result = validateChatSpans(HOOKE_DEMO_RAW, HOOKE_DEMO_SPANS);
    expect(extractMustKnow(result.spans)).toEqual([' — always convert cm to m and attach unit N.']);
  });
});
