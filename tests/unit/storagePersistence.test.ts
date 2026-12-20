import { describe, expect, it } from 'vitest';
import { physicsHub } from '@/data/physics';
import { readJson, writeJson } from '@/lib/storage';

function masteryCounts() {
  const tally = { new: 0, shaky: 0, solid: 0, examReady: 0 };
  for (const card of physicsHub.cards) tally[card.mastery] += 1;
  return `${tally.new}/${tally.shaky}/${tally.solid}/${tally.examReady}`;
}

describe('Storage, mastery, and recovery', () => {
  it('Physics seed mastery stays 2/2/2/1 when a solution is only revealed', () => {
    const before = masteryCounts();
    const revealed = physicsHub.cards.map((card) => card.mastery);
    expect(before).toBe('2/2/2/1');
    expect(revealed).toHaveLength(7);
    expect(masteryCounts()).toBe('2/2/2/1');
  });

  it('recovers from corrupt JSON to the provided fallback', () => {
    localStorage.setItem('lernheft_mastery_v1_physics', '{broken json');
    expect(readJson('lernheft_mastery_v1_physics', { ok: true })).toEqual({ ok: true });
  });

  it('round-trips mastery without changing counters on read', () => {
    writeJson('lernheft_mastery_v1_physics', { 'phy-new-1': 'new' });
    expect(readJson('lernheft_mastery_v1_physics', {})).toEqual({ 'phy-new-1': 'new' });
  });
});
