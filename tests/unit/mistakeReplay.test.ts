import { describe, expect, it } from 'vitest';
import {
  createInitialQuizState,
  mistakeReplayReducer,
} from '../../src/lib/mistakeReplay';

describe('Mistake Replay reducer', () => {
  it('completes directly when all questions are answered correctly on first pass', () => {
    let state = createInitialQuizState(['q1', 'q2']);
    state = mistakeReplayReducer(state, {
      type: 'SELECT_OPTION',
      optionIndex: 0,
      correctIndex: 0,
      questionId: 'q1',
    });
    expect(state.masteredIds).toEqual(['q1']);
    expect(state.missedIds).toEqual([]);

    state = mistakeReplayReducer(state, { type: 'NEXT' });
    expect(state.cursor).toBe(1);
    expect(state.phase).toBe('primary');

    state = mistakeReplayReducer(state, {
      type: 'SELECT_OPTION',
      optionIndex: 1,
      correctIndex: 1,
      questionId: 'q2',
    });
    state = mistakeReplayReducer(state, { type: 'NEXT' });
    expect(state.phase).toBe('complete');
  });

  it('queues missed and revealed questions into the automatic Previous mistake replay loop', () => {
    let state = createInitialQuizState(['q1', 'q2', 'q3']);

    // Miss q1
    state = mistakeReplayReducer(state, {
      type: 'SELECT_OPTION',
      optionIndex: 2,
      correctIndex: 0,
      questionId: 'q1',
    });
    expect(state.missedIds).toEqual(['q1']);
    state = mistakeReplayReducer(state, { type: 'NEXT' });

    // Correct q2
    state = mistakeReplayReducer(state, {
      type: 'SELECT_OPTION',
      optionIndex: 0,
      correctIndex: 0,
      questionId: 'q2',
    });
    state = mistakeReplayReducer(state, { type: 'NEXT' });

    // Reveal q3 (counts as missed)
    state = mistakeReplayReducer(state, { type: 'REVEAL', questionId: 'q3' });
    expect(state.missedIds).toEqual(['q1', 'q3']);

    // Advance -> enters replay phase with only ['q1', 'q3']
    state = mistakeReplayReducer(state, { type: 'NEXT' });
    expect(state.phase).toBe('replay');
    expect(state.queue).toEqual(['q1', 'q3']);
    expect(state.cursor).toBe(0);

    // Fix q1 and q3 in replay
    state = mistakeReplayReducer(state, {
      type: 'SELECT_OPTION',
      optionIndex: 0,
      correctIndex: 0,
      questionId: 'q1',
    });
    state = mistakeReplayReducer(state, { type: 'NEXT' });
    state = mistakeReplayReducer(state, {
      type: 'SELECT_OPTION',
      optionIndex: 0,
      correctIndex: 0,
      questionId: 'q3',
    });
    state = mistakeReplayReducer(state, { type: 'NEXT' });

    expect(state.phase).toBe('complete');
    expect(state.replayedIds).toEqual(['q1', 'q3']);
    expect(state.missedIds).toEqual([]);
  });

  it('supports Hint toggle and Rule-out elimination before answering', () => {
    let state = createInitialQuizState(['q1']);
    state = mistakeReplayReducer(state, { type: 'TOGGLE_HINT' });
    expect(state.hintShown).toBe(true);

    state = mistakeReplayReducer(state, { type: 'RULE_OUT', optionIndex: 2 });
    expect(state.eliminatedOptions).toEqual([2]);
  });
});
