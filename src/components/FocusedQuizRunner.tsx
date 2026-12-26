import React, { useMemo, useReducer, useState } from 'react';
import { BookmarkPlus, CheckCircle2, RotateCcw } from 'lucide-react';
import type { LanguageMode, SubjectHub } from '../types/study';
import {
  createInitialQuizState,
  getFirstPassMasteryCount,
  mistakeReplayReducer,
  type QuizQuestionItem,
} from '../lib/mistakeReplay';
import { buildQuestionsFromSubject } from '../lib/practiceQuiz';

interface FocusedQuizRunnerProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  onExportToFlashcards?: (frontDe: string, backDe: string) => void;
  onExit?: () => void;
}

export { buildQuestionsFromSubject };

export const FocusedQuizRunner: React.FC<FocusedQuizRunnerProps> = ({
  subject,
  languageMode,
  onExportToFlashcards,
}) => {
  const isDe = languageMode === 'de_only';
  const questions = useMemo(() => buildQuestionsFromSubject(subject), [subject]);
  const [state, dispatch] = useReducer(
    mistakeReplayReducer,
    questions.map((q) => q.id),
    createInitialQuizState
  );
  const [streak, setStreak] = useState(0);
  const [exportedNotice, setExportedNotice] = useState(false);

  const currentId = state.queue[state.cursor];
  const currentQ = questions.find((q) => q.id === currentId) ?? questions[0];
  const isCorrect = state.selectedOption === currentQ?.correctIndex;
  const firstPassCorrect = getFirstPassMasteryCount(state);

  const mistakeItems = useMemo(
    () =>
      state.missedIds
        .map((id) => questions.find((q) => q.id === id))
        .filter((q): q is QuizQuestionItem => Boolean(q)),
    [state.missedIds, questions]
  );

  return (
    <section aria-label="Practice Quiz" className="animate-page-enter">
      <div className="g2" style={{ alignItems: 'start' }}>
        <div className="lh-card">
          {state.phase === 'complete' ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-8 h-8 mx-auto" style={{ color: 'var(--sage)' }} />
              <h2 className="font-serif text-[22px] m-0" style={{ color: 'var(--ink)' }}>
                {isDe ? 'Quiz abgeschlossen' : 'Quiz & Mistake Replay Complete'}
              </h2>
              <p className="text-sm m-0" style={{ color: 'var(--muted)' }}>
                {firstPassCorrect}/{questions.length}{' '}
                {isDe ? 'im ersten Versuch' : 'first try'}
                {' · '}
                {state.replayedIds.length}{' '}
                {isDe ? 'Fehler nachgearbeitet' : 'mistakes replayed & fixed'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setStreak(0);
                  setExportedNotice(false);
                  dispatch({ type: 'RESET', questionIds: questions.map((q) => q.id) });
                }}
                className="lh-btn primary sm min-h-[44px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isDe ? 'Nochmal üben' : 'Practice Again'}</span>
              </button>
            </div>
          ) : (
            currentQ && (
              <>
                <div className="flex justify-between items-center gap-2 flex-wrap mb-3">
                  <span className="lh-badge slate">
                    {state.phase === 'replay' ? 'Replay · ' : ''}Question {state.cursor + 1} of{' '}
                    {state.queue.length}
                  </span>
                  <span className="lh-badge sage">{streak > 0 ? `In a row: ${streak}` : 'Steady pace'}</span>
                </div>

                <h2
                  className="font-serif text-[20px] leading-snug m-0 mb-3.5"
                  style={{ color: 'var(--ink)' }}
                >
                  {isDe ? currentQ.promptDe : currentQ.promptEn}
                </h2>

                <div className="flex flex-col gap-2">
                  {currentQ.options.map((opt, idx) => {
                    const eliminated = state.eliminatedOptions.includes(idx);
                    const selected = state.selectedOption === idx;
                    const showCorrect = state.revealed && idx === currentQ.correctIndex;
                    const showWrong = state.revealed && selected && idx !== currentQ.correctIndex;
                    const cls = showCorrect
                      ? 'correct'
                      : showWrong
                        ? 'wrong'
                        : eliminated
                          ? 'ruled'
                          : '';
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={state.revealed || eliminated}
                        onClick={() => {
                          if (idx === currentQ.correctIndex) setStreak((s) => s + 1);
                          else setStreak(0);
                          dispatch({
                            type: 'SELECT_OPTION',
                            optionIndex: idx,
                            correctIndex: currentQ.correctIndex,
                            questionId: currentQ.id,
                          });
                        }}
                        className={`quiz-opt min-h-[44px] ${cls}`}
                      >
                        <strong>{String.fromCharCode(65 + idx)}.</strong>
                        <span className="text-[13.5px] leading-snug break-words whitespace-normal text-left">
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {state.hintShown && (
                  <div
                    className="mt-3 rounded-[8px] border px-3 py-2 text-[13px]"
                    style={{
                      background: 'var(--paper-subtle)',
                      borderColor: 'var(--border)',
                      color: 'var(--muted)',
                    }}
                  >
                    <strong>{isDe ? 'Hinweis:' : 'Hint:'}</strong>{' '}
                    {isDe ? currentQ.hintDe : currentQ.hintEn}
                  </div>
                )}

                {state.revealed && (
                  <div
                    className="mt-3 rounded-[8px] px-3 py-2.5 text-[13px] space-y-1.5"
                    style={{
                      background: isCorrect ? 'var(--sage-soft)' : 'var(--red-soft)',
                      color: isCorrect ? 'var(--sage)' : 'var(--red)',
                    }}
                  >
                    <div className="font-bold">
                      {isCorrect
                        ? isDe
                          ? 'Richtig!'
                          : 'Correct!'
                        : isDe
                          ? 'Für Mistake Replay gespeichert.'
                          : 'Saved to Mistake Replay.'}
                    </div>
                    <div style={{ color: 'var(--ink)' }}>
                      {isDe ? currentQ.explanationDe : currentQ.explanationEn}
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--muted)' }}>
                      {currentQ.sourceCitation}
                    </div>
                  </div>
                )}

                <div className="flex justify-between gap-2 mt-3.5 flex-wrap">
                  <div className="flex gap-2 flex-wrap">
                    <button
                      type="button"
                      className="lh-btn sm min-h-[44px]"
                      onClick={() => dispatch({ type: 'TOGGLE_HINT' })}
                    >
                      {isDe ? 'Hinweis' : 'Hint'}
                    </button>
                    <button
                      type="button"
                      className="lh-btn sm min-h-[44px]"
                      disabled={state.revealed}
                      onClick={() => {
                        const wrongIdx = currentQ.options.findIndex(
                          (_, i) => i !== currentQ.correctIndex && !state.eliminatedOptions.includes(i)
                        );
                        if (wrongIdx >= 0) dispatch({ type: 'RULE_OUT', optionIndex: wrongIdx });
                      }}
                    >
                      {isDe ? '1 ausschließen' : 'Rule out 1'}
                    </button>
                    {onExportToFlashcards && state.revealed && (
                      <button
                        type="button"
                        className="lh-btn sm min-h-[44px]"
                        onClick={() => {
                          onExportToFlashcards(currentQ.promptDe, currentQ.explanationDe);
                          setExportedNotice(true);
                        }}
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>
                          {exportedNotice
                            ? isDe
                              ? 'Gespeichert'
                              : 'Saved'
                            : isDe
                              ? 'Als Karte speichern'
                              : 'Save to Flashcards'}
                        </span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    className="lh-btn primary sm min-h-[44px]"
                    disabled={!state.revealed}
                    onClick={() => {
                      setExportedNotice(false);
                      dispatch({ type: 'NEXT' });
                    }}
                  >
                    {isDe ? 'Weiter' : 'Next'}
                  </button>
                </div>
              </>
            )
          )}
        </div>

        <div className="lh-card">
          <strong className="font-serif text-[18px]" style={{ color: 'var(--ink)' }}>
            {isDe ? 'Mistake-Replay-Warteschlange' : 'Mistake Replay Queue'}
          </strong>
          <p className="text-[13.5px] my-1.5" style={{ color: 'var(--muted)' }}>
            {isDe
              ? 'Falsche Antworten landen hier, damit du vor der LEK nur die schwierigen Fragen noch einmal übst.'
              : 'Any question you miss gets saved here so you can retry only the tricky ones before your test.'}
          </p>
          <div className="text-[13.5px] space-y-1.5 pt-1" style={{ color: 'var(--muted)' }}>
            {mistakeItems.length === 0 ? (
              <span>
                {isDe
                  ? 'Bisher keine Fehler – weiter so!'
                  : 'Zero mistakes so far - keep going!'}
              </span>
            ) : (
              mistakeItems.map((m) => (
                <div
                  key={m.id}
                  className="rounded-[8px] border px-2.5 py-2 text-[13px]"
                  style={{
                    borderColor: 'var(--border)',
                    background: 'var(--paper-subtle)',
                    color: 'var(--ink)',
                  }}
                >
                  • {isDe ? m.promptDe : m.promptEn}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
