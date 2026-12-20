import { useEffect, useMemo, useState } from "react";
import type { SpanChatMessage, TutorMode, UnderlineDeckDraft } from "../../types/chat";
import type { AdaptiveMode, LangMode } from "../../types/subjects";
import { t } from "../../data/copy";
import { StudyChatComposer } from "./StudyChatComposer";
import { CleanShareSheet } from "./CleanShareSheet";
import { MustKnowRecap } from "./MustKnowRecap";
import { QuickReplyRow } from "./QuickReplyRow";
import { SpanText } from "./SpanText";
import { StepDots } from "./StepDots";
import { StudentEcho } from "./StudentEcho";
import { UnderlineDeckConfirm } from "./UnderlineDeckConfirm";
import { UnderlineLegend } from "./UnderlineLegend";

export function TutorColumn({
  messages,
  lang,
  adaptive,
  examLock,
  mode,
  hasApiKey,
  ungrounded,
  onMode,
  onSend,
  onCite,
  onSaveCards,
  onSpickzettel,
  onAttachPdf,
}: {
  messages: SpanChatMessage[];
  lang: LangMode;
  adaptive: AdaptiveMode;
  examLock: boolean;
  mode: TutorMode;
  hasApiKey: boolean;
  ungrounded: boolean;
  onMode: (mode: TutorMode) => void;
  onSend: (text: string) => void;
  onCite?: (citationId: string) => void;
  onSaveCards: (cards: UnderlineDeckDraft[]) => void;
  onSpickzettel: (lines: string[]) => void;
  onAttachPdf?: (text: string) => void;
}) {
  const [legendSeen, setLegendSeen] = useState(false);
  const [share, setShare] = useState<string | null>(null);
  const [deck, setDeck] = useState<UnderlineDeckDraft[] | null>(null);

  const recapLines = useMemo(() => {
    return messages
      .filter((m) => m.role === "tutor")
      .flatMap((m) => m.spans)
      .filter((s) => s.kind === "must_know")
      .map((s) => s.text);
  }, [messages]);

  const markedTurns = messages.filter((m) => m.spans.some((s) => s.kind !== "plain")).length;
  const firstMarkedId = messages.find((m) => m.spans.some((s) => s.kind !== "plain"))?.id;
  const hasMarkedReply = Boolean(firstMarkedId);

  useEffect(() => {
    if (hasMarkedReply) setLegendSeen(true);
  }, [hasMarkedReply]);

  function buildDeck(): UnderlineDeckDraft[] {
    return messages.flatMap((message) =>
      message.spans
        .filter((span) => span.kind === "must_know" || span.kind === "key_term" || span.kind === "mistake")
        .map((span, i) => ({
          id: `${message.id}-${i}`,
          front: span.kind === "mistake" ? `Watch for this: ${span.text}` : span.text,
          back: span.reason ?? span.text,
          kind: span.kind as UnderlineDeckDraft["kind"],
          citation: message.citation,
          origin: message.sourceOrigin ?? "teacher",
          keep: true,
        })),
    );
  }

  return (
    <section className="mx-auto w-full max-w-[720px]">
      {ungrounded ? <p className="muted mb-3 text-sm">{t("ungrounded", lang)}</p> : null}
      {!examLock ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {(
            [
              ["guide_me", "Guide me"],
              ["quick_answer", "Quick answer"],
              ["teachers_way", "Teacher's way"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="tap rounded-full border px-3 text-sm"
              style={{
                borderColor: mode === id ? "var(--ink)" : "var(--hairline)",
              }}
              onClick={() => onMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
      ) : (
        <p className="muted mb-3 text-sm">{t("examLock", lang)}</p>
      )}

      <div className="space-y-3">
        {messages.map((message) => {
          if (message.role === "echo" && !examLock) {
            return (
              <StudentEcho
                key={message.id}
                message={message}
                lang={lang}
                adaptive={adaptive}
                showLegend={legendSeen && firstMarkedId === message.id}
                onCite={onCite}
              />
            );
          }
          if (message.role === "student") {
            return (
              <article key={message.id} className="paper-card ml-auto max-w-[92%] p-3">
                <p className="chat-body">{message.rawText}</p>
              </article>
            );
          }
          const marked = message.spans.some((s) => s.kind !== "plain");
          return (
            <article key={message.id} className="paper-card max-w-[92%] p-3">
              {message.step ? <StepDots current={message.step.current} total={message.step.total} /> : null}
              {message.fallbackPlain ? (
                <p className="chat-body">{message.rawText}</p>
              ) : (
                <SpanText spans={message.spans} adaptive={adaptive} onCite={onCite} />
              )}
              {message.fallbackPlain ? (
                <button type="button" className="mt-2 text-sm underline">
                  Retry marks
                </button>
              ) : null}
              {message.isDemo && !hasApiKey ? <p className="muted mt-2 text-[12px]">{t("demo", lang)}</p> : null}
              {message.citation ? (
                <p className="muted mt-1 text-[12px]">
                  {message.citation}
                  {message.sourceOrigin === "ai_added" ? ` · ${t("aiCitation", lang)}` : ""}
                </p>
              ) : null}
              {marked && legendSeen && firstMarkedId === message.id ? (
                <UnderlineLegend compact={adaptive === "focus"} />
              ) : null}
              <button type="button" className="mt-2 text-[12px] underline" onClick={() => setShare(message.rawText)}>
                Share explanation
              </button>
            </article>
          );
        })}
      </div>

      <QuickReplyRow hidden={examLock} onPick={onSend} />

      <MustKnowRecap
        lines={recapLines}
        onSpickzettel={() => onSpickzettel(recapLines)}
        onQuiz={() => onSend("Quiz me")}
      />

      {markedTurns >= 2 ? (
        <button type="button" className="tap mt-3 text-sm underline" onClick={() => setDeck(buildDeck())}>
          Underlines to flashcards
        </button>
      ) : null}

      <StudyChatComposer disabled={examLock} onSend={onSend} onAttachPdf={onAttachPdf} />

      {share ? (
        <CleanShareSheet title="Tutor explanation" body={share} lang={lang} onClose={() => setShare(null)} />
      ) : null}
      {deck ? (
        <UnderlineDeckConfirm
          cards={deck}
          onToggle={(id) =>
            setDeck(deck.map((card) => (card.id === id ? { ...card, keep: !card.keep } : card)))
          }
          onSave={() => {
            onSaveCards(deck.filter((c) => c.keep));
            setDeck(null);
          }}
          onClose={() => setDeck(null)}
        />
      ) : null}
    </section>
  );
}
