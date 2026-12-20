import React, { useEffect } from 'react';
import { X, MessageSquare } from 'lucide-react';
import type { LanguageMode, SubjectHub, TutorMessage } from '../types/study';

interface ChatHistoryDrawerProps {
  open: boolean;
  languageMode: LanguageMode;
  subjects: SubjectHub[];
  tutorHistoryBySubject: Record<string, TutorMessage[]>;
  onSelectSubjectChat: (subjectId: string) => void;
  onClose: () => void;
}

export const ChatHistoryDrawer: React.FC<ChatHistoryDrawerProps> = ({
  open,
  languageMode,
  subjects,
  tutorHistoryBySubject,
  onSelectSubjectChat,
  onClose,
}) => {
  const isDe = languageMode === 'de_only';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isDe ? 'Chat-Verlauf' : 'Chat History'}
      className="fixed inset-0 z-50 bg-[#161513]/45 flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm h-full bg-[#FFFFFF] dark:bg-[#1F1E1B] border-l border-[#E6E3DC] dark:border-[#33302A] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" />
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              {isDe ? 'Chat-Verlauf' : 'Chat History'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isDe ? 'Verlauf schließen' : 'Close chat history'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[6px] text-[#57534C] dark:text-[#A39E93]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {subjects.map((subj) => {
            const msgs = tutorHistoryBySubject[subj.id] ?? [];
            const lastMsg = msgs[msgs.length - 1];
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => {
                  onSelectSubjectChat(subj.id);
                  onClose();
                }}
                className="w-full min-h-[56px] p-3 rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40 text-left space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    {isDe ? subj.germanName : subj.name}
                  </span>
                  <span className="font-mono text-[10px] text-[#57534C] dark:text-[#A39E93]">
                    {msgs.length} {msgs.length === 1 ? 'msg' : 'msgs'}
                  </span>
                </div>
                <p className="text-[11px] text-[#57534C] dark:text-[#A39E93] line-clamp-2">
                  {lastMsg?.text ||
                    (isDe ? 'Noch keine Fragen in diesem Fach.' : 'No messages yet in this subject.')}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
