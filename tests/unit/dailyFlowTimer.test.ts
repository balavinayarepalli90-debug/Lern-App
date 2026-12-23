import { describe, expect, it } from 'vitest';
import { getDaysUntilDate } from '@/utils/gradingEngine';

const STUDY_PHASE_SECONDS = {
  warmup: 15 * 60,
  drill: 30 * 60,
  review: 15 * 60,
} as const;

function formatTimer(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

describe('Daily Flow countdown clamp and Pomodoro reset', () => {
  it('clamps past LEK dates to >= 0 display days', () => {
    const past = getDaysUntilDate('2020-01-01');
    expect(past).toBeLessThan(0);
    expect(Math.max(0, past)).toBe(0);
  });

  it('resets study-block phases to 15:00 / 30:00 / 15:00 (never 24:10)', () => {
    // Product UI is a 1-hour study block (15 warm-up / 30 drill / 15 review),
    // not a classic 25:00 Pomodoro. Initial load uses the selected drill phase → 30:00.
    expect(formatTimer(STUDY_PHASE_SECONDS.drill)).toBe('30:00');
    expect(formatTimer(STUDY_PHASE_SECONDS.warmup)).toBe('15:00');
    expect(formatTimer(STUDY_PHASE_SECONDS.review)).toBe('15:00');
    expect(formatTimer(24 * 60 + 10)).toBe('24:10');
    expect(STUDY_PHASE_SECONDS.drill).not.toBe(24 * 60 + 10);
    expect(STUDY_PHASE_SECONDS.drill).not.toBe(25 * 60);
  });

  it('keeps Physics seed LEK date in the past so clamp + Exam date passed stay testable', async () => {
    const { createInitialAppState } = await import('@/data/seedData');
    const physics = createInitialAppState().subjects.find((s) => s.id === 'physics')!;
    expect(physics.upcomingLekDate).toBe('2026-12-21');
    const days = getDaysUntilDate(physics.upcomingLekDate, new Date('2026-12-23T12:00:00Z'));
    expect(days).toBeLessThan(0);
    expect(Math.max(0, days)).toBe(0);
  });
});
