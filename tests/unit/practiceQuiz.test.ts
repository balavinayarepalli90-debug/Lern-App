import { describe, expect, it } from 'vitest';
import { createInitialAppState } from '@/data/seedData';
import {
  buildQuestionsFromSubject,
  shuffleOptionsWithCorrectIndex,
} from '@/lib/practiceQuiz';
import {
  createInitialQuizState,
  getFirstPassMasteryCount,
  mistakeReplayReducer,
} from '@/lib/mistakeReplay';

describe('Practice Quiz shuffle, distractors, and first-try mastery', () => {
  const bio = createInitialAppState().subjects.find((s) => s.id === 'biology')!;

  it('shuffles so correctIndex is not always 0 across questions', () => {
    const questions = buildQuestionsFromSubject(bio);
    expect(questions.length).toBeGreaterThan(1);
    const indexes = questions.map((q) => q.correctIndex);
    expect(indexes.some((i) => i !== 0)).toBe(true);
    for (const q of questions) {
      expect(q.options[q.correctIndex]).toBeTruthy();
      // Full text, not mid-word truncation artifacts like "...2. Vo"
      for (const opt of q.options) {
        expect(opt.endsWith('...')).toBe(false);
        expect(opt).not.toMatch(/\.\.\.\d/);
      }
      // Distractors are not other cards' correct backs
      const otherBacks = bio.flashcards.filter((c) => c.id !== q.id).map((c) => c.backDe);
      for (let i = 0; i < q.options.length; i += 1) {
        if (i === q.correctIndex) continue;
        expect(otherBacks.includes(q.options[i])).toBe(false);
      }
    }
  });

  it('updates correctIndex after deterministic shuffle', () => {
    const { options, correctIndex } = shuffleOptionsWithCorrectIndex(
      ['CORRECT', 'wrong-a', 'wrong-b'],
      0,
      'stable-seed-xyz'
    );
    expect(options[correctIndex]).toBe('CORRECT');
    expect(options).toHaveLength(3);
  });

  it('counts first-try mastery separately from replay mastery', () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    let state = createInitialQuizState(ids);
    // Miss first two, hit next three on primary pass
    state = mistakeReplayReducer(state, {
      type: 'SELECT_OPTION',
      optionIndex: 1,
      correctIndex: 0,
      questionId: 'a',
    });
    state = mistakeReplayReducer(state, { type: 'NEXT' });
    state = mistakeReplayReducer(state, {
      type: 'SELECT_OPTION',
      optionIndex: 1,
      correctIndex: 0,
      questionId: 'b',
    });
    state = mistakeReplayReducer(state, { type: 'NEXT' });
    for (const id of ['c', 'd', 'e']) {
      state = mistakeReplayReducer(state, {
        type: 'SELECT_OPTION',
        optionIndex: 0,
        correctIndex: 0,
        questionId: id,
      });
      state = mistakeReplayReducer(state, { type: 'NEXT' });
    }
    expect(getFirstPassMasteryCount(state)).toBe(3);
    expect(state.phase).toBe('replay');
  });
});
