import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type {
  AdaptiveMode,
  ComplexityOverride,
  Flashcard,
  LanguageMode,
  MainView,
  SubjectHub,
  TutorMessage,
} from '../types/study';
import {
  askGroundedTutor,
  crossCheckNotesWithEncyclopedia,
  defineHighlightedWord,
} from '../services/geminiService';
import { formatStructuredTutorReply, type StructuredTutorReply } from '../lib/tutorReplyFormatter';
import { buildCleanShare } from '../lib/cleanShare';
import { ensureCloudAiConsent } from '../lib/consentGate';
import type { EncyclopediaCrossCheckReport } from '../lib/encyclopediaCrossCheck';
import { ZenoAvatar } from './brand/ZenoAvatar';

const EncyclopediaCrossCheckCard = React.lazy(() =>
  import('./EncyclopediaCrossCheckCard').then((m) => ({ default: m.EncyclopediaCrossCheckCard }))
);

interface HomeChatViewProps {
  subject: SubjectHub;
  subjects: SubjectHub[];
  adaptiveMode: AdaptiveMode;
  complexityOverride: ComplexityOverride;
  classGrade: number;
  languageMode: LanguageMode;
  historyMessages: TutorMessage[];
  onAppendMessages: (subjectId: string, messages: TutorMessage[]) => void;
  onSelectSubject: (subjectId: string) => void;
  onSelectView: (view: MainView) => void;
  onStartWhiteboard: () => void;
  onOpenSpickzettel: () => void;
  onNewChat?: () => void;
  onAddFlashcard: (card: Flashcard) => void;
  onInspectCitation: (citation: string) => void;
  onToast: (message: string) => void;
}

interface SessionTurn {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  citations: string[];
  structured?: StructuredTutorReply;
  crossCheck?: EncyclopediaCrossCheckReport;
  engine?: 'gemini' | 'local';
  helpful?: boolean;
}

const FEATURED_SUBJECT_IDS = ['biology', 'physics', 'math', 'german', 'history', 'english'];

function renderTextWithWavyTerms(
  text: string,
  terms: StructuredTutorReply['wavyTerms'],
  onTermClick: (term: string, fallbackDef: string) => void
): React.ReactNode {
  if (!terms.length || !text) return text;

  const escaped = terms
    .map((t) => t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const match = terms.find((t) => t.term.toLowerCase() === part.toLowerCase());
    if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
    return (
      <button
        key={`${part}-${idx}`}
        type="button"
        data-compact-target="true"
        onClick={() => onTermClick(match.term, match.definition)}
        className="wavy-term"
      >
        {part}
      </button>
    );
  });
}

