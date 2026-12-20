import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Battery,
  BatteryLow,
  BatteryMedium,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CornerDownLeft,
  FileCheck2,
  Inbox,
  Layers,
  MessageSquare,
  Microscope,
  Shield,
  SlidersHorizontal,
  Snowflake,
  Volume2,
} from 'lucide-react';
import type {
  AdaptiveMode,
  ComplexityOverride,
  EnergyLevel,
  LanguageMode,
  MainView,
  SubjectHub,
  UserProfile,
} from '../types/study';
import {
  calculateExamSummary,
  computeCountryGrade,
  getDaysUntilDate,
} from '../utils/gradingEngine';

interface SimpleHomeViewProps {
  subject: SubjectHub;
  subjects: SubjectHub[];
  userProfile: UserProfile;
  adaptiveMode: AdaptiveMode;
  onChangeDensity?: (next: AdaptiveMode) => void;
  complexityOverride: ComplexityOverride;
  onChangeComplexity: (next: ComplexityOverride) => void;
  energyLevel: EnergyLevel;
  onChangeEnergy: (next: EnergyLevel) => void;
  languageMode: LanguageMode;
  streakDays: number;
  streakFreezeActive: boolean;
  onToggleStreakFreeze: () => void;
  inboxPendingCount: number;
  showPowerTools: boolean;
  onTogglePowerTools: () => void;
  onOpenInbox: () => void;
  onOpenAccount: (tab?: 'account' | 'plans') => void;
  onSelectSubject: (id: string) => void;
  onSelectView: (view: MainView) => void;
  onOpenTutor: () => void;
  onOpenScanner?: () => void;
  onOpenSpickzettel?: () => void;
  onQuickAskTutor?: (prompt: string) => void;
}

