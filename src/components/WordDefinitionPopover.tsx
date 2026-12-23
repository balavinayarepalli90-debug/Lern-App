import React, { useEffect, useState } from 'react';
import { BookOpen, Loader2, X } from 'lucide-react';
import type { LanguageMode, SubjectHub } from '../types/study';
import { defineHighlightedWord } from '../services/geminiService';

interface WordDefinitionPopoverProps {
  subject: SubjectHub;
  classGrade: number;
  languageMode: LanguageMode;
}

export const WordDefinitionPopover: React.FC<WordDefinitionPopoverProps> = ({
  subject,
  classGrade,
  languageMode,
}) => {
  const [selection, setSelection] = useState<{ word: string; x: number; y: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ definition: string; example: string } | null>(null);

  useEffect(() => {
    const handleMouseUp = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-word-popover="true"]')) return;
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)) return;

      const sel = window.getSelection();
      const raw = sel?.toString().trim() || '';
      const words = raw.split(/\s+/).filter(Boolean);
      if (raw.length < 3 || raw.length > 36 || words.length > 3) {
        setSelection(null);
        setResult(null);
        return;
      }

      const range = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
      const rect = range?.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) return;

      const x = Math.min(window.innerWidth - 290, Math.max(16, rect.left));
      const y = Math.min(window.innerHeight - 160, Math.max(64, rect.bottom + 8));
      setSelection({ word: raw, x, y });
      setResult(null);
    };

    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, []);

  if (!selection) return null;

  const handleDefine = async () => {
    setLoading(true);
    try {
      const res = await defineHighlightedWord({
        word: selection.word,
        subject,
        classGrade,
        languageMode,
      });
      setResult(res.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-word-popover="true"
      style={{ left: `${selection.x}px`, top: `${selection.y}px` }}
      className="fixed z-50 w-72 rounded-[8px] border border-[#292524]/25 dark:border-[#FFF8F0]/25 bg-[#FFFFFF] dark:bg-[#332F2D] p-3 text-xs no-print shadow-[0_8px_24px_rgba(28,27,25,0.10)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.36)] animate-popover-in"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[#292524] dark:text-[#FFF8F0] truncate">
          “{selection.word}”
        </span>
        <div className="flex items-center gap-1">
          {!result && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleDefine()}
              className="inline-flex items-center gap-1 rounded-md bg-[#292524] text-[#FFF8F0] dark:bg-[#FFF8F0] dark:text-[#292524] px-2 py-1 text-[11px] font-medium"
            >
              {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <BookOpen className="w-3 h-3" />}
              Define
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSelection(null);
              setResult(null);
            }}
            className="p-1 text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
            aria-label="Close definition"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {result && (
        <div className="mt-2 pt-2 border-t border-[#EAE2D8] dark:border-[#443E3A] space-y-1 animate-ink-reveal">
          <p className="text-[#292524] dark:text-[#FFF8F0] leading-relaxed">{result.definition}</p>
          <p className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5]">{result.example}</p>
        </div>
      )}
    </div>
  );
};
