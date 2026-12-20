import type { ChatMessage, UnderlineSpan } from '../../types/chat';
import { DefinitionCard } from './DefinitionCard';
import { EquationBlock } from './EquationBlock';
import { MessageActionBar } from './MessageActionBar';
import { RecapStrip } from './RecapStrip';
import { StudentEchoCard, UnderlineLegend } from './StudentEchoCard';
import { UnderlinedText } from './UnderlinedText';

export function TutorMessage({
  message,
  accent,
  legendCompact,
  onToggleLegend,
  onSaveFlashcard,
  onFeedback,
  onAddNotes,
  onShare,
  onSpickzettel,
}: {
  message: ChatMessage;
  accent: string;
  legendCompact: boolean;
  onToggleLegend: () => void;
  onSaveFlashcard: (span: UnderlineSpan) => void;
  onFeedback: (value: 'up' | 'down') => void;
  onAddNotes: () => void;
  onShare: () => void;
  onSpickzettel: () => void;
}) {
  const citation = message.citations[0];
  const streaming = message.status === 'streaming';

  return (
    <article className="mt-5" aria-live="polite">
      {citation && message.status === 'complete' && (
        <p className="mb-2 inline-flex min-h-8 items-center rounded-full border px-2 text-xs" style={{ borderColor: accent, background: 'color-mix(in srgb, var(--card) 92%, transparent)' }}>
          {citation.kind === 'teacher_source' ? 'Teacher Source' : 'AI-Added Source'} · {citation.label}
        </p>
      )}
      {streaming && (
        <p className="mb-2 flex items-center gap-2 text-sm" role="status" style={{ color: 'var(--secondary)' }}>
          <span className="writing-dot" />
          Writing...
        </p>
      )}
      {message.status === 'aborted' && (
        <p className="mb-2 text-sm" role="status" style={{ color: 'var(--secondary)' }}>
          Stopped
        </p>
      )}
      {(message.beats ?? []).map((beat) => {
        const spans = message.status === 'complete' ? message.spans.filter((span) => span.beatId === beat.id) : [];
        if (beat.type === 'intro' || beat.type === 'wrap_up') {
          return (
            <p key={beat.id} className="mt-3 text-[15px] leading-[1.6]">
              {message.status === 'complete' ? (
                <UnderlinedText text={beat.text} spans={spans} onSaveFlashcard={onSaveFlashcard} />
              ) : (
                beat.text
              )}
            </p>
          );
        }
        if (beat.type === 'definition_card') {
          return (
            <DefinitionCard key={beat.id} title={beat.title} body={beat.body} copyText={beat.copyText} citation={citation} accent={accent}>
              {message.status === 'complete' ? (
                <UnderlinedText text={beat.body} spans={spans} onSaveFlashcard={onSaveFlashcard} />
              ) : (
                beat.body
              )}
            </DefinitionCard>
          );
        }
        return <EquationBlock key={beat.id} wordEquation={beat.wordEquation} latex={beat.latex} />;
      })}
      {message.echo && message.status === 'complete' && <StudentEchoCard echo={message.echo} />}
      {message.status === 'complete' && message.spans.length > 0 && (
        <UnderlineLegend compact={legendCompact} onToggle={onToggleLegend} />
      )}
      {message.suggestSpickzettel && message.status === 'complete' && <RecapStrip onOpen={onSpickzettel} />}
      {message.status === 'complete' && (
        <MessageActionBar message={message} onFeedback={onFeedback} onAddNotes={onAddNotes} onShare={onShare} />
      )}
    </article>
  );
}
