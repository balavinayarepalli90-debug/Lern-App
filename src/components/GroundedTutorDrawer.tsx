import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type {
  AdaptiveMode,
  ComplexityOverride,
  Flashcard,
  LanguageMode,
  SubjectHub,
  TutorMessage,
} from '../types/study';
import type { SpanChatMessage, TutorMode, TutorTurnJson, UnderlineDeckDraft } from '../types/chat';
import { DEMO_CHATS } from '../data/demoSeeds/chats';
import { demoTurn, studentMessage } from '../lib/demoTutor';
import { parseTutorJson, validateMessageSpans } from '../lib/spanValidator';
import { toF101Subject } from '../lib/hubSources';
import { askGroundedTutor } from '../services/geminiService';
import { ZenoAvatar } from './brand/ZenoAvatar';

const TutorColumn = React.lazy(() =>
  import('./chat/TutorColumn').then((m) => ({ default: m.TutorColumn }))
);

interface GroundedTutorDrawerProps {
  open: boolean;
  subject: SubjectHub;
  messages: TutorMessage[];
  adaptiveMode: AdaptiveMode;
  complexityOverride: ComplexityOverride;
  languageMode: LanguageMode;
  pendingPrompt?: string | null;
  onConsumePendingPrompt?: () => void;
  onAppendMessages: (newMessages: TutorMessage[]) => void;
  onAddFlashcard: (card: Flashcard) => void;
  onInspectCitation: (citation: string) => void;
  onOpenSpickzettel?: () => void;
  examLock?: boolean;
  onClose: () => void;
}

function stampTutor(rawText: string, spans: SpanChatMessage['spans'], citation?: string): SpanChatMessage {
  const checked = validateMessageSpans(rawText, spans);
  return {
    id: `tutor-${Date.now()}`,
    role: 'tutor',
    rawText,
    spans: checked.spans,
    fallbackPlain: checked.fallbackPlain,
    citation,
    sourceOrigin: 'teacher',
    isDemo: true,
    createdAt: new Date().toISOString(),
  };
}

function fromTutorJson(raw: string, fallbackCitation: string): SpanChatMessage | null {
  const parsed = parseTutorJson(raw);
  if (!parsed || typeof parsed !== 'object') return null;
  const turn = parsed as TutorTurnJson;
  if (typeof turn.visibleText !== 'string' || !Array.isArray(turn.spans)) return null;
  return stampTutor(turn.visibleText, turn.spans, turn.citation ?? fallbackCitation);
}

