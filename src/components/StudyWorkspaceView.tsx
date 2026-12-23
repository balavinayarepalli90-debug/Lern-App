import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  AlertTriangle,
  Flame,
  Zap,
  PenTool,
  ShieldAlert,
  Sunrise,
  BookOpen,
  MessageSquare,
  Send,
  Plus,
  ListChecks,
  TrendingUp,
  Volume2,
  Lightbulb,
  BatteryLow,
  Headphones,
} from 'lucide-react';
import { pluralize } from '../lib/pluralize';
import type {
  AdaptiveMode,
  ComplexityOverride,
  ConfidenceLevel,
  EnergyLevel,
  Flashcard,
  GroundedSource,
  LanguageMode,
  MasteryLevel,
  SubjectHub,
} from '../types/study';
import { getDaysUntilDate } from '../utils/gradingEngine';
import { streamGroundedCoach } from '../services/geminiService';
import { safeArray } from '../lib/safeArray';
import { formatOpenBossCards } from '../lib/formatters';
import { getSubjectSchema } from '../data/subjectSchemas';
import { UnitPathList } from './study/UnitPathList';
import { subjectById, type SubjectId } from '../types/subjects';
import { toF101Subject } from '../lib/hubSources';

interface StudyWorkspaceViewProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  streakDays: number;
  survivalModeActive: boolean;
  onToggleSurvivalMode: () => void;
  activeCardIndex: number;
  hintLevel: 0 | 1 | 2 | 3; // 0 = question, 1 = hint1, 2 = hint2, 3 = solution
  onSetHintLevel: (lvl: 0 | 1 | 2 | 3) => void;
  onNextCard: () => void;
  onRateCardMastery: (cardId: string, level: MasteryLevel) => void;
  onInspectCitation: (source: GroundedSource, pageNumber?: number) => void;
  onJumpToActiveMode: (modeId: string) => void;
  onOpenMorningWarmup: () => void;
  onOpenPredictor?: () => void;
  onAddFlashcard?: (card: Flashcard) => void;
  adaptiveMode?: AdaptiveMode;
  complexityOverride?: ComplexityOverride;
  energyLevel?: EnergyLevel;
}

type TopicStatus = 'covered' | 'open' | 'outlook';
type ExplanationWay = 'story' | 'visual_steps' | 'table' | 'quick_formula' | 'example';

function classifyBinderTopic(topic: string): TopicStatus {
  if (/\b(OFFEN|unfertig|fehlt|leer|nicht im Hefter|nicht abgeschlossen)\b/i.test(topic)) {
    return 'open';
  }
  if (/\b(Ausblick|Deckblatt|noch keine Seiten)\b/i.test(topic)) {
    return 'outlook';
  }
  return 'covered';
}

function getSubjectSillyDrill(subject: SubjectHub, languageMode: LanguageMode): { title: string; subtitle: string } {
  const schema = getSubjectSchema(subject.id);
  return {
    title: languageMode === 'de_only' ? schema.sillyErrorDrill.titleDe : schema.sillyErrorDrill.title,
    subtitle: languageMode === 'de_only' ? schema.sillyErrorDrill.subtitleDe : schema.sillyErrorDrill.subtitle,
  };
}

function getWhyShouldICareFallback(subject: SubjectHub, card: Flashcard): string {
  if (card.whyCare) return card.whyCare;
  const id = subject.id.toLowerCase();
  if (id === 'biology') {
    return `Why it matters: Explains how your own body digests meals, fuels sports training, and heals scrapes (${card.topicLabel}).`;
  }
  if (id === 'physics') {
    return `Why it matters: The same mechanics behind bike gears, cranes, wheelchair ramps, and climbing pulleys (${card.topicLabel}).`;
  }
  if (id === 'math') {
    return `Why it matters: Used to compare trip costs, track descent curves, and verify real-world measurements cleanly (${card.topicLabel}).`;
  }
  if (id === 'german') {
    return `Why it matters: Sharpens how you argue persuasively in debates and read character motives between the lines (${card.topicLabel}).`;
  }
  if (id === 'english') {
    return `Why it matters: Helps you tell clear timelines in interviews, travel stories, and civil-rights essays (${card.topicLabel}).`;
  }
  if (id === 'history' || id === 'politische_bildung') {
    return `Why it matters: Connects primary sources and constitutional rules to how decisions affect everyday citizens today (${card.topicLabel}).`;
  }
  return `Why it matters: Direct real-world application of ${card.topicLabel} straight from your class materials.`;
}

