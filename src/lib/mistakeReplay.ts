/**
 * Pure deterministic Mistake Replay reducer for FocusedQuizRunner.
 * Tracks answered questions, queues missed items for an automatic
 * "Previous mistake" replay loop at the end, and supports Hint / Rule-out / Reveal.
 */

export interface QuizQuestionItem {
  id: string;
  promptDe: string;
  promptEn: string;
  options: string[];
  correctIndex: number;
  hintDe: string;
  hintEn: string;
  explanationDe: string;
  explanationEn: string;
  sourceCitation: string;
  teacherDnaNote?: string;
}

export interface MistakeReplayState {
  queue: string[];
  cursor: number;
  phase: 'primary' | 'replay' | 'complete';
  missedIds: string[];
  masteredIds: string[];
  /** Question IDs answered correctly on the first primary pass (before replay). */
  firstPassCorrectIds: string[];
  replayedIds: string[];
  selectedOption: number | null;
  revealed: boolean;
  eliminatedOptions: number[];
  hintShown: boolean;
}

export type MistakeReplayAction =
  | { type: 'RESET'; questionIds: string[] }
  | { type: 'SELECT_OPTION'; optionIndex: number; correctIndex: number; questionId: string }
  | { type: 'REVEAL'; questionId: string }
  | { type: 'TOGGLE_HINT' }
  | { type: 'RULE_OUT'; optionIndex: number }
  | { type: 'NEXT' };

export function createInitialQuizState(questionIds: string[]): MistakeReplayState {
  return {
    queue: [...questionIds],
    cursor: 0,
    phase: questionIds.length === 0 ? 'complete' : 'primary',
    missedIds: [],
    masteredIds: [],
    firstPassCorrectIds: [],
    replayedIds: [],
    selectedOption: null,
    revealed: false,
    eliminatedOptions: [],
    hintShown: false,
  };
}

export function getFirstPassMasteryCount(state: MistakeReplayState): number {
  return state.firstPassCorrectIds.length;
}

export function mistakeReplayReducer(
  state: MistakeReplayState,
  action: MistakeReplayAction
): MistakeReplayState {
  switch (action.type) {
    case 'RESET':
      return createInitialQuizState(action.questionIds);

    case 'TOGGLE_HINT':
      return { ...state, hintShown: !state.hintShown };

    case 'RULE_OUT': {
      if (state.revealed) return state;
      const exists = state.eliminatedOptions.includes(action.optionIndex);
      return {
        ...state,
        eliminatedOptions: exists
          ? state.eliminatedOptions.filter((i) => i !== action.optionIndex)
          : [...state.eliminatedOptions, action.optionIndex],
      };
    }

    case 'REVEAL': {
      if (state.revealed) return state;
      const missedIds = state.missedIds.includes(action.questionId)
        ? state.missedIds
        : [...state.missedIds, action.questionId];
      return {
        ...state,
        revealed: true,
        missedIds,
      };
    }

    case 'SELECT_OPTION': {
      if (state.revealed) return state;
      const isCorrect = action.optionIndex === action.correctIndex;
      const masteredIds = isCorrect
        ? Array.from(new Set([...state.masteredIds, action.questionId]))
        : state.masteredIds;
      const missedIds = isCorrect
        ? state.missedIds.filter((id) => id !== action.questionId)
        : Array.from(new Set([...state.missedIds, action.questionId]));
      const firstPassCorrectIds =
        state.phase === 'primary' && isCorrect
          ? Array.from(new Set([...state.firstPassCorrectIds, action.questionId]))
          : state.firstPassCorrectIds;
      const replayedIds =
        state.phase === 'replay' && isCorrect
          ? Array.from(new Set([...state.replayedIds, action.questionId]))
          : state.replayedIds;

      return {
        ...state,
        selectedOption: action.optionIndex,
        revealed: true,
        masteredIds,
        missedIds,
        firstPassCorrectIds,
        replayedIds,
      };
    }

    case 'NEXT': {
      const nextCursor = state.cursor + 1;
      if (nextCursor < state.queue.length) {
        return {
          ...state,
          cursor: nextCursor,
          selectedOption: null,
          revealed: false,
          eliminatedOptions: [],
          hintShown: false,
        };
      }
      // End of current pass: if there are still missed questions, enter/continue replay loop
      if (state.missedIds.length > 0) {
        return {
          ...state,
          queue: [...state.missedIds],
          cursor: 0,
          phase: 'replay',
          selectedOption: null,
          revealed: false,
          eliminatedOptions: [],
          hintShown: false,
        };
      }
      return {
        ...state,
        phase: 'complete',
        selectedOption: null,
        revealed: false,
        eliminatedOptions: [],
        hintShown: false,
      };
    }

    default:
      return state;
  }
}