export const HomeChatView: React.FC<HomeChatViewProps> = ({
  subject,
  subjects,
  adaptiveMode,
  complexityOverride,
  classGrade,
  languageMode,
  historyMessages: _historyMessages,
  onAppendMessages,
  onSelectSubject,
  onSelectView,
  onStartWhiteboard,
  onOpenSpickzettel,
  onNewChat,
  onInspectCitation,
  onToast,
}) => {
  const isDe = languageMode === 'de_only';
  const [heroInput, setHeroInput] = useState('');
  const [dockInput, setDockInput] = useState('');
  const [turns, setTurns] = useState<SessionTurn[]>([]);
  const [sending, setSending] = useState(false);
  const [tutorMode, setTutorMode] = useState<'quick_answer' | 'guide_me'>('quick_answer');
  const [crossCheckEnabled, setCrossCheckEnabled] = useState<boolean>(true);
  const [openTermByTurn, setOpenTermByTurn] = useState<Record<string, { term: string; def: string } | null>>({});
  const [shareTurn, setShareTurn] = useState<SessionTurn | null>(null);
  const dockInputRef = useRef<HTMLInputElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const lockedSubjectPills = useMemo(() => {
    const ordered = FEATURED_SUBJECT_IDS.map((id) => subjects.find((s) => s.id === id)).filter(
      (s): s is SubjectHub => Boolean(s)
    );
    if (!ordered.some((s) => s.id === subject.id)) {
      ordered.push(subject);
    }
    return ordered;
  }, [subjects, subject]);

  useEffect(() => {
    if (turns.length > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [turns.length, sending]);

  useEffect(() => {
    if (!shareTurn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareTurn(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shareTurn]);

  const sendMessage = async (
    promptText: string,
    overrideSubject?: SubjectHub,
    forceCrossCheck?: boolean
  ) => {
    const active = overrideSubject ?? subject;
    const cleaned = promptText.trim();
    if (!cleaned || sending) return;

    const userTurn: SessionTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleaned,
      citations: [],
    };
    setTurns((prev) => [...prev, userTurn]);
    setSending(true);

    try {
      // Prompt Art. 8 DSGVO gate once before any optional cloud AI calls
      await ensureCloudAiConsent();

      const shouldCrossCheck = forceCrossCheck ?? crossCheckEnabled;
      const [res, crossCheckRes] = await Promise.all([
        askGroundedTutor({
          subject: active,
          question: cleaned,
          mode: tutorMode,
          adaptiveMode,
          complexityOverride,
          languageMode,
        }),
        shouldCrossCheck
          ? crossCheckNotesWithEncyclopedia({
              subject: active,
              question: cleaned,
              languageMode,
            })
          : Promise.resolve(null),
      ]);

      const structured = formatStructuredTutorReply({
        question: cleaned,
        rawReply: res.data.reply,
        subject: active,
        citations: res.data.citations,
        engine: res.engine,
        languageMode,
      });

      const tutorTurn: SessionTurn = {
        id: `t-${Date.now() + 1}`,
        role: 'tutor',
        text: res.data.reply,
        citations: res.data.citations,
        structured,
        crossCheck: crossCheckRes?.data,
        engine: res.engine,
      };
      setTurns((prev) => [...prev, tutorTurn]);

      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      onAppendMessages(active.id, [
        {
          id: userTurn.id,
          role: 'user',
          text: cleaned,
          mode: tutorMode,
          citations: [],
          timestamp: stamp,
        },
        {
          id: tutorTurn.id,
          role: 'tutor',
          text: res.data.reply,
          mode: tutorMode,
          citations: res.data.citations,
          timestamp: stamp,
        },
      ]);
    } finally {
      setSending(false);
      window.setTimeout(() => dockInputRef.current?.focus(), 60);
    }
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(label);
    } catch {
      onToast(label);
    }
  };

  const handleTermClick = async (turnId: string, term: string, fallbackDef: string) => {
    setOpenTermByTurn((prev) => ({
      ...prev,
      [turnId]: { term, def: fallbackDef },
    }));
    if (fallbackDef.length > 25) return;
    try {
      const res = await defineHighlightedWord({
        word: term,
        subject,
        classGrade,
        languageMode,
      });
      setOpenTermByTurn((prev) => ({
        ...prev,
        [turnId]: { term, def: res.data.definition },
      }));
    } catch {
      // Keep fallback definition
    }
  };

  const handleStarterPhotosynthesis = () => {
    const bio = subjects.find((s) => s.id === 'biology') ?? subject;
    onSelectSubject(bio.id);
    void sendMessage(
      isDe
        ? 'Erkläre Photosynthese einfach anhand meiner Notizen'
        : 'Explain Photosynthesis simply from my notes',
      bio
    );
  };

  const handleStarterCrossCheck = () => {
    setCrossCheckEnabled(true);
    void sendMessage(
      isDe
        ? `Prüfe meine ${subject.germanName}-Notizen (${subject.unitName}) gegen Enzyklopädien und zeige Abweichungen oder fehlende Fakten.`
        : `Cross-check my ${subject.name} notes (${subject.unitName}) against encyclopedias and flag any mistakes or missing facts.`,
      subject,
      true
    );
  };

  const handleNewChat = () => {
    setTurns([]);
    setOpenTermByTurn({});
    setDockInput('');
    setHeroInput('');
    onNewChat?.();
  };

  const activeSharePayload = shareTurn
    ? buildCleanShare({
        id: shareTurn.id,
        title: shareTurn.structured?.keyDefinition.title || `${subject.name} Study Note`,
        date: new Date().toISOString().slice(0, 10),
        answer: shareTurn.structured?.keyDefinition.body || shareTurn.text,
        laterMessages: [],
      })
    : null;

  return (
    <section aria-label="Home study chat">
      {turns.length === 0 ? (
        <div className="landing-hero animate-page-enter">
          <h2>
            {isDe ? (
              <>
                Was lernen wir <span className="red-accent-word">heute?</span>
              </>
            ) : (
              <>
                What are we studying <span className="red-accent-word">today?</span>
              </>
            )}
          </h2>

          <form
            className="hero-composer"
            onSubmit={(e) => {
              e.preventDefault();
              const val = heroInput.trim();
              if (!val) return;
              setHeroInput('');
              void sendMessage(val);
            }}
          >
            <button
              type="button"
              onClick={() => onSelectView('inbox')}
              title="Drop notes into School Dump Inbox"
              aria-label="Upload notes into Inbox"
              className="icon-btn"
              style={{ borderColor: 'transparent', background: 'transparent' }}
            >
              <Plus className="w-[19px] h-[19px]" strokeWidth={2} />
            </button>

            <input
              type="text"
              value={heroInput}
              onChange={(e) => setHeroInput(e.target.value)}
              placeholder={
                isDe
                  ? `Frag aus deinen ${subject.germanName}-Notizen...`
                  : `Ask from your ${subject.name} notes...`
              }
              aria-label={`Ask from your ${subject.name} notes`}
              autoComplete="off"
            />

            <button
              type="submit"
              className="lh-btn red sm"
              style={{ padding: '0 16px' }}
            >
              {isDe ? 'Fragen' : 'Ask'}
            </button>
          </form>

          <div className="chip-row justify-center" role="group" aria-label="Lock chat subject">
            {lockedSubjectPills.map((item) => {
              const active = item.id === subject.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectSubject(item.id);
                    onToast(
                      isDe
                        ? `Gesperrt auf ${item.germanName}-Notizen`
                        : `Locked to ${item.name} notes`
                    );
                  }}
                  aria-pressed={active}
                  className={`lh-chip ${active ? 'active-red' : ''}`}
                >
                  {isDe ? item.germanName : item.name}
                </button>
              );
            })}
          </div>

          <div className="clean-chip-row">
            <button
              type="button"
              onClick={handleStarterCrossCheck}
              className="clean-starter"
            >
              {isDe ? 'Notizen × Enzyklopädie prüfen' : 'Cross-check my notes'}
            </button>
            <button
              type="button"
              onClick={handleStarterPhotosynthesis}
              className="clean-starter"
            >
              {isDe ? 'Photosynthese erklären' : 'Explain Photosynthesis'}
            </button>
            <button
              type="button"
              onClick={onStartWhiteboard}
              className="clean-starter"
            >
              {isDe ? 'Auf Whiteboard zeichnen' : 'Draw on Whiteboard'}
            </button>
            <button
              type="button"
              onClick={() => onSelectView('probe_lek')}
              className="clean-starter"
            >
              {isDe ? 'Probe-LEK erstellen' : 'Build a Probe-LEK'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full max-w-3xl mt-2">
            <button
              type="button"
              onClick={() => onSelectView('inbox')}
              className="paper-card tap text-left px-4 py-3"
            >
              <span className="world-a-heading block text-[15px]" style={{ color: 'var(--ink)' }}>
                {isDe ? 'Schulnotizen ablegen' : 'Drop school notes'}
              </span>
              <span className="muted block text-xs mt-1">
                {isDe
                  ? 'Foto vom Heft machen — wir sortieren es automatisch.'
                  : 'Drop a photo of your notebook — we file it automatically.'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSelectView('workspace')}
              className="paper-card tap text-left px-4 py-3"
            >
              <span className="world-a-heading block text-[15px]" style={{ color: 'var(--ink)' }}>
                {isDe ? 'Heute üben' : 'Practice Today'}
              </span>
              <span className="muted block text-xs mt-1">
                {isDe
                  ? `${subject.flashcards.length} Karten mit Seitenangaben.`
                  : `${subject.flashcards.length} grounded cards with page citations.`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSelectView('probe_lek')}
              className="paper-card tap text-left px-4 py-3"
            >
              <span className="world-a-heading block text-[15px]" style={{ color: 'var(--red)' }}>
                {isDe ? 'Test prüfen' : 'Check My Test'}
              </span>
              <span className="muted block text-xs mt-1">
                {isDe
                  ? 'Probe-LEK im Prüfungsbogen mit Rotstift-Korrektur.'
                  : 'A4 Probe-LEK paper with red-pen margin marks.'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="clean-chat-shell animate-page-enter">
          <div className="clean-chat-top">
            <div className="flex items-center gap-2 flex-wrap">
              <strong className="font-serif text-[16px]" style={{ color: 'var(--ink)' }}>
                {isDe ? subject.germanName : subject.name}
              </strong>
              <button
                type="button"
                data-compact-target="true"
                onClick={() => setCrossCheckEnabled((prev) => !prev)}
                aria-pressed={crossCheckEnabled}
                title={
                  isDe
                    ? 'Notizen automatisch mit Fachquellen abgleichen'
                    : 'Automatically cross-check notes against encyclopedias'
                }
                className={`lh-badge ${crossCheckEnabled ? 'sage' : ''}`}
              >
                {crossCheckEnabled
                  ? isDe
                    ? 'Notizen × Enzyklopädie'
                    : 'Notes × Encyclopedia'
                  : isDe
                    ? 'Nur Notizen'
                    : 'Notes Only'}
              </button>
              <div
                className="inline-flex rounded-full border p-0.5 text-[11px]"
                style={{ borderColor: 'var(--border)', background: 'var(--paper)' }}
                role="group"
                aria-label={isDe ? 'Antwortstil' : 'Tutor response style'}
              >
                <button
                  type="button"
                  data-compact-target="true"
                  onClick={() => setTutorMode('quick_answer')}
                  className="px-2.5 py-0.5 rounded-full font-semibold"
                  style={
                    tutorMode === 'quick_answer'
                      ? { background: 'var(--ink)', color: 'var(--bg)' }
                      : { color: 'var(--muted)' }
                  }
                >
                  {isDe ? 'Direkt' : 'Direct'}
                </button>
                <button
                  type="button"
                  data-compact-target="true"
                  onClick={() => setTutorMode('guide_me')}
                  className="px-2.5 py-0.5 rounded-full font-semibold"
                  style={
                    tutorMode === 'guide_me'
                      ? { background: 'var(--ink)', color: 'var(--bg)' }
                      : { color: 'var(--muted)' }
                  }
                >
                  {isDe ? 'Schrittweise' : 'Guide Me'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNewChat}
              className="lh-btn sm"
            >
              {isDe ? 'Neuer Chat' : 'New Chat'}
            </button>
          </div>

          <div className="clean-thread" aria-live="polite">
            {turns.map((turn) => {
              if (turn.role === 'user') {
                return (
                  <div key={turn.id} className="c-bubble user">
                    {turn.text}
                  </div>
                );
              }

              const structured = turn.structured;
              const openTerm = openTermByTurn[turn.id];

              return (
                <div key={turn.id} className="chat-reply-block">
                  <div className="reply-head">
                    <ZenoAvatar size={28} state={turn.helpful ? 'happy' : 'idle'} />
                    <strong style={{ color: 'var(--ink)' }}>Zeno Tutor</strong>
                    <button
                      type="button"
                      data-compact-target="true"
                      onClick={() => onInspectCitation(turn.citations[0] || '')}
                      className="lh-badge sage"
                      title="Open cited source"
                    >
                      Source: {structured?.sourceLabel || `${subject.name} Notes`}
                    </button>
                  </div>

                  {structured && (
                    <>
                      <p className="m-0 text-[15px] leading-[1.6]" style={{ color: 'var(--ink)' }}>
                        {renderTextWithWavyTerms(structured.intro, structured.wavyTerms, (term, def) =>
                          void handleTermClick(turn.id, term, def)
                        )}
                      </p>

                      <div className="concept-note-card">
                        <div className="concept-note-head">
                          <strong>{structured.keyDefinition.title}</strong>
                          <button
                            type="button"
                            data-compact-target="true"
                            onClick={() =>
                              void handleCopy(
                                `${structured.keyDefinition.title}: ${structured.keyDefinition.body}`,
                                'Definition copied'
                              )
                            }
                            className="mini-act"
                          >
                            Copy
                          </button>
                        </div>
                        <div className="text-[14.5px] leading-[1.5]" style={{ color: 'var(--ink)' }}>
                          {structured.keyDefinition.body}
                        </div>
                      </div>

                      {structured.wordEquation && (
                        <>
                          <div className="eq-sub-lbl">{structured.wordEquation.label}</div>
                          <div className="eq-editorial">{structured.wordEquation.text}</div>
                        </>
                      )}

                      {structured.formulaLine && (
                        <>
                          <div className="eq-sub-lbl">{structured.formulaLine.label}</div>
                          <div
                            className="eq-editorial"
                            style={{ fontFamily: 'var(--font-mono)', fontSize: '14.5px' }}
                          >
                            {structured.formulaLine.text}
                          </div>
                        </>
                      )}

                      {structured.followUp && (
                        <p className="m-0 text-[14.5px] leading-[1.6]" style={{ color: 'var(--ink)' }}>
                          {renderTextWithWavyTerms(structured.followUp, structured.wavyTerms, (term, def) =>
                            void handleTermClick(turn.id, term, def)
                          )}
                        </p>
                      )}

                      {openTerm && (
                        <div className="term-pop" role="region" aria-label={`Definition of ${openTerm.term}`}>
                          <strong style={{ color: 'var(--accent-primary-ink)' }}>{openTerm.term}:</strong>
                          <span style={{ color: 'var(--ink)', flex: 1, minWidth: '140px' }}>
                            {openTerm.def}
                          </span>
                          <button
                            type="button"
                            data-compact-target="true"
                            onClick={() =>
                              setOpenTermByTurn((prev) => ({ ...prev, [turn.id]: null }))
                            }
                            className="mini-act"
                          >
                            Close
                          </button>
                        </div>
                      )}

                      {turn.crossCheck && (
                        <Suspense fallback={null}>
                          <EncyclopediaCrossCheckCard
                            report={turn.crossCheck}
                            languageMode={languageMode}
                            compact
                          />
                        </Suspense>
                      )}

                      <div className="study-cta-bar">
                        <strong>{isDe ? 'Direkt vertiefen?' : 'Want to lock this in?'}</strong>
                        <div className="flex gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={onOpenSpickzettel}
                            className="lh-btn red sm"
                          >
                            Spickzettel
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectView('quiz')}
                            className="lh-btn sm"
                          >
                            {isDe ? 'Übungs-Quiz' : 'Practice Quiz'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="reply-actions">
                    <button
                      type="button"
                      data-compact-target="true"
                      onClick={() =>
                        void handleCopy(
                          structured?.keyDefinition.body || turn.text,
                          'Answer copied'
                        )
                      }
                      className="mini-act"
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      data-compact-target="true"
                      onClick={() => {
                        setTurns((prev) =>
                          prev.map((item) =>
                            item.id === turn.id ? { ...item, helpful: !item.helpful } : item
                          )
                        );
                        onToast('Thanks — saved as helpful');
                      }}
                      className={`mini-act ${turn.helpful ? 'active' : ''}`}
                    >
                      Helpful
                    </button>
                    <button
                      type="button"
                      data-compact-target="true"
                      onClick={() => setShareTurn(turn)}
                      className="mini-act"
                    >
                      Share
                    </button>
                    <span
                      className="text-[11.5px] ml-auto"
                      style={{ color: 'var(--subtle)' }}
                    >
                      Grounded in your notes only
                    </span>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex items-center gap-2.5 text-xs py-2" style={{ color: 'var(--muted)' }}>
                <ZenoAvatar size={26} state="thinking" />
                <span>
                  {isDe
                    ? `Zeno prüft deine ${subject.germanName}-Notizen…`
                    : `Zeno is checking your ${subject.name} notes…`}
                </span>
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          <div className="composer-dock-zone no-print">
            <div className="dock-chips">
              <button
                type="button"
                data-compact-target="true"
                onClick={() => onSelectView('inbox')}
                className="dock-chip"
              >
                Scan
              </button>
              <button
                type="button"
                data-compact-target="true"
                onClick={() => onSelectView('quiz')}
                className="dock-chip"
              >
                Quiz
              </button>
              <button
                type="button"
                data-compact-target="true"
                onClick={() => onSelectView('probe_lek')}
                className="dock-chip"
              >
                Probe-LEK
              </button>
              <button
                type="button"
                data-compact-target="true"
                onClick={() => void sendMessage('Summarize the key points in 3 bullets')}
                className="dock-chip"
              >
                Summarize
              </button>
              <button
                type="button"
                data-compact-target="true"
                onClick={onOpenSpickzettel}
                className="dock-chip"
              >
                Spickzettel
              </button>
            </div>

            <form
              className="clean-dock-composer"
              onSubmit={(e) => {
                e.preventDefault();
                const val = dockInput.trim();
                if (!val) return;
                setDockInput('');
                void sendMessage(val);
              }}
            >
              <button
                type="button"
                onClick={() => onSelectView('inbox')}
                title="Drop notes into School Dump Inbox"
                aria-label="Drop notes into Inbox"
                className="icon-btn"
                style={{ borderColor: 'transparent', background: 'transparent' }}
              >
                <Plus className="w-[18px] h-[18px]" strokeWidth={2} />
              </button>
              <input
                ref={dockInputRef}
                type="text"
                value={dockInput}
                onChange={(e) => setDockInput(e.target.value)}
                placeholder="Reply or ask a follow-up..."
                aria-label="Reply or ask a follow-up"
                autoComplete="off"
              />
              <button
                type="submit"
                disabled={sending || !dockInput.trim()}
                className="lh-btn red sm"
                style={{ padding: '0 15px' }}
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Clean Share Link Modal */}
      {shareTurn && activeSharePayload && (
        <div
          className="fixed inset-0 z-[210] flex items-center justify-center p-4 animate-backdrop-in"
          style={{ background: 'rgba(28, 27, 25, 0.45)' }}
          role="dialog"
          aria-modal="true"
          aria-label="Share Clean Study Link"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShareTurn(null);
          }}
        >
          <div
            className="w-full max-w-[500px] rounded-[14px] border p-5 space-y-3 animate-modal-in"
            style={{
              background: 'var(--paper)',
              borderColor: 'var(--border-strong)',
              boxShadow: 'var(--shadow-pop)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 font-serif text-[19px]" style={{ color: 'var(--ink)' }}>
                Share Clean Study Link
              </h3>
              <button
                type="button"
                onClick={() => setShareTurn(null)}
                aria-label="Close"
                className="icon-btn"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className="rounded-[8px] border px-3 py-2 text-[12.5px]"
              style={{
                background: 'var(--sage-soft)',
                color: 'var(--sage)',
                borderColor: 'rgba(46, 111, 78, 0.22)',
              }}
            >
              Your name, school, and future messages stay <strong>automatically hidden</strong>.
            </div>

            <div className="concept-note-card">
              <div className="concept-note-head">
                <strong>{activeSharePayload.title}</strong>
              </div>
              <div className="text-[13.5px]" style={{ color: 'var(--muted)' }}>
                {activeSharePayload.answer}
              </div>
              {shareTurn.structured?.formulaLine && (
                <div
                  className="mt-2 text-[12px] font-mono"
                  style={{ color: 'var(--ink)' }}
                >
                  {shareTurn.structured.formulaLine.text} · Locked to {subject.name} notes
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={async () => {
                await handleCopy(
                  `${activeSharePayload.title}\n${activeSharePayload.answer}\n${activeSharePayload.privacyNotice}`,
                  'Clean redacted link copied'
                );
                setShareTurn(null);
              }}
              className="lh-btn red w-full"
            >
              Copy Clean Link
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