export const SimpleHomeView: React.FC<SimpleHomeViewProps> = ({
  subject,
  subjects,
  userProfile,
  adaptiveMode,
  onChangeDensity,
  complexityOverride,
  onChangeComplexity,
  energyLevel,
  onChangeEnergy,
  languageMode,
  streakDays,
  streakFreezeActive,
  onToggleStreakFreeze,
  inboxPendingCount,
  showPowerTools,
  onTogglePowerTools,
  onOpenInbox,
  onOpenAccount,
  onSelectSubject,
  onSelectView,
  onOpenTutor,
  onOpenScanner,
  onOpenSpickzettel,
  onQuickAskTutor,
}) => {
  const isDe = languageMode === 'de_only';
  const daysUntil = getDaysUntilDate(subject.upcomingLekDate);
  const [quickPrompt, setQuickPrompt] = useState('');

  const examSummary = useMemo(() => calculateExamSummary(subject.activeExam), [subject.activeExam]);
  const countryGrade = useMemo(
    () =>
      computeCountryGrade(
        examSummary.totalAwarded,
        examSummary.totalMax,
        userProfile.country,
        subject.activeExam.curveStrictness,
        {
          classGrade: userProfile.classGrade,
          useOberstufePoints: userProfile.useOberstufePoints,
          useUkALevel: userProfile.useUkALevel,
          customDeTable: subject.activeExam.customCurveTable,
        }
      ),
    [examSummary, userProfile, subject.activeExam]
  );

  const masteryPct = useMemo(() => {
    if (subject.flashcards.length === 0) return 0;
    const weights = { new: 0.1, shaky: 0.35, solid: 0.75, exam_ready: 1 };
    const total = subject.flashcards.reduce((acc, c) => acc + weights[c.mastery], 0);
    return Math.round((total / subject.flashcards.length) * 100);
  }, [subject.flashcards]);

  // Memory Decay Forecast (F81): find older / shaky topics across subjects
  const fadingUnits = useMemo(() => {
    return subjects
      .map((s) => {
        const shakyCount = s.flashcards.filter((c) => c.mastery === 'shaky' || c.mastery === 'new').length;
        const openWeak = s.weakSpots.filter((w) => !w.cleared).length;
        return { subject: s, shakyCount, openWeak, score: shakyCount + openWeak * 2 };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [subjects]);

  const handleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(
      isDe
        ? `Hallo ${userProfile.name}. Heute üben wir ${subject.germanName}: ${subject.unitName}. Wähle Notizen ablegen, Heute üben oder Test prüfen.`
        : `Hi ${userProfile.name}. Today we are studying ${subject.name}: ${subject.unitName}. Choose Drop Notes, Practice Today, or Check My Test.`
    );
    msg.lang = isDe ? 'de-DE' : 'en-US';
    window.speechSynthesis.speak(msg);
  };

  const handleQuickPromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickPrompt.trim();
    if (!cleaned) {
      onOpenTutor();
      return;
    }
    setQuickPrompt('');
    if (onQuickAskTutor) {
      onQuickAskTutor(cleaned);
    } else {
      onOpenTutor();
    }
  };

  const handleSummarizeUnit = () => {
    const prompt = isDe
      ? `Fasse die wichtigsten Regeln und Fachbegriffe für ${subject.germanName} (${subject.unitName}) kurz mit Seitenangaben zusammen.`
      : `Summarize the key rules and German Fachbegriffe for ${subject.name} (${subject.unitName}) briefly with page citations.`;
    if (onQuickAskTutor) {
      onQuickAskTutor(prompt);
    } else {
      onOpenTutor();
    }
  };

  const isExplorer = adaptiveMode === 'explorer';
  const isFocus = adaptiveMode === 'focus';
  const cardRadius = isExplorer ? 'rounded-[10px] p-6 min-h-[168px]' : 'rounded-[8px] p-5 min-h-[148px]';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-page-enter">
      {/* F82: Calm Exam-Week Countdown & No-Guilt Streak Freeze */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1B19] dark:text-[#F0EDE6] font-mono tabular-nums">
            <CalendarClock className="w-3.5 h-3.5 text-[#57534C] dark:text-[#A39E93]" strokeWidth={1.6} />
            {daysUntil >= 0
              ? isDe
                ? `${subject.germanName}-LEK in ${daysUntil} Tagen (${subject.upcomingLekDate})`
                : `${subject.name} test in ${daysUntil} day${daysUntil === 1 ? '' : 's'} (${subject.upcomingLekDate})`
              : `${subject.germanName} · ${subject.unitName}`}
          </span>
          <span aria-hidden="true" className="text-[#57534C]/55 dark:text-[#A39E93]/55">
            ·
          </span>
          <button
            type="button"
            onClick={() => onOpenAccount('account')}
            className="text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] underline underline-offset-2 font-mono tabular-nums"
          >
            {userProfile.country} ({countryGrade.label})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[#57534C] dark:text-[#A39E93] font-mono tabular-nums">
            {streakDays}d {isDe ? 'Serie' : 'streak'}
          </span>
          <button
            type="button"
            onClick={onToggleStreakFreeze}
            className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-1 text-[11px] font-medium transition-colors ${
              streakFreezeActive
                ? 'border-[#3A5F4C]/40 bg-[#3A5F4C]/10 text-[#3A5F4C] dark:border-[#86C79C]/40 dark:text-[#86C79C]'
                : 'border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
            }`}
            title="No-Guilt Streak Freeze protects your rhythm on sick or rest days"
          >
            <Snowflake className="w-3 h-3" strokeWidth={1.6} />
            {streakFreezeActive
              ? isDe
                ? 'Ruhetag aktiv'
                : 'Rest Freeze On'
              : isDe
                ? 'Ruhetag sichern'
                : 'No-Guilt Freeze'}
          </button>
        </div>
      </div>

      {/* Greeting + Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] font-medium text-[#57534C] dark:text-[#A39E93]">
            {isExplorer
              ? isDe
                ? 'Entdecker-Modus · Einfach & Ruhig'
                : 'Explorer Mode · Simple & Calm'
              : isFocus
                ? isDe
                  ? 'Fokus-Modus · Oberstufe & Operatoren'
                  : 'Focus Mode · Exam Rigor & Sources'
                : isDe
                  ? `Lernheft · ${subject.germanName}`
                  : `Lernheft · ${subject.name}`}
          </p>
          <h1
            className={`mt-1 font-serif font-semibold tracking-tight text-[#1C1B19] dark:text-[#F0EDE6] ${
              isExplorer ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
            }`}
          >
            {isDe
              ? `Hallo ${userProfile.name.split(' ')[0]} — was steht heute an?`
              : `Hi ${userProfile.name.split(' ')[0]} — what are we studying today?`}
          </h1>
          <p className="mt-1 text-sm text-[#57534C] dark:text-[#A39E93]">
            {isExplorer
              ? isDe
                ? 'Tippe einfach auf einen der drei großen Knöpfe.'
                : 'Just tap one of the three buttons below.'
              : `${subject.germanName}: ${subject.unitName}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isExplorer && (
            <button
              type="button"
              onClick={handleReadAloud}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] px-3 py-1.5 text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
            >
              <Volume2 className="w-3.5 h-3.5" strokeWidth={1.6} />
              {isDe ? 'Vorlesen' : 'Read Aloud'}
            </button>
          )}

          {onChangeDensity ? (
            <div
              className="inline-flex items-center rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-0.5 text-[11px]"
              role="group"
              aria-label="Study density"
            >
              {(['explorer', 'builder', 'focus'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeDensity(mode)}
                  className={`px-2.5 py-1 rounded-[5px] font-medium capitalize transition-colors ${
                    adaptiveMode === mode
                      ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513]'
                      : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          ) : null}

          {/* F85 Manual Complexity Override */}
          <div
            className="inline-flex items-center rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-0.5 text-[11px]"
            role="group"
            aria-label="Complexity level"
          >
            {(
              [
                { id: 'simpler', label: isDe ? 'Einfacher' : 'Simpler' },
                { id: 'my_grade', label: isDe ? 'Meine Klasse' : 'My Grade' },
                { id: 'deeper', label: isDe ? 'Tiefer' : 'Go Deeper' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeComplexity(opt.id)}
                className={`px-2.5 py-1 rounded-[5px] font-medium transition-colors ${
                  complexityOverride === opt.id
                    ? 'bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513]'
                    : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Crisp Rectangular Grounded Composer + Quiet Monochrome Text-Link Strip */}
      <div className="space-y-2.5">
        <form
          onSubmit={handleQuickPromptSubmit}
          className="flex items-center gap-2 rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] px-3 py-2 focus-within:border-[#1C1B19] dark:focus-within:border-[#F0EDE6] transition-colors"
        >
          <MessageSquare className="w-4 h-4 text-[#57534C] dark:text-[#A39E93] shrink-0" strokeWidth={1.5} />
          <input
            type="text"
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder={
              isDe
                ? `Frag dein Lernheft zu ${subject.germanName} (${subject.sources.length} Quellen)…`
                : `Ask your ${subject.name} notebook (${subject.sources.length} grounded sources)…`
            }
            className="flex-1 bg-transparent text-sm text-[#1C1B19] dark:text-[#F0EDE6] placeholder:text-[#57534C] dark:placeholder:text-[#A39E93] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-2.5 py-1 text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6] transition-colors"
          >
            <span>{isDe ? 'Fragen' : 'Ask'}</span>
            <CornerDownLeft className="w-3 h-3" strokeWidth={1.6} />
          </button>
        </form>

        {/* Signature Lernheft Quiet Monochrome Text-Link Strip */}
        <nav
          aria-label="Quick study actions"
          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-0.5 text-xs text-[#57534C] dark:text-[#A39E93]"
        >
          <button
            type="button"
            onClick={() => (onOpenScanner ? onOpenScanner() : onOpenInbox())}
            className="hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:underline underline-offset-4 transition-colors"
          >
            {isDe ? 'Scannen' : 'Scan'}
          </button>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <button
            type="button"
            onClick={() => onSelectView('active_learning')}
            className="hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:underline underline-offset-4 transition-colors"
          >
            {isDe ? 'Quiz' : 'Quiz'}
          </button>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <button
            type="button"
            onClick={() => onSelectView('workspace')}
            className="hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:underline underline-offset-4 transition-colors"
          >
            {isDe ? 'Üben' : 'Practice'}
          </button>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <button
            type="button"
            onClick={handleSummarizeUnit}
            className="hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:underline underline-offset-4 transition-colors"
          >
            {isDe ? 'Zusammenfassen' : 'Summarize'}
          </button>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <button
            type="button"
            onClick={() =>
              onOpenSpickzettel ? onOpenSpickzettel() : onSelectView('daily_flow')
            }
            className="hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:underline underline-offset-4 transition-colors"
          >
            Spickzettel
          </button>
        </nav>
      </div>

      {/* F10: Radically Simple 3-Button Home Entry */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={onOpenInbox}
          className={`group text-left border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40 transition-colors flex flex-col justify-between ${cardRadius}`}
        >
          <div className="flex items-start justify-between">
            <div className="w-9 h-9 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] flex items-center justify-center text-[#1C1B19] dark:text-[#F0EDE6]">
              <Inbox className="w-4 h-4" strokeWidth={1.6} />
            </div>
            {inboxPendingCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] font-medium px-2 py-0.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6]">
                {inboxPendingCount} {isDe ? 'neu' : 'to review'}
              </span>
            )}
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <span className={`font-serif font-semibold text-[#1C1B19] dark:text-[#F0EDE6] ${isExplorer ? 'text-xl' : 'text-lg'}`}>
                {isDe ? 'Schulnotizen ablegen' : 'Drop school notes'}
              </span>
              <ArrowRight className="w-4 h-4 text-[#57534C] dark:text-[#A39E93] group-hover:translate-x-0.5 transition-transform" strokeWidth={1.6} />
            </div>
            <p className="mt-1 text-xs text-[#57534C] dark:text-[#A39E93] leading-relaxed">
              {isExplorer
                ? isDe
                  ? 'Foto vom Heft machen — wir sortieren es automatisch.'
                  : 'Drop a photo of your notebook — we file it automatically.'
                : isDe
                  ? 'Ein Posteingang für alle Fotos & PDFs. Erkennt Fach, Thema, Duplikate & Fehler.'
                  : 'One inbox for every photo, worksheet & PDF. Auto-sorts Subject, Topic & duplicates.'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectView(energyLevel === 'fried' ? 'active_learning' : 'workspace')}
          className={`group text-left border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40 transition-colors flex flex-col justify-between ${cardRadius}`}
        >
          <div className="flex items-start justify-between">
            <div className="w-9 h-9 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] flex items-center justify-center text-[#1C1B19] dark:text-[#F0EDE6]">
              <BookOpen className="w-4 h-4" strokeWidth={1.6} />
            </div>
            <span className="text-[11px] font-mono tabular-nums font-medium text-[#3A5F4C] dark:text-[#86C79C]">
              {masteryPct}% {isDe ? 'sicher' : 'ready'}
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <span className={`font-serif font-semibold text-[#1C1B19] dark:text-[#F0EDE6] ${isExplorer ? 'text-xl' : 'text-lg'}`}>
                {isDe ? 'Heute üben' : 'Practice Today'}
              </span>
              <ArrowRight className="w-4 h-4 text-[#57534C] dark:text-[#A39E93] group-hover:translate-x-0.5 transition-transform" strokeWidth={1.6} />
            </div>
            <p className="mt-1 text-xs text-[#57534C] dark:text-[#A39E93] leading-relaxed">
              {energyLevel === 'fried'
                ? isDe
                  ? 'Leichter Modus: Audio-Walk & kurze Karten passend zu deinem Energie-Level.'
                  : 'Low-energy swap: light audio walk & quick visual cards.'
                : isDe
                  ? `${subject.flashcards.length} Karten, Lernhilfen & KI-Tutor mit Seitenangaben.`
                  : `${subject.flashcards.length} grounded cards, confidence check & page-cited tutor.`}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('probe_lek')}
          className={`group text-left border border-[#C62828]/40 dark:border-[#E05252]/40 bg-[#FFFFFF] dark:bg-[#1F1E1B] hover:border-[#C62828] dark:hover:border-[#E05252] transition-colors flex flex-col justify-between ${cardRadius}`}
        >
          <div className="flex items-start justify-between">
            <div className="w-9 h-9 rounded-[6px] border border-[#C62828]/30 bg-[#C62828]/5 dark:border-[#E05252]/35 dark:bg-[#E05252]/10 flex items-center justify-center text-[#C62828] dark:text-[#E05252]">
              <FileCheck2 className="w-4 h-4" strokeWidth={1.6} />
            </div>
            <span className="text-[11px] font-mono tabular-nums font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              {countryGrade.label}
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <span className={`font-serif font-semibold text-[#C62828] dark:text-[#E05252] ${isExplorer ? 'text-xl' : 'text-lg'}`}>
                {isDe ? 'Test prüfen' : 'Check My Test'}
              </span>
              <ArrowRight className="w-4 h-4 text-[#C62828] dark:text-[#E05252] group-hover:translate-x-0.5 transition-transform" strokeWidth={1.6} />
            </div>
            <p className="mt-1 text-xs text-[#57534C] dark:text-[#A39E93] leading-relaxed">
              {isDe
                ? 'Probe-LEK im Prüfungsbogen, Rotstift-Korrektur, Fehler-Mindmap & Was-wäre-wenn.'
                : 'A4 Probe-LEK paper, red-pen margin marks, Mistake Mind Map & What-If simulator.'}
            </p>
          </div>
        </button>
      </div>

      {/* F76: 1-Tap Energy Check-In + Active Subject Switch */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]">
              {isDe ? 'Energie-Check' : 'Energy Check-In'}
            </span>
            <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
              {energyLevel === 'fresh'
                ? isDe
                  ? 'Bereit für eine Probe-LEK'
                  : 'Best for Probe-LEK or Step-Checker'
                : energyLevel === 'normal'
                  ? isDe
                    ? 'Karten + 1 Übungsblock'
                    : 'Balanced cards + 1 active mode'
                  : isDe
                    ? 'Nur Audio-Walk & leichte Wiederholung'
                    : 'Swapped heavy exams for light audio wins'}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'fresh', label: isDe ? 'Frisch' : 'Fresh', icon: Battery },
                { id: 'normal', label: isDe ? 'Normal' : 'Normal', icon: BatteryMedium },
                { id: 'fried', label: isDe ? 'Erschöpft' : 'Fried', icon: BatteryLow },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = energyLevel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeEnergy(opt.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-[6px] border py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#C8C3B8] bg-[#ECE9E2] text-[#1C1B19] dark:border-[#524D45] dark:bg-[#2B2925] dark:text-[#F0EDE6]'
                      : 'border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" strokeWidth={1.6} />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Subject Hub Switch */}
        <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]">
              {isDe ? 'Aktives Fach' : 'Active Subject Hub'}
            </span>
            <button
              type="button"
              onClick={onOpenTutor}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] hover:underline underline-offset-4"
            >
              <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.6} />
              {isDe ? 'Tutor öffnen (T)' : 'Open Tutor (T)'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {subjects.map((s) => {
              const active = s.id === subject.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSubject(s.id)}
                  style={active ? { borderColor: `${s.accentColor}88` } : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#F2F0EA] text-[#1C1B19] dark:bg-[#2A2824] dark:text-[#F0EDE6]'
                      : 'border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.accentColor }}
                  />
                  {isDe ? s.germanName : s.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* F81: Memory Decay Forecast (quiet refresh before tests) */}
      {fadingUnits.length > 0 && !isExplorer && (
        <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-serif text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              {isDe ? 'Erinnerungs-Prognose · 3-Fragen-Refresh' : 'Memory Decay Forecast · 3-Question Refresh'}
            </h2>
            <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
              {isDe ? 'Fängt verblasste Einheiten rechtzeitig ab' : 'Catches 2–3 week fading units early'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {fadingUnits.map(({ subject: s, shakyCount, openWeak }) => (
              <div
                key={s.id}
                className="rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2]/70 dark:bg-[#161513] p-3 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: s.accentColor }} />
                    {isDe ? s.germanName : s.name}
                  </div>
                  <p className="mt-1 text-[11px] text-[#57534C] dark:text-[#A39E93] line-clamp-1">
                    {s.unitName}
                  </p>
                  <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#57534C] dark:text-[#A39E93]">
                    {shakyCount} {isDe ? 'unsicher' : 'shaky'} · {openWeak}{' '}
                    {isDe ? 'offene Fehler' : 'weak spots'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSubject(s.id);
                    onSelectView('active_learning');
                  }}
                  className="text-left text-[11px] font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#3A5F4C] dark:text-[#86C79C]" strokeWidth={1.6} />
                  {isDe ? '3-Fragen-Refresh starten' : 'Start 3-question refresh'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Progressive Disclosure for Power Exam Tools */}
      <div className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" strokeWidth={1.6} />
            <div>
              <h2 className="font-serif text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Erweiterte Prüfungs-Werkzeuge' : 'Advanced Exam Tools'}
              </h2>
              <p className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                {isDe
                  ? 'Lehrer-DNA, Operatoren-Coach, LEK-Vorhersage & Spickzettel'
                  : 'Teacher DNA, Operatoren-Coach, LEK Predictor & Spickzettel'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onTogglePowerTools}
            className="rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] px-3 py-1.5 text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
          >
            {showPowerTools ? (isDe ? 'Ausblenden' : 'Hide Tools') : isDe ? 'Einblenden' : 'Show Power Tools'}
          </button>
        </div>

        <div className="accordion-grid" data-open={showPowerTools ? 'true' : 'false'}>
          <div className="accordion-inner">
            <div className="mt-4 pt-3 border-t border-[#E6E3DC] dark:border-[#33302A] grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => onSelectView('teacher_dna')}
                className="rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] p-3 text-left hover:bg-[#F7F6F2] dark:hover:bg-[#262420] transition-colors"
              >
                <Microscope className="w-4 h-4 text-[#1C1B19] dark:text-[#F0EDE6]" strokeWidth={1.6} />
                <div className="mt-2 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Teacher DNA</div>
                <div className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                  {subject.teacherDna.teacherName}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onSelectView('lek_predictor')}
                className="rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] p-3 text-left hover:bg-[#F7F6F2] dark:hover:bg-[#262420] transition-colors"
              >
                <Shield className="w-4 h-4 text-[#1C1B19] dark:text-[#F0EDE6]" strokeWidth={1.6} />
                <div className="mt-2 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">LEK Predictor</div>
                <div className="text-[11px] font-mono tabular-nums text-[#57534C] dark:text-[#A39E93]">
                  {subject.predictorTopics.filter((t) => t.tier === 'high').length} High ·{' '}
                  {subject.trapAlerts.length} Traps
                </div>
              </button>
              <button
                type="button"
                onClick={() => onSelectView('active_learning')}
                className="rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] p-3 text-left hover:bg-[#F7F6F2] dark:hover:bg-[#262420] transition-colors"
              >
                <Layers className="w-4 h-4 text-[#1C1B19] dark:text-[#F0EDE6]" strokeWidth={1.6} />
                <div className="mt-2 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Active Learning</div>
                <div className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                  Play the Teacher · Boss · Audio Walk
                </div>
              </button>
              <button
                type="button"
                onClick={() => onSelectView('daily_flow')}
                className="rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] p-3 text-left hover:bg-[#F7F6F2] dark:hover:bg-[#262420] transition-colors"
              >
                <BookOpen className="w-4 h-4 text-[#1C1B19] dark:text-[#F0EDE6]" strokeWidth={1.6} />
                <div className="mt-2 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  Calm Flow & A4 Sheet
                </div>
                <div className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                  Spickzettel · Bus Pack · Rooms
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
