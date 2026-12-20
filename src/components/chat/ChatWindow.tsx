import { useEffect, useMemo, useState } from 'react';
import type { SubjectCode, UnderlineSpan } from '../../types/chat';
import { DEMO_SLOTS, DEMO_TASKS } from '../../data/demoFixtures';
import { subjectByCode } from '../../data/subjects';
import { useChatStream } from '../../hooks/useChatStream';
import { pickHomeDecision } from '../../lib/homeDecision';
import { LH_KEYS, readVersioned, writeVersioned } from '../../lib/lhStorage';
import { ActionChipRail } from './ActionChipRail';
import { AttachConfirmSheet } from './AttachConfirmSheet';
import { ChatComposer } from './ChatComposer';
import { CleanShareModal } from './CleanShareModal';
import { HomeDecisionCard } from './HomeDecisionCard';
import { SpickzettelView } from './SpickzettelView';
import { TutorMessage } from './TutorMessage';

export function ChatWindow({
  subject,
  languageMode,
  onOpenSubject,
}: {
  subject: SubjectCode;
  languageMode: 'DE' | 'EN' | 'BILINGUAL';
  onOpenSubject: (code: SubjectCode) => void;
}) {
  const { thread, streamState, send, stop, newThread, setFeedback, demoMode } = useChatStream(subject);
  const [draft, setDraft] = useState(() => readVersioned<Record<string, string>>(LH_KEYS.drafts, {})[thread?.id ?? ''] ?? '');
  const [skipped, setSkipped] = useState(false);
  const [attach, setAttach] = useState(false);
  const [share, setShare] = useState(false);
  const [legendCompact, setLegendCompact] = useState(true);
  const [spick, setSpick] = useState<string | null>(null);
  const meta = subjectByCode(subject);
  const decision = useMemo(() => pickHomeDecision(DEMO_SLOTS, DEMO_TASKS), []);
  const empty = !thread || thread.messages.length === 0;

  useEffect(() => {
    newThread(subject);
    setSkipped(false);
  }, [newThread, subject]);

  useEffect(() => {
    if (!thread) return;
    const drafts = readVersioned<Record<string, string>>(LH_KEYS.drafts, {});
    writeVersioned(LH_KEYS.drafts, { ...drafts, [thread.id]: draft });
  }, [draft, thread]);

  const saveFlashcard = (span: UnderlineSpan) => {
    const cards = readVersioned<Array<{ id: string; front: string; back: string }>>(LH_KEYS.flashcards, []);
    writeVersioned(LH_KEYS.flashcards, [...cards, { id: span.id, front: span.text, back: span.reason }]);
  };

  const addNotes = (text: string) => {
    const notes = readVersioned<string[]>(LH_KEYS.notes, []);
    writeVersioned(LH_KEYS.notes, [...notes, text]);
  };

  const submit = (text = draft) => {
    void send(text, subject);
    setDraft('');
  };

  const lastTutor = [...(thread?.messages ?? [])].reverse().find((message) => message.role === 'tutor' && message.status === 'complete');

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col">
      <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 md:max-w-[680px] lg:max-w-[720px]">
        <div className="flex items-center justify-between gap-2 py-2 text-xs" style={{ color: 'var(--secondary)' }}>
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: `var(${meta.accentVar})` }} />
            {languageMode === 'DE' ? meta.nameDe : meta.name}
          </span>
          {demoMode && <span>Demo mode</span>}
        </div>
        <div className="flex-1 overflow-auto pb-4">
          {empty && !skipped && (
            <HomeDecisionCard
              decision={decision}
              onPrimary={() => {
                if (decision.kind === 'gap' && decision.subject) {
                  void send(`Fill the source gap for ${subjectByCode(decision.subject).name}`, decision.subject);
                  return;
                }
                if (decision.subject) onOpenSubject(decision.subject);
              }}
              onSkip={() => setSkipped(true)}
            />
          )}
          {thread?.messages.map((message) =>
            message.role === 'user' ? (
              <div key={message.id} className="mt-4 flex justify-end">
                <p className="max-w-[78%] rounded-[14px] rounded-br-[4px] px-3.5 py-2.5 text-sm" style={{ background: 'var(--user-bubble)', color: 'var(--user-bubble-ink)' }}>
                  {message.rawText}
                </p>
              </div>
            ) : (
              <TutorMessage
                key={message.id}
                message={message}
                accent={`var(${meta.accentVar})`}
                legendCompact={legendCompact}
                onToggleLegend={() => setLegendCompact((value) => !value)}
                onSaveFlashcard={saveFlashcard}
                onFeedback={(value) => setFeedback(message.id, value)}
                onAddNotes={() => addNotes(message.rawText)}
                onShare={() => setShare(true)}
                onSpickzettel={() => setSpick(message.id)}
              />
            ),
          )}
        </div>
        <ActionChipRail
          onChip={(chip) => {
            if (chip === 'Scan') {
              setAttach(true);
              return;
            }
            if (chip === 'Spickzettel' && lastTutor) {
              setSpick(lastTutor.id);
              return;
            }
            const prompts: Record<string, string> = {
              Quiz: `Quiz me on ${meta.name}`,
              'Exam prep': `Exam prep for ${meta.name}`,
              'Practice test': `Practice test for ${meta.name}`,
              Summarize: `Summarize ${meta.name}`,
              Flashcards: `Flashcards for ${meta.name}`,
            };
            setDraft(prompts[chip] ?? chip);
          }}
        />
        <ChatComposer
          value={draft}
          onChange={setDraft}
          onSend={() => submit()}
          onStop={stop}
          streamState={streamState}
          onAttach={() => setAttach(true)}
          onMic={() => setAttach(true)}
        />
      </div>
      {attach && (
        <AttachConfirmSheet
          onClose={() => setAttach(false)}
          onConfirm={(text) => {
            setDraft(text);
            setAttach(false);
          }}
        />
      )}
      {share && thread && <CleanShareModal thread={thread} onClose={() => setShare(false)} />}
      {spick && lastTutor && <SpickzettelView message={lastTutor} title={thread?.title ?? meta.name} onClose={() => setSpick(null)} />}
    </div>
  );
}
