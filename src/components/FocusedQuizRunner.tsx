import React, { useMemo, useReducer, useState } from 'react';
import { ArrowLeft, CheckCircle2, HelpCircle, Eye, RotateCcw, BookmarkPlus, XCircle } from 'lucide-react';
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
  onExit: () => void;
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
  onExit,
}) => {
  const isDe = languageMode === 'de_only';
  const questions = useMemo(() => buildQuestionsFromSubject(subject), [subject]);
  const [state, dispatch] = useReducer(
    mistakeReplayReducer,
    questions.map((q) => q.id),
    createInitialQuizState
  );
  const [exportedNotice, setExportedNotice] = useState(false);

  const currentId = state.queue[state.cursor];
  const currentQ = questions.find((q) => q.id === currentId) ?? questions[0];
  const isCorrect = state.selectedOption === currentQ?.correctIndex;

  return (
    <div className="max-w-[680px] mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#57534C] dark:text-[#A39E93]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isDe ? 'Zurück' : 'Exit Quiz'}</span>
        </button>
        <div className="flex items-center gap-2">
          {state.phase === 'replay' && (
            <span className="px-2 py-0.5 rounded bg-[#C62828]/10 text-[#C62828] dark:text-[#E05252] font-mono text-[11px] font-semibold">
              {isDe ? 'Vorheriger Fehler · Wiederholung' : 'Previous mistake · Replay'}
            </span>
          )}
          <span className="font-mono text-xs text-[#57534C] dark:text-[#A39E93]">
            {state.phase === 'complete'
              ? 'DONE'
              : `${state.cursor + 1} / ${state.queue.length}`}
          </span>
        </div>
      </div>

      {state.phase === 'complete' ? (
        <div className="rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-6 space-y-4 text-center">
          <CheckCircle2 className="w-8 h-8 mx-auto text-[#3A5F4C] dark:text-[#86C79C]" />
          <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
            {isDe ? 'Quiz & Fehler-Schleife abgeschlossen' : 'Quiz & Mistake Replay Complete'}
          </h1>
          <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
            {state.masteredIds.length} {isDe ? 'Fragen sicher gelöst' : 'questions mastered'} ·{' '}
            {state.replayedIds.length} {isDe ? 'Fehler erfolgreich wiederholt' : 'mistakes replayed & fixed'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => dispatch({ type: 'RESET', questionIds: questions.map((q) => q.id) })}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isDe ? 'Nochmal üben' : 'Practice again'}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="min-h-[44px] px-4 rounded-[6px] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513] text-xs font-semibold"
            >
              {isDe ? 'Zum Lernheft' : 'Done'}
            </button>
          </div>
        </div>
      ) : (
        currentQ && (
          <div className="rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono text-[#57534C] dark:text-[#A39E93]">
                {subject.germanName} · [{currentQ.sourceCitation}]
              </div>
              <h1 className="font-serif text-lg font-semibold text-[#1C1B19] dark:text-[#F0EDE6] leading-snug">
                {isDe ? currentQ.promptDe : currentQ.promptEn}
              </h1>
            </div>

            {/* Helper Strip: Hint · Rule out · Reveal */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_HINT' })}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{isDe ? 'Hinweis' : 'Hint'}</span>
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
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] disabled:opacity-40"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{isDe ? 'Ausschließen' : 'Rule out'}</span>
              </button>
              <button
                type="button"
                disabled={state.revealed}
                onClick={() => dispatch({ type: 'REVEAL', questionId: currentQ.id })}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] disabled:opacity-40"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{isDe ? 'Aufdecken' : 'Reveal'}</span>
              </button>
            </div>

            {state.hintShown && (
              <div className="rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-3.5 py-2.5 text-xs text-[#57534C] dark:text-[#A39E93]">
                <strong>{isDe ? 'Hinweis:' : 'Hint:'}</strong> {isDe ? currentQ.hintDe : currentQ.hintEn}
              </div>
            )}

            {/* Options */}
            <div className="space-y-2">
              {currentQ.options.map((opt, idx) => {
                const eliminated = state.eliminatedOptions.includes(idx);
                const selected = state.selectedOption === idx;
                const showCorrect = state.revealed && idx === currentQ.correctIndex;
                const showWrong = state.revealed && selected && idx !== currentQ.correctIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={state.revealed}
                    onClick={() =>
                      dispatch({
                        type: 'SELECT_OPTION',
                        optionIndex: idx,
                        correctIndex: currentQ.correctIndex,
                        questionId: currentQ.id,
                      })
                    }
                    className={`w-full min-h-[44px] text-left px-4 py-3 rounded-[8px] border text-sm transition-colors ${
                      showCorrect
                        ? 'border-[#3A5F4C] bg-[#3A5F4C]/10 text-[#1C1B19] dark:text-[#F0EDE6]'
                        : showWrong
                        ? 'border-[#C62828] bg-[#C62828]/10 text-[#1C1B19] dark:text-[#F0EDE6]'
                        : eliminated
                        ? 'border-[#E6E3DC] dark:border-[#33302A] opacity-45 line-through text-[#57534C]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] hover:bg-[#F7F6F2] dark:hover:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Instant Red/Sage "Why?" Drawer */}
            {state.revealed && (
              <div
                className={`rounded-[8px] border p-4 space-y-2.5 text-xs ${
                  isCorrect
                    ? 'border-[#3A5F4C]/50 bg-[#F4F8F5] dark:bg-[#1B2620]'
                    : 'border-[#C62828]/50 bg-[#FFF8F7] dark:bg-[#2A1D1B]'
                }`}
              >
                <div className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  {isCorrect
                    ? isDe
                      ? 'Richtig · Warum?'
                      : 'Correct · Why?'
                    : isDe
                    ? 'Wird am Ende wiederholt · Warum?'
                    : 'Queued for Mistake Replay · Why?'}
                </div>
                <p className="text-[#1C1B19] dark:text-[#F0EDE6] leading-relaxed">
                  {isDe ? currentQ.explanationDe : currentQ.explanationEn}
                </p>
                <div className="font-mono text-[11px] text-[#57534C] dark:text-[#A39E93]">
                  Source: [{currentQ.sourceCitation}]
                  {currentQ.teacherDnaNote ? ` · Teacher DNA: ${currentQ.teacherDnaNote}` : ''}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onExportToFlashcards?.(currentQ.promptDe, currentQ.explanationDe);
                      setExportedNotice(true);
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6]"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>
                      {exportedNotice
                        ? isDe
                          ? 'Im Spickzettel gespeichert'
                          : 'Saved to Flashcards'
                        : isDe
                        ? 'In Spickzettel / Karten'
                        : 'Save to Flashcards'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportedNotice(false);
                      dispatch({ type: 'NEXT' });
                    }}
                    className="min-h-[44px] px-4 rounded-[6px] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513] font-semibold"
                  >
                    {isDe ? 'Nächste Frage' : 'Next question'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};
