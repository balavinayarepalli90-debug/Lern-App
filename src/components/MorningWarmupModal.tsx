import React, { useState } from 'react';
import { X, Volume2, Square, Check, ChevronRight } from 'lucide-react';
import type { LanguageMode, SubjectHub } from '../types/study';
import { getDaysUntilDate } from '../utils/gradingEngine';

interface MorningWarmupModalProps {
  subjects: SubjectHub[];
  languageMode: LanguageMode;
  onClose: () => void;
}

export const MorningWarmupModal: React.FC<MorningWarmupModalProps> = ({
  subjects,
  languageMode,
  onClose,
}) => {
  // Automatically pick the subject with the closest upcoming LEK
  const closestSubject = [...subjects].sort(
    (a, b) => getDaysUntilDate(a.upcomingLekDate) - getDaysUntilDate(b.upcomingLekDate)
  )[0];

  const cards = closestSubject.flashcards.slice(0, 5);
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const current = cards[idx];
  const rawDays = getDaysUntilDate(closestSubject.upcomingLekDate);
  const days = Math.max(0, rawDays);
  const daysLabel =
    rawDays < 0
      ? languageMode === 'de_only'
        ? 'Prüfungsdatum vorbei'
        : 'Exam date passed'
      : languageMode === 'de_only'
        ? `${days} Tage entfernt`
        : `${days} days away`;

  const handleAudioRecap = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const recapText = cards
      .map((c, i) => `Punkt ${i + 1}: ${c.topicLabel}. ${c.backDe}`)
      .join(' ');
    const utter = new SpeechSynthesisUtterance(
      `5-Minuten Morgen-Warmup für ${closestSubject.germanName}. ${recapText}`
    );
    utter.lang = 'de-DE';
    utter.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="5-Minute Morning Warm-Up"
      className="fixed inset-0 z-50 bg-[#292524]/45 dark:bg-black/70 flex items-center justify-center p-4 animate-backdrop-in"
    >
      <div className="w-full max-w-xl rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] overflow-hidden shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in">
        <div className="px-5 py-3.5 border-b border-[#EAE2D8] dark:border-[#443E3A] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
              5-Minute Morning Warm-Up · {closestSubject.name}
            </h2>
            <p className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5]">
              Closest upcoming LEK: {closestSubject.upcomingLekDate} ({daysLabel})
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if ('speechSynthesis' in window) window.speechSynthesis.cancel();
              onClose();
            }}
            aria-label="Close morning warm-up"
            className="p-1 text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#6B655F] dark:text-[#C8BFB5]">
            <span className="font-mono tabular-nums">
              Card {Math.min(idx + 1, cards.length)} / {cards.length}
            </span>
            <button
              type="button"
              onClick={handleAudioRecap}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835] text-xs font-medium text-[#292524] dark:text-[#FFF8F0]"
            >
              {speaking ? <Square className="w-3 h-3 text-[#C62828] dark:text-[#E05252]" /> : <Volume2 className="w-3 h-3" />}
              <span>{speaking ? 'Stop 2-Min Audio Recap' : 'Play 2-Min Audio Recap'}</span>
            </button>
          </div>

          {current ? (
            <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-5 space-y-3">
              <div className="text-[11px] font-mono text-[#6B655F] dark:text-[#C8BFB5]">
                {current.topicLabel} · [{current.sourceCitation}]
              </div>
              <div className="text-base font-semibold text-[#292524] dark:text-[#FFF8F0]">
                {languageMode === 'de_only' ? current.frontDe : current.frontEn}
              </div>

              {revealed ? (
                <div className="pt-3 border-t border-[#EAE2D8] dark:border-[#443E3A] text-xs text-[#292524] dark:text-[#FFF8F0] leading-relaxed">
                  {languageMode === 'de_only' ? current.backDe : current.backEn}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="px-3.5 py-1.5 rounded bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524] text-xs font-semibold"
                >
                  Reveal Answer
                </button>
              )}
            </div>
          ) : (
            <div className="text-center py-6 space-y-2">
              <Check className="w-6 h-6 text-[#3A5F4C] dark:text-[#86C79C] mx-auto" />
              <div className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">Warm-Up Complete</div>
              <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">Ready for class or your next study block.</p>
            </div>
          )}

          <div className="flex justify-end">
            {current ? (
              <button
                type="button"
                onClick={() => {
                  setRevealed(false);
                  setIdx((i) => i + 1);
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded bg-[#C62828] hover:bg-[#A61E1E] text-white text-xs font-semibold"
              >
                <span>{idx + 1 < cards.length ? 'Next Card' : 'Finish Warm-Up'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524] text-xs font-semibold"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