export const GroundedTutorDrawer: React.FC<GroundedTutorDrawerProps> = ({
  open,
  subject,
  adaptiveMode,
  complexityOverride,
  languageMode,
  pendingPrompt,
  onConsumePendingPrompt,
  onAppendMessages,
  onAddFlashcard,
  onInspectCitation,
  onOpenSpickzettel,
  examLock = false,
  onClose,
}) => {
  const f101 = toF101Subject(subject.id);
  const seed = useMemo(() => DEMO_CHATS[f101] ?? [], [f101]);
  const [chat, setChat] = useState<SpanChatMessage[]>(seed);
  const [mode, setMode] = useState<TutorMode>('guide_me');
  const [sending, setSending] = useState(false);
  const lang = languageMode === 'de_only' ? 'DE' : 'EN+DE';
  const isDe = languageMode === 'de_only';

  useEffect(() => {
    setChat(seed);
  }, [seed]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const student = studentMessage(trimmed);
    const demo = demoTurn(f101, trimmed, mode);
    setChat((current) => [...current, student, ...demo]);
    setSending(true);

    const userMsg: TutorMessage = {
      id: `tm-u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      mode: mode === 'quick_answer' ? 'quick_answer' : 'guide_me',
      citations: [],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    try {
      const res = await askGroundedTutor({
        subject,
        question: trimmed,
        mode: mode === 'quick_answer' ? 'quick_answer' : 'guide_me',
        adaptiveMode,
        complexityOverride,
        languageMode,
      });
      const citation = res.data.citations?.[0] || `[${subject.sources[0]?.shortCitation || 'AB S. 1'}]`;
      const structured = fromTutorJson(res.data.reply, citation);
      if (structured && res.engine === 'gemini') {
        setChat((current) => [...current.filter((msg) => !demo.some((d) => d.id === msg.id)), structured]);
      }
      onAppendMessages([
        userMsg,
        {
          id: `tm-t-${Date.now() + 1}`,
          role: 'tutor',
          text: structured?.rawText || demo[demo.length - 1]?.rawText || res.data.reply,
          mode: mode === 'quick_answer' ? 'quick_answer' : 'guide_me',
          citations: res.data.citations?.length ? res.data.citations : [citation],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      onAppendMessages([
        userMsg,
        {
          id: `tm-t-${Date.now() + 1}`,
          role: 'tutor',
          text: demo[demo.length - 1]?.rawText || trimmed,
          mode: mode === 'quick_answer' ? 'quick_answer' : 'guide_me',
          citations: [`[${subject.sources[0]?.shortCitation || 'AB S. 1'}]`],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!open || !pendingPrompt) return;
    const text = pendingPrompt;
    onConsumePendingPrompt?.();
    void send(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt]);

  if (!open) return null;

  const saveCards = (cards: UnderlineDeckDraft[]) => {
    for (const card of cards) {
      onAddFlashcard({
        id: `fc-underline-${card.id}`,
        topicId: subject.predictorTopics[0]?.id || 'tutor-note',
        topicLabel: card.front.slice(0, 40),
        type: 'concept',
        frontDe: card.front,
        frontEn: card.front,
        backDe: card.back,
        backEn: card.back,
        fachbegriffe: [card.front],
        hint1De: card.citation || 'Prüfe die Heftseite.',
        hint1En: card.citation || 'Check the notebook page.',
        hint2De: 'Formuliere einen vollständigen Antwortsatz.',
        hint2En: 'Write one full sentence.',
        sourceId: subject.sources[0]?.id || 'src-tutor',
        sourceCitation: (card.citation || 'AB S. 1').replace(/^\[|\]$/g, ''),
        mastery: 'new',
        reviewCount: 0,
        whyCare: 'Saved from underlined tutor spans.',
      });
    }
  };

  return (
    <aside
      className="fixed top-[58px] bottom-0 right-0 z-[65] w-full sm:w-[420px] border-l border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] flex flex-col no-print shadow-[-12px_0_32px_rgba(41,37,36,0.08)] dark:shadow-[-12px_0_32px_rgba(0,0,0,0.34)] animate-drawer-right"
      aria-label="Grounded AI Tutor"
    >
      <div className="px-4 py-3 border-b border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFFFFF] dark:bg-[#332F2D] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <ZenoAvatar size={28} state={sending ? 'thinking' : 'idle'} />
          <div className="min-w-0">
            <h2 className="font-serif text-base font-semibold text-[#292524] dark:text-[#FFF8F0] truncate">
              {isDe ? `Zeno Tutor · ${subject.germanName}` : `Zeno Tutor · ${subject.name}`}
            </h2>
            <p className="text-[11px] font-mono tabular-nums text-[#6B655F] dark:text-[#C8BFB5]">
              {isDe
                ? `Quellengebunden · ${subject.sources.length} Unterlagen`
                : `Grounded in ${subject.sources.length} uploaded sources`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-[6px] text-[#6B655F] dark:text-[#C8BFB5] hover:bg-[#FFF8F0] dark:hover:bg-[#3D3835]"
          aria-label="Close Tutor"
        >
          <X className="w-4 h-4" strokeWidth={1.6} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <React.Suspense fallback={null}>
        <TutorColumn
          messages={chat}
          lang={lang}
          adaptive={adaptiveMode}
          examLock={examLock}
          mode={mode}
          hasApiKey={false}
          ungrounded={subject.sources.length === 0}
          onMode={setMode}
          onSend={(text) => void send(text)}
          onCite={onInspectCitation}
          onSaveCards={saveCards}
          onSpickzettel={() => onOpenSpickzettel?.()}
          onAttachPdf={(text) => void send(`PDF candidate: ${text}`)}
        />
        </React.Suspense>
      </div>
    </aside>
  );
};
