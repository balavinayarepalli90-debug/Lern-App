import { useMemo, useState } from 'react';
import { safeArray } from '@/lib/safeArray';
import { pluralizeCard } from '@/lib/pluralize';
import { countMastery, formatMastery, rateCard, revealSolution, type MasteryLevel } from '@/lib/mastery';
import { normalizeCards } from '@/lib/normalizeWorkspace';
import type { SubjectHub } from '@/data/subjects';
import { HOOKE_DEMO_RAW, HOOKE_DEMO_SPANS, STUDENT_ECHO_RAW } from '@/data/f102Demo';
import { extractMustKnow, validateSpans } from '@/lib/spanValidator';
import { buildCleanShare } from '@/lib/cleanShare';
import { detectGaps } from '@/lib/gapRules';
import { PHOTOSYNTHESE_NOTES, ZELLATMUNG } from '@/data/conceptMaps';

interface Props {
  subject: SubjectHub;
  language: 'bilingual' | 'de';
  examMode: boolean;
  cardIndex: number;
  hintCount: number;
  showSolution: boolean;
  mastery: MasteryLevel[];
  onCardIndex: (index: number) => void;
  onHintCount: (count: number) => void;
  onShowSolution: (value: boolean) => void;
  onMastery: (levels: MasteryLevel[]) => void;
}

export default function StudyWorkspace({
  subject,
  language,
  examMode,
  cardIndex,
  hintCount,
  showSolution,
  mastery,
  onCardIndex,
  onHintCount,
  onShowSolution,
  onMastery,
}: Props) {
  const cards = normalizeCards(subject.cards);
  const card = cards[cardIndex] ?? cards[0];
  const counts = countMastery(mastery.length ? mastery : cards.map((item) => item.mastery));
  const [shareOpen, setShareOpen] = useState(false);
  const demo = validateSpans(HOOKE_DEMO_RAW, HOOKE_DEMO_SPANS);
  const recap = extractMustKnow(demo.spans);
  const share = buildCleanShare({
    id: 'turn-1',
    title: `${subject.name} tutor note`,
    date: '2026-12-19',
    answer: HOOKE_DEMO_RAW,
    laterMessages: ['later private turn'],
    points: 19,
    note: 2,
    redPen: ['Einheit!'],
    teacherDna: ['Missing Unit'],
  });

  const gap = useMemo(() => {
    if (subject.id !== 'biology') return null;
    return detectGaps({
      teacherSources: subject.sources.map((source) => ({
        id: source.id,
        subject: subject.name,
        title: source.title,
        origin: 'teacher',
        excerpt: PHOTOSYNTHESE_NOTES,
      })),
      notesText: PHOTOSYNTHESE_NOTES,
      concept: ZELLATMUNG,
      examMode,
      candidates: [
        {
          sourceId: 'gap-bio-zellatmung-01',
          title: 'Zellatmung and word equation, class 8',
          url: 'https://www.khanacademy.org/science/biology/zellatmung',
          provider: 'Khan Academy',
          gradeBand: '8',
          whyItHelpsGrade: 'Often paired with Photosynthese on LEKs for Vergleich tasks.',
          hasAuthor: true,
        },
      ],
    });
  }, [examMode, subject]);

  if (!card) {
    return (
      <div className="paper-card p-6">
        <h2 className="text-xl font-bold">Add your {subject.name} notes to begin</h2>
        <p className="text-[var(--muted)]">No flashcards are filed for this subject yet.</p>
      </div>
    );
  }

  const hints = safeArray(card.hints);

  return (
    <div className="space-y-4" data-testid="study-workspace">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{subject.name}</p>
          <h2 className="text-2xl font-bold">Study Workspace</h2>
          <p className="text-sm text-[var(--muted)]" title={subject.unit}>{subject.unit}</p>
        </div>
        <div data-testid="mastery-counts" className="text-sm">
          Mastery {formatMastery(counts)}
        </div>
      </div>

      <div className="paper-card p-5" data-testid="flashcard">
        <p className="text-lg font-semibold">{card.front}</p>
        {language === 'bilingual' && <p className="mt-2 text-sm text-[var(--muted)]">EN+DE · Fachbegriffe stay German</p>}
        {language === 'de' && <p className="mt-2 text-sm text-[var(--muted)]">Nur Deutsch</p>}
        {!examMode && hintCount > 0 && (
          <ol className="mt-3 list-decimal pl-5 text-sm">
            {hints.slice(0, hintCount).map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ol>
        )}
        {showSolution && !examMode && <p className="mt-3">{card.back}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn" onClick={() => onHintCount(Math.min(hints.length, hintCount + 1))} disabled={examMode}>
            Hint
          </button>
          <button
            className="btn"
            data-testid="show-solution"
            onClick={() => {
              revealSolution(counts);
              onShowSolution(true);
            }}
            disabled={examMode}
          >
            Show Solution
          </button>
          <button className="btn" onClick={() => onCardIndex((cardIndex + 1) % Math.max(cards.length, 1))}>
            Next
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['shaky', 'solid', 'examReady'] as MasteryLevel[]).map((level) => (
            <button
              key={level}
              className="btn"
              onClick={() => onMastery(rateCard(mastery.length ? mastery : cards.map((item) => item.mastery), cardIndex, level))}
            >
              {level === 'examReady' ? 'Exam-Ready' : level[0].toUpperCase() + level.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="paper-card p-4" data-testid="weak-spots">
        {pluralizeCard(subject.weakSpotCount)}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {safeArray(subject.drills).map((drill) => (
          <div key={drill.id} className="paper-card p-4" data-testid="quick-drill">
            <p className="font-semibold">{drill.title}</p>
            <p className="text-sm text-[var(--muted)]">{drill.body}</p>
          </div>
        ))}
      </div>

      {!examMode && gap?.visibleCard && (
        <div className="paper-card p-4" data-testid="f101-gap-card">
          <p className="text-xs uppercase tracking-wide text-[var(--red)]">Source gap · 1 of {gap.pending.length}</p>
          <p className="font-semibold">{gap.visibleCard.title}</p>
          <p className="text-sm">{gap.visibleCard.whyItHelpsGrade}</p>
          <div className="mt-3 flex gap-2">
            <button className="btn">Preview</button>
            <button className="btn btn-primary">Add</button>
            <button className="btn">Skip</button>
          </div>
        </div>
      )}

      {!examMode && (
        <div className="paper-card p-4" data-testid="f102-demo">
          <p className="text-xs uppercase tracking-wide text-[var(--muted)]">Demo tutor · no API key</p>
          <p className="mt-2">
            {demo.spans.map((span, index) => (
              <span key={`${span.text}-${index}`} className={span.kind === 'plain' ? '' : `underline-${span.kind}`} title={span.reason}>
                {span.text}
              </span>
            ))}
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">Student echo stays unchanged: {STUDENT_ECHO_RAW}</p>
          <div className="mt-3 paper-card p-3 print-world" data-testid="must-know-recap">
            <p className="text-xs uppercase">Must-Know Recap</p>
            {recap.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <button className="btn mt-3" onClick={() => setShareOpen(true)}>Clean Study Share</button>
          {shareOpen && (
            <div className="mt-3 paper-card p-3" data-testid="share-preview">
              <p className="font-semibold">{share.title}</p>
              <p>{share.answer}</p>
              <p className="text-sm text-[var(--muted)]">{share.privacyNotice}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
