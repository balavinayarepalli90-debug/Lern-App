import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Loader2,
  Mic,
  MicOff,
  Paperclip,
  Send,
  X,
  Zap,
} from 'lucide-react';
import type {
  AdaptiveMode,
  ComplexityOverride,
  Flashcard,
  LanguageMode,
  SubjectHub,
  TutorMessage,
} from '../types/study';
import { askGroundedTutor } from '../services/geminiService';
import { ZenoAvatar } from './brand/ZenoAvatar';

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
  onClose: () => void;
}

export const GroundedTutorDrawer: React.FC<GroundedTutorDrawerProps> = ({
  open,
  subject,
  messages,
  adaptiveMode,
  complexityOverride,
  languageMode,
  pendingPrompt,
  onConsumePendingPrompt,
  onAppendMessages,
  onAddFlashcard,
  onInspectCitation,
  onClose,
}) => {
  const isDe = languageMode === 'de_only';
  const [mode, setMode] = useState<'guide_me' | 'quick_answer'>('guide_me');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; dataUrl?: string } | null>(null);
  const [activeDiagramMsgId, setActiveDiagramMsgId] = useState<string | null>(null);
  const [activeQuizMsgId, setActiveQuizMsgId] = useState<string | null>(null);
  const [quizAnswerIdx, setQuizAnswerIdx] = useState<Record<string, number>>({});
  const [savedCardMsgIds, setSavedCardMsgIds] = useState<Record<string, boolean>>({});
  const [highlightSelection, setHighlightSelection] = useState<string | null>(null);
  const [quotedContext, setQuotedContext] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleMessageMouseUp = () => {
    const sel = window.getSelection()?.toString().trim();
    if (sel && sel.length >= 3) {
      setHighlightSelection(sel.slice(0, 180));
    } else {
      setHighlightSelection(null);
    }
  };

  const sendQuestion = async (
    questionText: string,
    overrideComplexity?: ComplexityOverride
  ) => {
    const rawTrimmed = questionText.trim();
    if (!rawTrimmed || sending) return;
    const trimmed = quotedContext
      ? `Regarding "${quotedContext}": ${rawTrimmed}`
      : rawTrimmed;

    const userMsg: TutorMessage = {
      id: `tm-u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      mode,
      citations: [],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachmentName: attachment?.name,
    };

    setSending(true);
    setInput('');
    setQuotedContext(null);
    setHighlightSelection(null);
    const currentAttachment = attachment;
    setAttachment(null);
    onAppendMessages([userMsg]);

    try {
      const base64 = currentAttachment?.dataUrl?.includes(',')
        ? currentAttachment.dataUrl.split(',')[1]
        : undefined;
      const mimeType = currentAttachment?.dataUrl?.match(/^data:([^;]+);/)?.[1];

      const res = await askGroundedTutor({
        subject,
        question: trimmed,
        mode,
        adaptiveMode,
        complexityOverride: overrideComplexity ?? complexityOverride,
        languageMode,
        imageBase64: base64,
        mimeType,
      });

      const firstCard = subject.flashcards[0];
      const tutorMsg: TutorMessage = {
        id: `tm-t-${Date.now() + 1}`,
        role: 'tutor',
        text: res.data.reply,
        mode,
        citations: res.data.citations?.length
          ? res.data.citations
          : [`[${subject.sources[0]?.shortCitation || 'AB S. 1'}]`],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        diagramHint: res.data.diagramHint || `${subject.germanName}: ${subject.unitName}`,
        suggestedFlashcard: {
          frontDe: trimmed.length > 10 ? trimmed : `Erkläre ${subject.unitName} mit Fachbegriffen.`,
          frontEn: trimmed,
          backDe: res.data.reply.slice(0, 220),
          backEn: res.data.reply.slice(0, 220),
        },
        suggestedQuiz: {
          question: isDe
            ? `Schnell-Check (${subject.germanName}): Welcher Fachbegriff gehört zu dieser Regel?`
            : `Quick Check (${subject.name}): Which class keyword unlocks full marks here?`,
          options: [
            firstCard?.fachbegriffe?.[0] || subject.unitName,
            isDe ? 'Nur das Ergebnis ohne Begründung' : 'Final answer without explanation',
            isDe ? 'Alltagssprache ohne Quelle' : 'Everyday wording without class term',
          ],
          correctIndex: 0,
          explanation: isDe
            ? `Richtig - exakte Fachbegriffe aus ${subject.sources[0]?.shortCitation || 'dem Heft'} sichern volle Punkte.`
            : `Correct - exact classroom Fachbegriffe from ${subject.sources[0]?.shortCitation || 'your notes'} earn full credit.`,
        },
      };

      onAppendMessages([tutorMsg]);
    } finally {
      setSending(false);
    }
  };

  // Auto-run pending prompt submitted from Home quick composer or "Summarize" strip
  useEffect(() => {
    if (!open || !pendingPrompt) return;
    const text = pendingPrompt;
    onConsumePendingPrompt?.();
    void sendQuestion(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingPrompt]);

  if (!open) return null;

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setAttachment({ name: file.name, dataUrl: String(reader.result || '') });
      reader.readAsDataURL(file);
    } else {
      setAttachment({ name: file.name });
    }
    e.target.value = '';
  };

  const handleVoiceToggle = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setInput((prev) => prev || `Explain ${subject.flashcards[0]?.topicLabel || subject.unitName} step by step`);
      return;
    }

    if (listening) {
      setListening(false);
      return;
    }

    try {
      const recognition = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        onresult: (evt: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      recognition.lang = isDe ? 'de-DE' : 'en-US';
      recognition.interimResults = false;
      recognition.onresult = (evt) => {
        const transcript = evt.results?.[0]?.[0]?.transcript || '';
        if (transcript) setInput(transcript);
      };
      recognition.onend = () => setListening(false);
      recognition.onerror = () => setListening(false);
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const handleTurnIntoCard = (msg: TutorMessage) => {
    if (savedCardMsgIds[msg.id]) return;
    const card: Flashcard = {
      id: `fc-tutor-${Date.now()}`,
      topicId: subject.predictorTopics[0]?.id || 'tutor-note',
      topicLabel: `Tutor · ${subject.unitName.slice(0, 28)}`,
      type: 'concept',
      frontDe: msg.suggestedFlashcard?.frontDe || `Kernregel aus ${subject.germanName}`,
      frontEn: msg.suggestedFlashcard?.frontEn || `Key rule from ${subject.name}`,
      backDe: msg.suggestedFlashcard?.backDe || msg.text.slice(0, 220),
      backEn: msg.suggestedFlashcard?.backEn || msg.text.slice(0, 220),
      fachbegriffe: subject.flashcards[0]?.fachbegriffe?.slice(0, 3) || [subject.germanName],
      hint1De: `Prüfe ${msg.citations[0] || '[AB S. 1]'}`,
      hint1En: `Check ${msg.citations[0] || '[AB S. 1]'}`,
      hint2De: 'Formuliere einen vollständigen Antwortsatz mit Fachbegriff.',
      hint2En: 'Write one full sentence with the exact German Fachbegriff.',
      sourceId: subject.sources[0]?.id || 'src-tutor',
      sourceCitation: (msg.citations[0] || 'AB S. 1').replace(/^\[|\]$/g, ''),
      mastery: 'new',
      reviewCount: 0,
      whyCare: `Saved directly from your ${subject.name} Grounded Tutor session.`,
    };
    onAddFlashcard(card);
    setSavedCardMsgIds((prev) => ({ ...prev, [msg.id]: true }));
  };

  return (
    <aside
      className="fixed top-[58px] bottom-0 right-0 z-[65] w-full sm:w-[420px] border-l border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] flex flex-col no-print shadow-[-12px_0_32px_rgba(28,27,25,0.08)] dark:shadow-[-12px_0_32px_rgba(0,0,0,0.34)] animate-drawer-right"
      aria-label="Grounded AI Tutor"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFFFFF] dark:bg-[#332F2D] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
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

        {/* F39: Guide Me (Socratic) vs Quick Answer Toggle */}
        <div className="grid grid-cols-2 gap-1 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('guide_me')}
            className={`flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 font-medium transition-colors ${
              mode === 'guide_me'
                ? 'bg-[#FFFFFF] dark:bg-[#332F2D] text-[#292524] dark:text-[#FFF8F0] border border-[#EAE2D8] dark:border-[#443E3A]'
                : 'text-[#6B655F] dark:text-[#C8BFB5]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" strokeWidth={1.6} />
            {isDe ? 'Führ mich' : 'Guide Me'}
          </button>
          <button
            type="button"
            onClick={() => setMode('quick_answer')}
            className={`flex items-center justify-center gap-1.5 rounded-[5px] py-1.5 font-medium transition-colors ${
              mode === 'quick_answer'
                ? 'bg-[#FFFFFF] dark:bg-[#332F2D] text-[#292524] dark:text-[#FFF8F0] border border-[#EAE2D8] dark:border-[#443E3A]'
                : 'text-[#6B655F] dark:text-[#C8BFB5]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" strokeWidth={1.6} />
            {isDe ? 'Direkt-Check' : 'Quick Answer'}
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-3 relative"
        onMouseUp={handleMessageMouseUp}
      >
        {highlightSelection && (
          <div
            role="toolbar"
            aria-label="Highlight-to-Ask actions"
            className="sticky top-1 z-20 mx-auto w-fit flex items-center gap-1 rounded-[8px] border border-[#292524]/25 dark:border-[#FFF8F0]/25 bg-[#FFFFFF] dark:bg-[#332F2D] px-2 py-1 shadow-sm text-xs"
          >
            <button
              type="button"
              onClick={() => {
                setQuotedContext(highlightSelection);
                setHighlightSelection(null);
                void sendQuestion(
                  isDe
                    ? `Erkläre diesen Ausschnitt einfach: "${highlightSelection}"`
                    : `Explain this excerpt simply: "${highlightSelection}"`
                );
              }}
              className="px-2 py-1 rounded-[4px] font-medium text-[#292524] dark:text-[#FFF8F0] hover:bg-[#FFF8F0] dark:hover:bg-[#3D3835]"
            >
              {isDe ? 'Erklären' : 'Explain'}
            </button>
            <span className="text-[#EAE2D8] dark:text-[#443E3A]">|</span>
            <button
              type="button"
              onClick={() => {
                setQuotedContext(highlightSelection);
                setHighlightSelection(null);
              }}
              className="px-2 py-1 rounded-[4px] font-medium text-[#292524] dark:text-[#FFF8F0] hover:bg-[#FFF8F0] dark:hover:bg-[#3D3835]"
            >
              {isDe ? 'Rückfrage stellen' : 'Ask follow-up'}
            </button>
          </div>
        )}
        {messages.length === 0 && (
          <div className="rounded-[8px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFFFFF] dark:bg-[#332F2D] p-4 space-y-2.5">
            <p className="font-serif text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
              {isDe ? `Frag dein Heft zu ${subject.unitName}` : `Ask your notes about ${subject.unitName}`}
            </p>
            <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5] leading-relaxed">
              {isDe
                ? 'Im Modus „Führ mich“ gebe ich erst Denkanstöße statt der fertigen Lösung. Jede Antwort nennt die passende Seite aus deinen Unterlagen.'
                : 'In Guide Me mode, I coach you step-by-step instead of spoiling the answer. Every reply cites your uploaded pages.'}
            </p>
            <div className="flex flex-col gap-1.5 pt-1">
              {(subject.flashcards.slice(0, 2).map((c) => (isDe ? c.frontDe : c.frontEn))).map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void sendQuestion(q)}
                  className="text-left text-[11px] rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] px-2.5 py-1.5 text-[#292524] dark:text-[#FFF8F0] hover:bg-[#FFF8F0] dark:hover:bg-[#3D3835]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isTutor = msg.role === 'tutor';
          const selectedQuizIdx = quizAnswerIdx[msg.id];
          const avatarState = savedCardMsgIds[msg.id] ? 'happy' : 'idle';
          return (
            <div key={msg.id} className={`flex flex-col ${isTutor ? 'items-start' : 'items-end'}`}>
              {isTutor && (
                <div className="flex items-center gap-1.5 mb-1 px-0.5">
                  <ZenoAvatar size={20} state={avatarState} />
                  <span className="text-[11px] font-semibold text-[#292524] dark:text-[#FFF8F0]">
                    Zeno
                  </span>
                </div>
              )}
              <div
                className={`max-w-[94%] rounded-[8px] px-3.5 py-2.5 text-xs leading-relaxed border ${
                  isTutor
                    ? 'bg-[#FFFFFF] dark:bg-[#332F2D] border-[#EAE2D8] dark:border-[#443E3A] text-[#292524] dark:text-[#FFF8F0]'
                    : 'bg-[#292524] dark:bg-[#FFF8F0] border-transparent text-[#FFF8F0] dark:text-[#292524]'
                }`}
              >
                {msg.attachmentName && (
                  <div className="mb-1.5 inline-flex items-center gap-1 text-[10px] opacity-80 font-mono">
                    <Paperclip className="w-3 h-3" strokeWidth={1.6} />
                    {msg.attachmentName}
                  </div>
                )}
                <p className="whitespace-pre-line">{msg.text}</p>

                {isTutor && msg.citations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.citations.map((cit, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onInspectCitation(cit)}
                        className="inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded-[5px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
                      >
                        <BookOpen className="w-2.5 h-2.5" strokeWidth={1.6} />
                        {cit}
                      </button>
                    ))}
                  </div>
                )}

                {/* F40: Quiet Monochrome Inline Action Strip */}
                {isTutor && (
                  <div className="mt-2.5 pt-2 border-t border-[#EAE2D8] dark:border-[#443E3A] flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#6B655F] dark:text-[#C8BFB5]">
                    <button
                      type="button"
                      onClick={() => handleTurnIntoCard(msg)}
                      className="inline-flex items-center gap-1 hover:text-[#292524] dark:hover:text-[#FFF8F0] hover:underline underline-offset-4"
                    >
                      {savedCardMsgIds[msg.id] ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-[#3A5F4C] dark:text-[#86C79C]" strokeWidth={1.6} />
                          <span className="text-[#3A5F4C] dark:text-[#86C79C]">Saved card</span>
                        </>
                      ) : (
                        <span>{isDe ? 'Karteikarte' : 'Flashcards'}</span>
                      )}
                    </button>
                    <span aria-hidden="true" className="opacity-45">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveQuizMsgId((prev) => (prev === msg.id ? null : msg.id))}
                      className="hover:text-[#292524] dark:hover:text-[#FFF8F0] hover:underline underline-offset-4"
                    >
                      {isDe ? 'Abfragen' : 'Quiz me'}
                    </button>
                    <span aria-hidden="true" className="opacity-45">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveDiagramMsgId((prev) => (prev === msg.id ? null : msg.id))}
                      className="hover:text-[#292524] dark:hover:text-[#FFF8F0] hover:underline underline-offset-4"
                    >
                      {isDe ? 'Schema' : 'Diagram'}
                    </button>
                    <span aria-hidden="true" className="opacity-45">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => void sendQuestion(`Explain this simpler: ${msg.text.slice(0, 90)}`, 'simpler')}
                      className="hover:text-[#292524] dark:hover:text-[#FFF8F0] hover:underline underline-offset-4"
                    >
                      {isDe ? 'Einfacher' : 'Simpler'}
                    </button>
                  </div>
                )}

                {/* Inline Schematic Diagram */}
                {isTutor && activeDiagramMsgId === msg.id && (
                  <div className="mt-2.5 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] p-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B655F] dark:text-[#C8BFB5] mb-1.5">
                      Concept Flow · {msg.diagramHint}
                    </div>
                    <svg viewBox="0 0 320 74" className="w-full h-16">
                      <rect x="6" y="16" width="90" height="42" rx="6" fill="none" stroke="currentColor" strokeWidth="1.2" />
                      <text x="51" y="34" textAnchor="middle" fontSize="9" fill="currentColor" fontWeight="600">
                        1. Prerequisite
                      </text>
                      <text x="51" y="48" textAnchor="middle" fontSize="8" fill="currentColor" opacity="0.75">
                        {msg.citations[0] || '[AB S. 1]'}
                      </text>
                      <line x1="96" y1="37" x2="114" y2="37" stroke="currentColor" strokeWidth="1.2" />
                      <polygon points="114,34 120,37 114,40" fill="currentColor" />
                      <rect x="120" y="16" width="84" height="42" rx="6" fill="none" stroke={subject.accentColor} strokeWidth="1.5" />
                      <text x="162" y="34" textAnchor="middle" fontSize="9" fill="currentColor" fontWeight="600">
                        2. Class Rule
                      </text>
                      <text x="162" y="48" textAnchor="middle" fontSize="8" fill="currentColor" opacity="0.75">
                        Fachbegriff
                      </text>
                      <line x1="204" y1="37" x2="222" y2="37" stroke="currentColor" strokeWidth="1.2" />
                      <polygon points="222,34 228,37 222,40" fill="currentColor" />
                      <rect x="228" y="16" width="86" height="42" rx="6" fill="none" stroke="#3A5F4C" strokeWidth="1.5" />
                      <text x="271" y="34" textAnchor="middle" fontSize="9" fill="currentColor" fontWeight="600">
                        3. Full Credit
                      </text>
                      <text x="271" y="48" textAnchor="middle" fontSize="8" fill="currentColor" opacity="0.75">
                        Antwortsatz
                      </text>
                    </svg>
                  </div>
                )}

                {/* Inline Quiz Me */}
                {isTutor && activeQuizMsgId === msg.id && msg.suggestedQuiz && (
                  <div className="mt-2.5 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] p-2.5 space-y-1.5">
                    <p className="text-[11px] font-semibold">{msg.suggestedQuiz.question}</p>
                    {msg.suggestedQuiz.options.map((opt, idx) => {
                      const picked = selectedQuizIdx === idx;
                      const isCorrect = idx === msg.suggestedQuiz!.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setQuizAnswerIdx((prev) => ({ ...prev, [msg.id]: idx }))}
                          className={`w-full text-left rounded-[6px] border px-2 py-1 text-[11px] transition-colors ${
                            picked
                              ? isCorrect
                                ? 'border-[#3A5F4C] bg-[#3A5F4C]/15 text-[#3A5F4C] dark:text-[#86C79C]'
                                : 'border-[#C62828] bg-[#C62828]/10 text-[#C62828] dark:text-[#E05252]'
                              : 'border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFFFFF] dark:bg-[#332F2D]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                    {selectedQuizIdx !== undefined && (
                      <p className="text-[11px] text-[#3A5F4C] dark:text-[#86C79C]">
                        {msg.suggestedQuiz.explanation}
                      </p>
                    )}
                  </div>
                )}
              </div>
              <span className="mt-0.5 text-[10px] font-mono tabular-nums text-[#6B655F] dark:text-[#C8BFB5] px-1">
                {msg.timestamp}
              </span>
            </div>
          );
        })}

        {sending && (
          <div className="inline-flex items-center gap-2 text-xs text-[#6B655F] dark:text-[#C8BFB5] px-2">
            <ZenoAvatar size={22} state="thinking" />
            {isDe ? 'Zeno prüft deine Unterlagen…' : 'Zeno is checking your uploaded pages…'}
          </div>
        )}
      </div>

      {/* Crisp Rectangular Composer (no pill capsule) */}
      <div className="p-3 border-t border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFFFFF] dark:bg-[#332F2D] space-y-2">
        <input ref={fileRef} type="file" accept="image/*,.pdf" onChange={handleFilePick} className="hidden" />
        {quotedContext && (
          <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#C62828]/35 bg-[#FFF8F7] dark:bg-[#2A1D1B] px-2.5 py-1.5 text-[11px] text-[#292524] dark:text-[#FFF8F0]">
            <span className="truncate">
              <strong className="font-mono text-[#C62828] dark:text-[#E05252]">Quote:</strong> “{quotedContext}”
            </span>
            <button
              type="button"
              onClick={() => setQuotedContext(null)}
              aria-label="Remove quoted context"
              className="shrink-0 p-0.5 text-[#6B655F] dark:text-[#C8BFB5]"
            >
              <X className="w-3 h-3" strokeWidth={1.6} />
            </button>
          </div>
        )}
        {attachment && (
          <div className="flex items-center justify-between rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] px-2.5 py-1 text-[11px] font-mono">
            <span className="truncate">{attachment.name}</span>
            <button type="button" onClick={() => setAttachment(null)} aria-label="Remove attachment">
              <X className="w-3 h-3" strokeWidth={1.6} />
            </button>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuestion(input);
          }}
          className="flex items-center gap-1.5 rounded-[8px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#292524] p-1 focus-within:border-[#292524] dark:focus-within:border-[#FFF8F0] transition-colors"
        >
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="p-1.5 rounded-[6px] text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
            title="Attach photo or PDF"
            aria-label="Attach photo or PDF"
          >
            <Paperclip className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={handleVoiceToggle}
            className={`p-1.5 rounded-[6px] ${
              listening
                ? 'text-[#C62828] dark:text-[#E05252]'
                : 'text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]'
            }`}
            title="Voice input"
            aria-label="Voice input"
          >
            {listening ? <MicOff className="w-3.5 h-3.5" strokeWidth={1.6} /> : <Mic className="w-3.5 h-3.5" strokeWidth={1.6} />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isDe ? 'Frage stellen oder Foto anhängen…' : 'Ask about your notes or attach a photo…'}
            className="flex-1 bg-transparent px-1.5 py-1 text-xs text-[#292524] dark:text-[#FFF8F0] placeholder:text-[#6B655F] dark:placeholder:text-[#C8BFB5] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="p-1.5 rounded-[6px] bg-[#292524] text-[#FFF8F0] dark:bg-[#FFF8F0] dark:text-[#292524] disabled:opacity-35"
            aria-label="Send message"
          >
            <Send className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
        </form>
      </div>
    </aside>
  );
};
