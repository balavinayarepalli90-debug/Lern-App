import React, { useMemo, useReducer, useState } from 'react';
import { BookmarkPlus, CheckCircle2, RotateCcw } from 'lucide-react';
import type { LanguageMode, SubjectHub } from '../types/study';
import {
  createInitialQuizState,
  mistakeReplayReducer,
  type QuizQuestionItem,
} from '../lib/mistakeReplay';

interface FocusedQuizRunnerProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  onExportToFlashcards?: (frontDe: string, backDe: string) => void;
  onExit?: () => void;
}

function buildQuestionsFromSubject(subject: SubjectHub): QuizQuestionItem[] {
  const cards = subject.flashcards.slice(0, 5);
  if (cards.length === 0) {
    return [
      {
        id: `q-${subject.id}-0`,
        promptDe: `Welcher Grundsatz gilt im Thema "${subject.unitName}"?`,
        promptEn: `Which core rule applies in "${subject.unitName}"?`,
        options: [
          'Fachbegriff + Gesetz + Einheit im Antwortsatz angeben',
          'Nur eine Zahl ohne Einheit notieren',
          'Alltagssprache ohne Begründung verwenden',
        ],
        correctIndex: 0,
        hintDe: 'Denke an die typische Bewertungsregel im Gymnasium.',
        hintEn: 'Think of the standard German Gymnasium rubric.',
        explanationDe: 'Volle Punkte verlangen Fachbegriff, Rechenweg/Gesetz und vollständigen Antwortsatz.',
        explanationEn: 'Full marks require exact Fachbegriffe, method/law, and a complete sentence.',
        sourceCitation: subject.sources[0]?.shortCitation || 'Heft S. 1',
        teacherDnaNote: subject.teacherDna.recurringPatterns[0],
      },
    ];
  }

  return cards.map((card, idx) => {
    const distractors = [
      cards[(idx + 1) % cards.length]?.backDe || 'Nur die Skizze ohne Beschriftung abgeben.',
      cards[(idx + 2) % cards.length]?.backDe || 'Alltagswort statt Fachbegriff reicht immer aus.',
    ].filter((d) => d !== card.backDe);
    const options = [
      card.backDe.slice(0, 140),
      (distractors[0] || 'Einheit und Rechenweg können weggelassen werden.').slice(0, 140),
      (distractors[1] || 'Gilt nur ohne Berücksichtigung der Aufgabenstellung.').slice(0, 140),
    ];
    return {
      id: card.id,
      promptDe: card.frontDe,
      promptEn: card.frontEn,
      options,
      correctIndex: 0,
      hintDe: card.hint1De,
      hintEn: card.hint1En,
      explanationDe: card.backDe,
      explanationEn: card.backEn,
      sourceCitation: card.sourceCitation,
      teacherDnaNote: subject.teacherDna.recurringPatterns[0],
    };
  });
}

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
                {state.masteredIds.length} mastered · {state.replayedIds.length} mistakes replayed &amp; fixed
              </p>
              <button
                type="button"
                onClick={() => {
                  setStreak(0);
                  setExportedNotice(false);
                  dispatch({ type: 'RESET', questionIds: questions.map((q) => q.id) });
                }}
                className="lh-btn primary sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Practice Again</span>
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
                  <span className="lh-badge sage">Streak: {streak}</span>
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
                        className={`quiz-opt ${cls}`}
                      >
                        <strong>{String.fromCharCode(65 + idx)}.</strong>
                        <span className="text-[13.5px] leading-snug">{opt}</span>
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
                    <strong>Hint:</strong> {isDe ? currentQ.hintDe : currentQ.hintEn}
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
                      {isCorrect ? 'Correct!' : 'Saved to Mistake Replay.'}
                    </div>
                    <div style={{ color: 'var(--ink)' }}>
                      {isDe ? currentQ.explanationDe : currentQ.explanationEn}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
                        [{currentQ.sourceCitation}]
                      </span>
                      <button
                        type="button"
                        data-compact-target="true"
                        onClick={() => {
                          onExportToFlashcards?.(currentQ.promptDe, currentQ.explanationDe);
                          setExportedNotice(true);
                        }}
                        className="mini-act inline-flex items-center gap-1"
                        style={{ borderColor: 'var(--border-strong)', background: 'var(--paper)' }}
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>{exportedNotice ? 'Saved' : 'Save to Flashcards'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-between gap-2 mt-3.5 flex-wrap">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'TOGGLE_HINT' })}
                      className="lh-btn sm"
                    >
                      Hint
                    </button>
                    <button
                      type="button"
                      disabled={state.revealed}
                      onClick={() => {
                        const wrongIdx = currentQ.options.findIndex(
                          (_, i) => i !== currentQ.correctIndex && !state.eliminatedOptions.includes(i)
                        );
                        if (wrongIdx >= 0) dispatch({ type: 'RULE_OUT', optionIndex: wrongIdx });
                      }}
                      className="lh-btn sm"
                    >
                      Rule out 1
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!state.revealed}
                    onClick={() => {
                      setExportedNotice(false);
                      dispatch({ type: 'NEXT' });
                    }}
                    className="lh-btn primary sm"
                  >
                    Next
                  </button>
                </div>
              </>
            )
          )}
        </div>

        <div className="lh-card">
          <strong className="font-serif text-[18px]" style={{ color: 'var(--ink)' }}>
            Mistake Replay Queue
          </strong>
          <p className="text-[13.5px] my-1.5" style={{ color: 'var(--muted)' }}>
            Any question you miss gets saved here so you can retry only the tricky ones before your
            test.
          </p>
          <div className="text-[13.5px] space-y-1.5 pt-1" style={{ color: 'var(--muted)' }}>
            {mistakeItems.length === 0 ? (
              <span>Zero mistakes so far — keep going!</span>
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
