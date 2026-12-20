export interface DemoChatSpan {
  text: string;
  kind: 'plain' | 'correct' | 'mistake' | 'must_know' | 'teacher_tip';
  reason?: string;
}

export const HOOKE_DEMO_RAW =
  'Nice setup with F = D · s! Watch the missing cm → m conversion — always convert cm to m and attach unit N.';

export const HOOKE_DEMO_SPANS: DemoChatSpan[] = [
  { text: 'Nice setup with ', kind: 'plain' },
  { text: 'F = D · s', kind: 'correct', reason: 'Hooke base equation stated cleanly.' },
  { text: '! Watch the ', kind: 'plain' },
  { text: 'missing cm → m conversion', kind: 'mistake', reason: 'Unit mismatch costs −0.5 P.' },
  { text: ' — always convert cm to m and attach unit N.', kind: 'must_know', reason: 'Teacher DNA requires SI units on every final answer.' },
];
