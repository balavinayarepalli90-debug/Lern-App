import React, { useEffect } from 'react';
import { Keyboard, X, Tablet } from 'lucide-react';

interface ShortcutsModalProps {
  onClose: () => void;
  onOpenQuickJump?: () => void;
}

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: 'Space', action: 'Flip active flashcard' },
  { keys: 'H', action: 'Reveal next step in 2-Step Hint Ladder' },
  { keys: 'N', action: 'Next flashcard' },
  { keys: 'G', action: 'Toggle EN+DE / DE-only Fachbegriffe' },
  { keys: 'P', action: 'Print current A4 exam sheet or Spickzettel' },
  { keys: 'F', action: 'Toggle Distraction-Free Full-Screen' },
  { keys: 'T', action: 'Open / close Grounded AI Tutor drawer' },
  { keys: '⌘K / Ctrl+K', action: 'Quick Jump across subjects, sources & tools' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ onClose, onOpenQuickJump }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#292524]/45 dark:bg-black/65 flex items-center justify-center p-4 animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts and touch tips"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] overflow-hidden shadow-[0_18px_48px_rgba(28,27,25,0.16)] dark:shadow-[0_20px_56px_rgba(0,0,0,0.48)] animate-modal-in"
      >
        <div className="px-5 py-3.5 border-b border-[#EAE2D8] dark:border-[#443E3A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#292524] dark:text-[#FFF8F0]" />
            <h2 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
              Mac & iPad Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts dialog"
            className="p-1.5 rounded-md text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="divide-y divide-[#EAE2D8] dark:divide-[#443E3A] border border-[#EAE2D8] dark:border-[#443E3A] rounded-md">
            {SHORTCUTS.map((s) => (
              <div
                key={s.keys}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <span className="text-[#6B655F] dark:text-[#C8BFB5]">{s.action}</span>
                <kbd className="font-mono text-[11px] px-2 py-0.5 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] text-[#292524] dark:text-[#FFF8F0] shrink-0">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>

          <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] p-3 text-xs text-[#6B655F] dark:text-[#C8BFB5] flex items-start gap-2.5">
            <Tablet className="w-4 h-4 text-[#292524] dark:text-[#FFF8F0] mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              <strong className="text-[#292524] dark:text-[#FFF8F0]">Touch &amp; Stylus:</strong>{' '}
              Tap any word in notes, sources, or tutor replies to see a grade-tuned definition. Use
              a stylus or mouse directly inside Drag-and-Label Diagrams.
            </p>
          </div>

          {onOpenQuickJump && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuickJump();
              }}
              className="w-full py-2 px-3 rounded-md bg-[#292524] dark:bg-[#FFF8F0] text-white dark:text-[#292524] text-xs font-semibold"
            >
              Open Quick Jump (⌘K)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
