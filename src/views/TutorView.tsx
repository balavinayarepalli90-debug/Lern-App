import { useEffect, useMemo, useState } from "react";
import { TutorColumn } from "../components/chat/TutorColumn";
import { DEMO_CHATS } from "../data/demoSeeds/chats";
import { demoTurn, studentMessage } from "../lib/demoTutor";
import type { SpanChatMessage, TutorMode, UnderlineDeckDraft } from "../types/chat";
import type { AdaptiveMode, LangMode, SubjectId } from "../types/subjects";

export function TutorView({
  subject,
  lang,
  adaptive,
  examLock,
  ungrounded,
  hasApiKey,
  onSaveCards,
  onSpickzettel,
  onAttachPdf,
}: {
  subject: SubjectId;
  lang: LangMode;
  adaptive: AdaptiveMode;
  examLock: boolean;
  ungrounded: boolean;
  hasApiKey: boolean;
  onSaveCards: (cards: UnderlineDeckDraft[]) => void;
  onSpickzettel: (lines: string[]) => void;
  onAttachPdf: (text: string) => void;
}) {
  const seed = useMemo(() => DEMO_CHATS[subject] ?? [], [subject]);
  const [messages, setMessages] = useState<SpanChatMessage[]>(seed);
  const [mode, setMode] = useState<TutorMode>("guide_me");

  useEffect(() => {
    setMessages(seed);
  }, [seed]);

  const send = (text: string) => {
    const nextStudent = studentMessage(text);
    setMessages((current) => [...current, nextStudent, ...demoTurn(subject, text, mode)]);
  };

  return (
    <TutorColumn
      messages={messages.length > 0 ? messages : seed}
      lang={lang}
      adaptive={adaptive}
      examLock={examLock}
      mode={mode}
      hasApiKey={hasApiKey}
      ungrounded={ungrounded}
      onMode={setMode}
      onSend={send}
      onSaveCards={onSaveCards}
      onSpickzettel={onSpickzettel}
      onAttachPdf={onAttachPdf}
    />
  );
}
