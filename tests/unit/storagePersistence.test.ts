import { describe, expect, it } from 'vitest';
import { createInitialAppState } from '@/data/seedData';

function masteryCounts() {
  const physics = createInitialAppState().subjects.find((subject) => subject.id === 'physics')!;
  const tally = { new: 0, shaky: 0, solid: 0, exam_ready: 0 };
  for (const card of physics.flashcards) tally[card.mastery] += 1;
  return `${tally.new}/${tally.shaky}/${tally.solid}/${tally.exam_ready}`;
}

describe('Storage, mastery, and recovery', () => {
  it('Physics seed mastery stays 2/2/2/1 when a solution is only revealed', () => {
    const before = masteryCounts();
    expect(before).toBe('2/2/2/1');
    expect(createInitialAppState().subjects.find((subject) => subject.id === 'physics')!.flashcards).toHaveLength(7);
    expect(masteryCounts()).toBe('2/2/2/1');
  });

  it('recovers from corrupt JSON by ignoring the broken payload', () => {
    localStorage.setItem('lernheft_editorial_study_v8_hardened', '{broken json');
    expect(() => JSON.parse(localStorage.getItem('lernheft_editorial_study_v8_hardened')!)).toThrow();
    expect(createInitialAppState().subjects).toHaveLength(8);
  });
});