interface MasteryRingProps {
  count: number;
  total: number;
  label: string;
  color: string;
}

const MasteryRing: React.FC<MasteryRingProps> = ({ count, total, label, color }) => {
  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, count / total) : 0;
  const offset = circumference * (1 - ratio);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative w-14 h-14 flex items-center justify-center">
        <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            className="stroke-[#E6E3DC] dark:stroke-[#33302A]"
            strokeWidth="5.5"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="mastery-ring-arc"
          />
        </svg>
        <span
          key={count}
          className="absolute font-mono tabular-nums text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] animate-quiet-check"
        >
          {count}
        </span>
      </div>
      <span className="text-[11px] font-medium text-[#57534C] dark:text-[#A39E93]">{label}</span>
    </div>
  );
};

export const StudyWorkspaceView: React.FC<StudyWorkspaceViewProps> = ({
  subject,
  languageMode,
  streakDays,
  survivalModeActive,
  onToggleSurvivalMode,
  activeCardIndex,
  hintLevel,
  onSetHintLevel,
  onNextCard,
  onRateCardMastery,
  onInspectCitation,
  onJumpToActiveMode,
  onOpenMorningWarmup,
  onOpenPredictor,
  onAddFlashcard,
  adaptiveMode = 'builder',
  complexityOverride = 'my_grade',
  energyLevel = 'normal',
}) => {
  const [justChecked, setJustChecked] = useState(false);
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [blindSpotAlert, setBlindSpotAlert] = useState(false);
  const [explanationWay, setExplanationWay] = useState<ExplanationWay>('story');
  const [coachQuestion, setCoachQuestion] = useState('');
  const [coachAnswer, setCoachAnswer] = useState('');
  const [coachStreaming, setCoachStreaming] = useState(false);
  const [coachNotice, setCoachNotice] = useState<string | null>(null);
  const [coachCardSaved, setCoachCardSaved] = useState(false);
  const [topicsFilter, setTopicsFilter] = useState<'all' | 'open'>('all');

  const allFlashcards = safeArray(subject.flashcards);
  const allWeakSpots = safeArray(subject.weakSpots);
  const allSources = safeArray(subject.sources);
  const allStandardTopics = safeArray(subject.standardCurriculumTopics);
  const allCompareTables = safeArray(subject.compareTables);
  const subjectDrill = getSubjectSillyDrill(subject, languageMode);

  const visibleCards: Flashcard[] = survivalModeActive
    ? allFlashcards.filter((c) => c.mastery === 'shaky' || c.mastery === 'new')
    : allFlashcards;

  const cards = visibleCards.length > 0 ? visibleCards : allFlashcards;
  const currentCard = cards.length > 0 ? cards[activeCardIndex % cards.length] : undefined;

  useEffect(() => {
    setTopicsFilter('all');
  }, [subject.id]);

  useEffect(() => {
    setConfidence(null);
    setBlindSpotAlert(false);
    setExplanationWay('story');
  }, [currentCard?.id]);

  const counts = {
    new: allFlashcards.filter((c) => c.mastery === 'new').length,
    shaky: allFlashcards.filter((c) => c.mastery === 'shaky').length,
    solid: allFlashcards.filter((c) => c.mastery === 'solid').length,
    exam_ready: allFlashcards.filter((c) => c.mastery === 'exam_ready').length,
  };
  const totalCards = allFlashcards.length;
  const openWeakSpots = allWeakSpots.filter((w) => !w.cleared).length;
  const daysUntilLek = getDaysUntilDate(subject.upcomingLekDate);

  const isExplorerLike = adaptiveMode === 'explorer' || complexityOverride === 'simpler';
  const isFocusLike = adaptiveMode === 'focus' || complexityOverride === 'deeper';

  const classifiedTopics = allStandardTopics.map((topic, index) => ({
    index,
    topic,
    status: classifyBinderTopic(topic),
  }));
  const openTopicsCount = classifiedTopics.filter((item) => item.status === 'open').length;
  const filteredTopics =
    topicsFilter === 'open'
      ? classifiedTopics.filter((item) => item.status === 'open')
      : classifiedTopics;

  const handleCitationClick = () => {
    if (!currentCard) return;
    const src = allSources.find((s) => s.id === currentCard.sourceId) || allSources[0];
    if (!src) return;
    const pageMatch = (currentCard.sourceCitation ?? '').match(/(\d+)/);
    const pageNum = pageMatch ? parseInt(pageMatch[1], 10) : 1;
    onInspectCitation(src, pageNum);
  };

  const handleReadAloud = () => {
    if (!currentCard || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const text =
      languageMode === 'de_only'
        ? `${currentCard.frontDe}. ${hintLevel === 3 ? currentCard.backDe : ''}`
        : `${currentCard.frontEn}. ${hintLevel === 3 ? currentCard.backEn : ''}`;
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = languageMode === 'de_only' ? 'de-DE' : 'en-US';
    window.speechSynthesis.speak(utt);
  };

  const handleRate = (level: MasteryLevel) => {
    if (!currentCard) return;
    const isBlindSpot = confidence === 'sure' && level === 'shaky';
    onRateCardMastery(currentCard.id, level);
    setJustChecked(true);
    setBlindSpotAlert(isBlindSpot);
    window.setTimeout(() => {
      setJustChecked(false);
      setBlindSpotAlert(false);
      onNextCard();
    }, isBlindSpot ? 900 : 320);
  };

  const handleAskCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = coachQuestion.trim();
    if (!q || coachStreaming) return;
    setCoachStreaming(true);
    setCoachAnswer('');
    setCoachNotice(null);
    setCoachCardSaved(false);
    try {
      const res = await streamGroundedCoach({
        subject,
        question: q,
        languageMode,
        onDelta: (chunk) => setCoachAnswer((prev) => prev + chunk),
      });
      if (res.notice) setCoachNotice(res.notice);
    } finally {
      setCoachStreaming(false);
    }
  };

  const handleSaveCoachFlashcard = () => {
    if (!onAddFlashcard || !coachQuestion.trim() || !coachAnswer.trim()) return;
    const firstCitation = subject.sources[0]?.shortCitation || 'AB S. 1';
    onAddFlashcard({
      id: `fc-coach-${Date.now()}`,
      topicId: subject.predictorTopics[0]?.id || 'coach-topic',
      topicLabel: `Grounded Coach · ${subject.germanName}`,
      type: 'concept',
      frontDe: coachQuestion.trim(),
      frontEn: coachQuestion.trim(),
      backDe: coachAnswer.trim(),
      backEn: coachAnswer.trim(),
      fachbegriffe: subject.sources[0]?.pages[0]?.fachbegriffe?.slice(0, 3) ?? [subject.germanName],
      hint1De: `Siehe ${firstCitation} in deinen hochgeladenen Unterlagen.`,
      hint1En: `Check ${firstCitation} in your uploaded notes.`,
      hint2De: 'Formuliere die Regel mit dem exakten Fachbegriff.',
      hint2En: 'State the core rule with the exact German Fachbegriff.',
      sourceId: subject.sources[0]?.id || 'src-coach',
      sourceCitation: firstCitation,
      mastery: 'new',
      reviewCount: 0,
    });
    setCoachCardSaved(true);
  };

  const renderDifferentWayContent = (card: Flashcard) => {
    const baseText = languageMode === 'de_only' ? card.backDe : card.backEn;
    if (explanationWay === 'story') {
      return (
        <div className="space-y-1.5">
          <div className="text-sm font-medium text-[#1C1B19] dark:text-[#F0EDE6] leading-relaxed">
            {baseText}
          </div>
          {languageMode === 'en_de' && (
            <div className="text-xs font-serif text-[#57534C] dark:text-[#A39E93]">
              Prüfungsformulierung (DE): {card.backDe}
            </div>
          )}
        </div>
      );
    }
    if (explanationWay === 'visual_steps') {
      return (
        <ol className="space-y-1.5 text-xs text-[#1C1B19] dark:text-[#F0EDE6]">
          <li className="flex items-start gap-2">
            <span className="font-mono font-semibold text-[#57534C] dark:text-[#A39E93]">01</span>
            <span>{languageMode === 'de_only' ? card.hint1De : card.hint1En}</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="font-mono font-semibold text-[#57534C] dark:text-[#A39E93]">02</span>
            <span>{languageMode === 'de_only' ? card.hint2De : card.hint2En}</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="font-mono font-semibold text-[#3A5F4C] dark:text-[#86C79C]">03</span>
            <span className="font-medium">{baseText}</span>
          </li>
        </ol>
      );
    }
    if (explanationWay === 'table') {
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <tbody>
              <tr className="border-b border-[#E6E3DC] dark:border-[#33302A]">
                <th className="py-1.5 pr-3 font-semibold text-[#57534C] dark:text-[#A39E93] w-32">Topic</th>
                <td className="py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]">{card.topicLabel}</td>
              </tr>
              <tr className="border-b border-[#E6E3DC] dark:border-[#33302A]">
                <th className="py-1.5 pr-3 font-semibold text-[#57534C] dark:text-[#A39E93]">Fachbegriffe</th>
                <td className="py-1.5 font-mono text-[#1C1B19] dark:text-[#F0EDE6]">{card.fachbegriffe.join(' · ')}</td>
              </tr>
              <tr className="border-b border-[#E6E3DC] dark:border-[#33302A]">
                <th className="py-1.5 pr-3 font-semibold text-[#57534C] dark:text-[#A39E93]">Core Rule</th>
                <td className="py-1.5 text-[#1C1B19] dark:text-[#F0EDE6]">{baseText}</td>
              </tr>
              <tr>
                <th className="py-1.5 pr-3 font-semibold text-[#57534C] dark:text-[#A39E93]">Source</th>
                <td className="py-1.5 font-mono text-[#57534C] dark:text-[#A39E93]">[{card.sourceCitation}]</td>
              </tr>
            </tbody>
          </table>
        </div>
      );
    }
    if (explanationWay === 'quick_formula') {
      return (
        <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] px-3 py-2.5 font-mono text-xs text-[#1C1B19] dark:text-[#F0EDE6] space-y-1">
          <div className="text-[10px] uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
            Key Rule / Formula Line
          </div>
          <div className="font-semibold">{card.fachbegriffe.join(' → ')}</div>
          <div className="text-[#57534C] dark:text-[#A39E93] font-sans">
            {languageMode === 'de_only' ? card.hint1De : card.hint1En}
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-1.5 text-xs text-[#1C1B19] dark:text-[#F0EDE6]">
        <div className="font-semibold text-[#3A5F4C] dark:text-[#86C79C]">
          Exam-Ready Model Answer ({subject.teacherDna.teacherName}):
        </div>
        <p className="font-serif leading-relaxed">{card.backDe}</p>
        <p className="text-[#57534C] dark:text-[#A39E93]">{getWhyShouldICareFallback(subject, card)}</p>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-page-enter">
      {/* F76 Energy Check-In Calm Banner when Fried */}
      {energyLevel === 'fried' && (
        <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#1C1B19] dark:text-[#F0EDE6]">
            <BatteryLow className="w-4 h-4 text-[#8B6D38] dark:text-[#E2B866] shrink-0" />
            <span>
              Low-energy mode active — skip heavy tests today and try a calm Audio Flashcard Walk or 5-Min Warm-Up instead.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onJumpToActiveMode('flashcards')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Audio Walk Mode</span>
            </button>
            <button
              type="button"
              onClick={onOpenMorningWarmup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold"
            >
              <Sunrise className="w-3.5 h-3.5" />
              <span>5-Min Warm-Up</span>
            </button>
          </div>
        </div>
      )}

      {/* Night-Before Survival Mode Banner (auto-triggers <= 3 days before LEK) */}
      {daysUntilLek >= 0 && daysUntilLek <= 3 && (
        <div className="rounded-md border border-[#C62828]/40 dark:border-[#E05252]/40 bg-white dark:bg-[#1F1E1B] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#C62828] dark:text-[#E05252] mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {languageMode === 'de_only'
                  ? `Last-Minute-Modus · LEK in ${daysUntilLek} Tagen (${subject.upcomingLekDate})`
                  : `Night-Before Survival Mode · LEK in ${daysUntilLek} days (${subject.upcomingLekDate})`}
              </div>
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                {survivalModeActive
                  ? 'Filtering workspace strictly to New/Shaky concepts and open Weak Spots.'
                  : 'Showing full unit deck. Toggle Survival Mode to lock onto shaky concepts only.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleSurvivalMode}
            className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap transition-colors ${
              survivalModeActive
                ? 'bg-[#C62828] dark:bg-[#E05252] text-white'
                : 'border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]'
            }`}
          >
            {survivalModeActive ? 'Survival Filter: On' : 'Enable Survival Filter'}
          </button>
        </div>
      )}

      {/* Vaia-Style Unit Mastery Rings + Streak Header */}
      <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#57534C] dark:text-[#A39E93] uppercase">
            <span>{languageMode === 'de_only' ? 'Lernstand der Einheit' : 'Unit Mastery'}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#1C1B19] dark:text-[#F0EDE6] font-mono tabular-nums">
              <Flame className="w-3.5 h-3.5 text-[#8C5638] dark:text-[#D99B66]" />
              Streak {pluralize(streakDays, 'day')}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenMorningWarmup}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:underline"
          >
            <Sunrise className="w-3.5 h-3.5 text-[#8B6D38] dark:text-[#E2B866]" />
            <span>5-Min Morning Warm-Up</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 justify-items-center">
          <MasteryRing count={counts.new} total={totalCards} label="New" color="#9A958B" />
          <MasteryRing count={counts.shaky} total={totalCards} label="Shaky" color="#B7791F" />
          <MasteryRing count={counts.solid} total={totalCards} label="Solid" color={subject.accentColor} />
          <MasteryRing count={counts.exam_ready} total={totalCards} label="Exam-Ready" color="#3A5F4C" />
        </div>
      </section>

      <UnitPathList
        subject={subjectById(toF101Subject(subject.id) as SubjectId)}
        items={allFlashcards.slice(0, 8).map((card, index) => ({
          id: card.id,
          title: card.topicLabel,
          mastery: card.mastery,
          current: index === activeCardIndex,
        }))}
        onContinue={() => onSetHintLevel(0)}
      />

      {/* Active Grounded Study Card (or calm empty state when cards.length === 0) */}
      {!currentCard ? (
        <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-6 space-y-2">
          <div className="text-xs font-mono uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
            {subject.name} · Study Cards
          </div>
          <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
            {languageMode === 'de_only'
              ? `Noch keine Lernkarten für ${subject.germanName}`
              : `No study cards in ${subject.name} yet`}
          </h2>
          <p className="text-xs text-[#57534C] dark:text-[#A39E93] leading-relaxed">
            {languageMode === 'de_only'
              ? `Lade dein ${subject.germanName}-Arbeitsblatt oder ein Tafelfoto hoch, um quellenbasierte Karten zu erstellen.`
              : `Add your ${subject.name} worksheet or board photo to generate grounded flashcards.`}
          </p>
        </section>
      ) : (
        <section
          key={currentCard.id}
          className={`border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] space-y-5 animate-card-flip ${
            isExplorerLike ? 'rounded-[10px] p-7' : isFocusLike ? 'rounded-[6px] p-5' : 'rounded-[8px] p-6'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#57534C] dark:text-[#A39E93]">
              <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6] tracking-wide">
                {currentCard.topicLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                Card {(activeCardIndex % cards.length) + 1} / {cards.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isExplorerLike && (
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Read Aloud</span>
                </button>
              )}

              {/* Clickable Exact-Page Grounded Source Citation */}
              <button
                type="button"
                onClick={handleCitationClick}
                title="Inspect exact uploaded source page"
                className="font-mono text-xs px-2 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6] transition-colors whitespace-nowrap"
              >
                [{currentCard.sourceCitation}]
              </button>
            </div>
          </div>

          {/* Prompt */}
          <div className="space-y-2.5">
            <h1
              className={`font-serif font-semibold tracking-tight text-[#1C1B19] dark:text-[#F0EDE6] leading-snug ${
                isExplorerLike ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {languageMode === 'de_only' ? currentCard.frontDe : currentCard.frontEn}
            </h1>
            {languageMode === 'en_de' && (
              <p className="text-sm text-[#57534C] dark:text-[#A39E93] font-serif italic">
                DE: {currentCard.frontDe}
              </p>
            )}
            <div className="pt-1 text-xs text-[#57534C] dark:text-[#A39E93]">
              <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Fachbegriffe: </span>
              <span>{safeArray(currentCard.fachbegriffe).join(' · ') || '—'}</span>
            </div>

            {/* F57 "Why Should I Care?" Bridge */}
            <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 text-xs text-[#57534C] dark:text-[#A39E93] flex items-start gap-2">
              <Lightbulb className="w-3.5 h-3.5 text-[#8B6D38] dark:text-[#E2B866] mt-0.5 shrink-0" />
              <span>{getWhyShouldICareFallback(subject, currentCard)}</span>
            </div>
          </div>

          {/* F56 Confidence Calibration (before flipping) */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-medium text-[#57534C] dark:text-[#A39E93]">
              {languageMode === 'de_only' ? 'Wie sicher bist du?' : 'Confidence check:'}
            </span>
            <div
              role="group"
              aria-label="Confidence calibration"
              className="inline-flex items-center p-0.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420]"
            >
              {(
                [
                  ['guess', languageMode === 'de_only' ? 'Geraten' : 'Guess'],
                  ['kind_of', languageMode === 'de_only' ? 'Unsicher' : 'Kind of'],
                  ['sure', languageMode === 'de_only' ? 'Sicher' : 'Sure'],
                ] as const
              ).map(([lvl, label]) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setConfidence(lvl)}
                  aria-pressed={confidence === lvl}
                  className={`px-2.5 py-1 rounded-[4px] text-[11px] font-medium transition-colors ${
                    confidence === lvl
                      ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                      : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 2-Step Hint Ladder Controls (Outside Exam Mode) */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onSetHintLevel(hintLevel >= 1 ? hintLevel : 1)}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
                hintLevel >= 1
                  ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6]'
                  : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
              }`}
            >
              Hint 1 (Rule)
            </button>
            <button
              type="button"
              onClick={() => onSetHintLevel(hintLevel >= 2 ? hintLevel : 2)}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold border transition-colors ${
                hintLevel >= 2
                  ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6]'
                  : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
              }`}
            >
              Hint 2 (Setup)
            </button>
            <button
              type="button"
              onClick={() => onSetHintLevel(hintLevel === 3 ? 0 : 3)}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-[#1C1B19] text-white hover:bg-[#33312E] dark:bg-[#F0EDE6] dark:text-[#161513] dark:hover:bg-[#E2DDD4] transition-colors"
            >
              {hintLevel === 3 ? 'Hide Solution' : 'Show Solution'}
            </button>

            <button
              type="button"
              onClick={onNextCard}
              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            >
              <span>Next (N)</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Progressive Hint & Solution Area */}
          {hintLevel >= 1 && (
            <div className="space-y-2.5 pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] animate-ink-reveal">
              <div className="text-xs text-[#57534C] dark:text-[#A39E93]">
                <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Hint 1 · </span>
                {languageMode === 'de_only' ? currentCard.hint1De : currentCard.hint1En}
              </div>

              {hintLevel >= 2 && (
                <div className="text-xs text-[#57534C] dark:text-[#A39E93] animate-ink-reveal">
                  <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Hint 2 · </span>
                  {languageMode === 'de_only' ? currentCard.hint2De : currentCard.hint2En}
                </div>
              )}

              {hintLevel === 3 && (
                <div className="mt-3 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-3 animate-ink-reveal">
                  {/* F59 "Different Way" 5-Tab Switcher */}
                  <div className="flex flex-wrap items-center gap-1 pb-2 border-b border-[#E6E3DC] dark:border-[#33302A]">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#57534C] dark:text-[#A39E93] mr-1">
                      Different Way:
                    </span>
                    {(
                      [
                        ['story', 'Story'],
                        ['visual_steps', 'Visual Steps'],
                        ['table', 'Table'],
                        ['quick_formula', 'Quick Formula'],
                        ['example', 'Example'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setExplanationWay(id)}
                        className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                          explanationWay === id
                            ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                            : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {renderDifferentWayContent(currentCard)}

                  {/* Blind Spot Warning (Sure + Shaky) */}
                  {blindSpotAlert && (
                    <div className="rounded border border-[#C62828]/40 dark:border-[#E05252]/40 bg-white dark:bg-[#1F1E1B] px-3 py-2 text-xs text-[#C62828] dark:text-[#E05252] font-medium flex items-center gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Blind Spot Alert: Marked Sure but rated Shaky — flagged for extra review.</span>
                    </div>
                  )}

                  {/* Quiet Mastery Rating */}
                  <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                      Rate mastery to update rings:
                    </span>
                    {justChecked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3A5F4C] dark:text-[#86C79C] animate-quiet-check">
                        <Check className="w-4 h-4" />
                        Saved
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRate('shaky')}
                          className="px-2.5 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#8B6D38] dark:text-[#E2B866] hover:border-[#8B6D38] dark:hover:border-[#E2B866]"
                        >
                          Shaky
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRate('solid')}
                          className="px-2.5 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#3B5B7A] dark:text-[#89B4DF] hover:border-[#3B5B7A] dark:hover:border-[#89B4DF]"
                        >
                          Solid
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRate('exam_ready')}
                          className="px-2.5 py-1 rounded border border-[#3A5F4C] bg-[#3A5F4C] text-xs font-medium text-white hover:opacity-90"
                        >
                          Exam-Ready
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Quick-Launch Active Practice Strip (Subject-Aware, Zero Physics Bleed) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onJumpToActiveMode('silly_bootcamp')}
          className="stationery-card rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-4 text-left hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              {subjectDrill.title}
            </span>
            <Zap className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" />
          </div>
          <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
            {subjectDrill.subtitle}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onJumpToActiveMode('play_teacher')}
          className="stationery-card rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-4 text-left hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Play the Teacher</span>
            <PenTool className="w-4 h-4 text-[#C62828] dark:text-[#E05252]" />
          </div>
          <p className="text-xs text-[#57534C] dark:text-[#A39E93]">Spot 2 hidden red-pen errors</p>
        </button>

        <button
          type="button"
          onClick={() => onJumpToActiveMode('weak_spots')}
          className="stationery-card rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-4 text-left hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Weak Spots</span>
            <ShieldAlert className="w-4 h-4 text-[#C62828] dark:text-[#E05252]" />
          </div>
          <p className="text-xs text-[#C62828] dark:text-[#E05252] font-medium tabular-nums">
            {formatOpenBossCards(openWeakSpots)}
          </p>
        </button>
      </section>

      {/* Complete Binder Topics Index (All Uploaded School Dossier Topics) */}
      {allStandardTopics.length > 0 && (
        <section
          data-testid="binder-topics-section"
          className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-[#1C1B19] dark:text-[#F0EDE6]" />
                <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  {languageMode === 'de_only'
                    ? `Alle Themen im ${subject.germanName}-Hefter`
                    : `All Topics in Your ${subject.name} Binder`}
                </h2>
                <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[#57534C] dark:text-[#A39E93]">
                  {allStandardTopics.length}
                </span>
              </div>
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                {languageMode === 'de_only'
                  ? 'Vollständige Themenliste aus deinen hochgeladenen Hefter-Fotos & Arbeitsblättern.'
                  : 'Complete topic index from your uploaded school binder photos & returned tests.'}
              </p>
            </div>

            {openTopicsCount > 0 && (
              <div
                role="group"
                aria-label="Filter binder topics"
                className="inline-flex items-center p-0.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setTopicsFilter('all')}
                  aria-pressed={topicsFilter === 'all'}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-[4px] transition-colors ${
                    topicsFilter === 'all'
                      ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                      : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                  }`}
                >
                  {languageMode === 'de_only' ? 'Alle' : 'All'} ({subject.standardCurriculumTopics.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTopicsFilter('open')}
                  aria-pressed={topicsFilter === 'open'}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-[4px] transition-colors ${
                    topicsFilter === 'open'
                      ? 'bg-[#8B6D38] text-white dark:bg-[#E2B866] dark:text-[#161513]'
                      : 'text-[#8B6D38] dark:text-[#E2B866] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                  }`}
                >
                  Offen im Hefter ({openTopicsCount})
                </button>
              </div>
            )}
          </div>

          <ol className="divide-y divide-[#E6E3DC]/70 dark:divide-[#33302A] border-t border-[#E6E3DC] dark:border-[#33302A]">
            {filteredTopics.map(({ index, topic, status }) => (
              <li
                key={`${subject.id}-topic-${index}`}
                data-testid="binder-topic-item"
                className="py-2.5 flex items-start justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="font-mono tabular-nums text-[11px] text-[#57534C] dark:text-[#A39E93] w-5 shrink-0 pt-0.5">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[#1C1B19] dark:text-[#F0EDE6] leading-relaxed">{topic}</span>
                </div>
                <span
                  className={`shrink-0 font-mono text-[10px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${
                    status === 'open'
                      ? 'border-[#8B6D38]/40 bg-[#FBF6EB] text-[#8B6D38] dark:border-[#5C4924] dark:bg-[#2B2316] dark:text-[#E8C57A]'
                      : status === 'outlook'
                      ? 'border-[#3B5B7A]/35 bg-[#F2F6FA] text-[#3B5B7A] dark:border-[#314A63] dark:bg-[#19232E] dark:text-[#9BC2E6]'
                      : 'border-[#3A5F4C]/35 bg-[#F1F7F3] text-[#3A5F4C] dark:border-[#345940] dark:bg-[#1B2A20] dark:text-[#86C79C]'
                  }`}
                >
                  {status === 'open'
                    ? 'OFFEN im Hefter'
                    : status === 'outlook'
                    ? 'Ausblick'
                    : 'Im Hefter'}
                </span>
              </li>
            ))}
          </ol>

          <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
              {subject.sources.length} {languageMode === 'de_only' ? 'Quellen verknüpft' : 'grounded sources linked'} · {subject.flashcards.length}{' '}
              {languageMode === 'de_only' ? 'Lernkarten' : 'flashcards'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {subject.sources[0] && (
                <button
                  type="button"
                  onClick={() => onInspectCitation(subject.sources[0], 1)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[11px] font-semibold text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{languageMode === 'de_only' ? 'Hefter-Quelle öffnen' : 'Inspect First Source'}</span>
                </button>
              )}
              {onOpenPredictor && (
                <button
                  type="button"
                  onClick={onOpenPredictor}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[11px] font-semibold text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{languageMode === 'de_only' ? 'LEK-Vorhersage öffnen' : 'Open LEK Predictor'}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Grounded Socratic Notes Coach (Streams live strictly from uploaded Subject Hub sources) */}
      <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#1C1B19] dark:text-[#F0EDE6]" />
            <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              {languageMode === 'de_only'
                ? `Quellen-Coach · Frage deine ${subject.germanName}-Unterlagen`
                : `Grounded Notes Coach · Ask Your ${subject.name} Sources`}
            </h2>
          </div>
          <span className="font-mono text-[10px] text-[#57534C] dark:text-[#A39E93]">
            Locked to {subject.sources.length} uploaded source{subject.sources.length === 1 ? '' : 's'}
          </span>
        </div>

        <form onSubmit={handleAskCoach} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={coachQuestion}
            onChange={(e) => setCoachQuestion(e.target.value)}
            placeholder={
              languageMode === 'de_only'
                ? 'Frag nach einem Fachbegriff, einer Regel oder einer Falle aus deinen Arbeitsblättern…'
                : 'Ask about a Fachbegriff, rule, or tricky trap from your uploaded worksheets…'
            }
            aria-label="Ask your grounded notes"
            className="flex-1 min-w-[220px] px-3 py-2 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] text-xs text-[#1C1B19] dark:text-[#F0EDE6] placeholder:text-[#57534C]/70 dark:placeholder:text-[#A39E93]/60 focus:outline-none focus:border-[#1C1B19] dark:focus:border-[#F0EDE6]"
          />
          <button
            type="submit"
            disabled={coachStreaming || !coachQuestion.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1C1B19] text-white hover:bg-[#33312E] dark:bg-[#F0EDE6] dark:text-[#161513] dark:hover:bg-[#E2DDD4] text-xs font-semibold disabled:opacity-45"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{coachStreaming ? 'Streaming…' : 'Ask Notes'}</span>
          </button>
        </form>

        {(coachAnswer || coachStreaming) && (
          <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-2.5 animate-ink-reveal">
            <div className="text-xs text-[#1C1B19] dark:text-[#F0EDE6] leading-relaxed whitespace-pre-wrap">
              {coachAnswer.split(/(\*\*[^*]+\*\*|\[[^\]]+\])/g).map((part, idx) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                  return (
                    <strong key={idx} className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                      {part.slice(2, -2)}
                    </strong>
                  );
                }
                if (part.startsWith('[') && part.endsWith(']')) {
                  return (
                    <span
                      key={idx}
                      className="font-mono text-[11px] px-1 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6]"
                    >
                      {part}
                    </span>
                  );
                }
                return <React.Fragment key={idx}>{part}</React.Fragment>;
              })}
              {coachStreaming && <span className="animate-ink-caret" aria-hidden="true" />}
            </div>

            {!coachStreaming && (
              <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                  {coachNotice || `Calibrated for ${subject.teacherDna.teacherName}`}
                </span>
                {onAddFlashcard && (
                  <button
                    type="button"
                    disabled={coachCardSaved}
                    onClick={handleSaveCoachFlashcard}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[11px] font-semibold text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6] disabled:text-[#3A5F4C] dark:disabled:text-[#86C79C] disabled:border-[#3A5F4C]/40"
                  >
                    {coachCardSaved ? (
                      <>
                        <Check className="w-3 h-3 text-[#3A5F4C] dark:text-[#86C79C]" />
                        <span>Saved to Deck</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" />
                        <span>Turn into Flashcard</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Compare X vs. Y Grounded Cheat Table */}
      {allCompareTables.map((table) => (
        <section
          key={table.id}
          className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" />
              <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {languageMode === 'de_only' ? table.titleDe : table.titleEn}
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#57534C] dark:text-[#A39E93]">
              [{table.sourceCitation}]
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]">
                  <th className="py-2 pr-3 font-semibold">Kriterium</th>
                  {safeArray(table.columns).map((col) => (
                    <th key={col} className="py-2 px-3 font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E3DC]/70 dark:divide-[#33302A]">
                {safeArray(table.rows).map((row) => (
                  <tr key={row.criterion}>
                    <td className="py-2.5 pr-3 font-medium text-[#1C1B19] dark:text-[#F0EDE6]">
                      {row.criterion}
                    </td>
                    {safeArray(row.values).map((val, idx) => (
                      <td key={idx} className="py-2.5 px-3 text-[#57534C] dark:text-[#A39E93] font-mono text-[11px]">
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
};
