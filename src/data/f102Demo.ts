import type { ChatSpan } from '../types/chat';

export const HOOKE_DEMO_RAW =
  'Nice setup with F = D · s! Watch the missing cm → m conversion — always convert cm to m and attach unit N.';

export const HOOKE_DEMO_SPANS: ChatSpan[] = [
  { text: 'Nice setup with ', kind: 'plain' },
  { text: 'F = D · s', kind: 'correct', reason: 'Correct formula recalled' },
  { text: '! Watch the ', kind: 'plain' },
  { text: 'missing cm → m conversion', kind: 'mistake', reason: 'Most common test trap' },
  { text: ' — always convert cm to m and attach unit N.', kind: 'must_know', reason: 'Required for full points' },
];

export const STUDENT_ECHO_RAW = 'For Hooke\'s law I got F = 25 · 4 = 100.';
