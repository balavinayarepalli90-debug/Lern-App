import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Flag,
  FileText,
  Layers,
  CheckSquare,
  Scale,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  LanguageMode,
  LikelihoodTier,
  RealTeacherCardProfile,
  SubjectHub,
} from '../types/study';
import { TEACHER_DNA_METADATA } from '../data/teacherDnaProfiles';
import { runCoherenceGate } from '../utils/gradingEngine';
import { safeArray } from '../lib/safeArray';

type PredictorTab = 'predictions' | 'traps' | 'weights' | 'drills';

interface LekPredictorViewProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  onBumpHomeworkStruggle: (topicId: string) => void;
  onSubmitPostTestFeedback: (appearedTopicIds: string[]) => void;
  onGeneratePredictedExam: () => void;
  generatingExam: boolean;
}

export const LekPredictorView: React.FC<LekPredictorViewProps> = ({
  subject,
  languageMode,
  onBumpHomeworkStruggle,
  onSubmitPostTestFeedback,
  onGeneratePredictedExam,
  generatingExam,
}) => {
  const predictorTopics = safeArray(subject.predictorTopics);
  const trapAlerts = safeArray(subject.trapAlerts);
  const sources = safeArray(subject.sources);
  const curriculumTopics = safeArray(subject.standardCurriculumTopics);
  const subProfiles = safeArray(subject.teacherDna?.subProfiles);
  const examTasks = safeArray(subject.activeExam?.tasks);

  const [activeTab, setActiveTab] = useState<PredictorTab>('predictions');
  const [feedbackIds, setFeedbackIds] = useState<Set<string>>(
    () =>
      new Set(
        predictorTopics
          .filter((t) => t.postTestAppeared === true)
          .map((t) => t.id)
      )
  );
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [showCoherenceDetails, setShowCoherenceDetails] = useState(false);
  const [showPipelineDetails, setShowPipelineDetails] = useState(false);

  const [selectedCardId, setSelectedCardId] = useState<string>(
    subject.teacherDna?.activeSubProfileId ?? subProfiles[0]?.id ?? ''
  );
  const [completedDrills, setCompletedDrills] = useState<Set<string>>(new Set());

  const coherenceChecks = examTasks.map((task) => {
    const r = runCoherenceGate(task, []);
    return {
      aufgabeId: task.aufgabeId,
      passed: r.passed,
      prerequisite: r.prerequisite,
      rule: r.ruleApplied,
      application: r.applicationCheck,
      isFreshVariation: !r.isVerbatimCopy,
      warning: r.note,
    };
  });
  const coherence = {
    passedCount: coherenceChecks.filter((c) => c.passed).length,
    totalCount: coherenceChecks.length,
    checks: coherenceChecks,
  };

  useEffect(() => {
    const nextSubProfiles = safeArray(subject.teacherDna?.subProfiles);
    setSelectedCardId(subject.teacherDna?.activeSubProfileId ?? nextSubProfiles[0]?.id ?? '');
    setFeedbackIds(
      new Set(
        safeArray(subject.predictorTopics)
          .filter((t) => t.postTestAppeared === true)
          .map((t) => t.id)
      )
    );
  }, [subject.id, subject.teacherDna?.activeSubProfileId]);

  const activeCardProfile: RealTeacherCardProfile | null =
    subProfiles.find((p) => p.id === selectedCardId) ?? subProfiles[0] ?? null;
  const activeCardDrills = safeArray(activeCardProfile?.predictorDrills);
  const activeCardTraps = safeArray(activeCardProfile?.traps);
  const activeCardFreePoints = safeArray(activeCardProfile?.freePoints);
  const crossSubjectWeights = safeArray(TEACHER_DNA_METADATA.crossSubjectWeights);

  const toggleDrill = (key: string) => {
    setCompletedDrills((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleAppeared = (id: string) => {
    setFeedbackIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setFeedbackSaved(false);
  };

  const handleSaveFeedback = () => {
    onSubmitPostTestFeedback(Array.from(feedbackIds));
    setFeedbackSaved(true);
    window.setTimeout(() => setFeedbackSaved(false), 3000);
  };

  const tiers: {
    key: LikelihoodTier;
    title: string;
    subtitle: string;
    borderClass: string;
    labelColor: string;
  }[] = [
    {
      key: 'high',
      title: 'High Likelihood',
      subtitle: 'Direct match across uploaded notes, Teacher DNA & real returned corrections',
      borderClass: 'border-[#B4432E]/40 dark:border-[#E05252]/40',
      labelColor: 'text-[#B4432E] dark:text-[#E05252]',
    },
    {
      key: 'medium',
      title: 'Medium Likelihood',
      subtitle: 'Practiced in class/homework - watch for 2× struggle auto-bump',
      borderClass: 'border-[#8B6D38]/40 dark:border-[#E2B866]/40',
      labelColor: 'text-[#8B6D38] dark:text-[#E2B866]',
    },
    {
      key: 'wildcard',
      title: 'Wildcard / Joker',
      subtitle: 'Transfer twist or syllabus edge case observed on returned papers',
      borderClass: 'border-[#EAE2D8] dark:border-[#443E3A]',
      labelColor: 'text-[#6B655F] dark:text-[#C8BFB5]',
    },
  ];

  const cardHeading = activeCardProfile
    ? activeCardProfile.nameOnPaper && activeCardProfile.teacher
      ? `Karte · ${activeCardProfile.teacher} - ${activeCardProfile.subject}`
      : `Karte · ${activeCardProfile.subject}`
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-page-enter">
      {/* Header + One-Click Generate Predicted Probe-LEK */}
      <header className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EAE2D8] dark:border-[#443E3A]">
        <div>
          <h1 className="font-serif text-xl font-bold text-[#292524] dark:text-[#FFF8F0] tracking-tight">
            {languageMode === 'de_only'
              ? `LEK-Vorhersage · ${subject.germanName}`
              : `LEK Predictor (Next-Test Forecaster) · ${subject.name}`}
          </h1>
          <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5] mt-1">
            3-layer weighted forecast with honest qualitative tiers - Layer 2 real corrections override raw notebook topics.
          </p>
        </div>

        <button
          type="button"
          onClick={onGeneratePredictedExam}
          disabled={generatingExam}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#B4432E] dark:bg-[#E05252] text-white text-xs font-semibold hover:bg-[#963522] disabled:opacity-50 whitespace-nowrap"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>
            {generatingExam ? 'Building Predicted Probe-LEK…' : 'Generate Predicted Probe-LEK'}
          </span>
        </button>
      </header>

      {/* Global Predictor Motto Banner (aligned heading copy, zero PII) */}
      <section className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] border-l-[3px] border-l-[#B4432E] dark:border-l-[#E05252] bg-[#FDFCF9] dark:bg-[#3D3835] px-4 py-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#B4432E] dark:text-[#E05252]">
          {subProfiles.length === 2
            ? `Zwei Lehrer-Muster · Pro Fach eine Regel · ${TEACHER_DNA_METADATA.klasse}`
            : `Pro Fach eine Regel · ${TEACHER_DNA_METADATA.klasse}`}
        </div>
        <p className="text-xs text-[#292524] dark:text-[#FFF8F0] font-medium mt-0.5 leading-relaxed">
          {TEACHER_DNA_METADATA.globalPredictorBanner}
        </p>
      </section>

      {/* 4 Calm Sub-Tabs to eliminate ~3,800px continuous vertical scroll */}
      <div
        role="tablist"
        aria-label="LEK Predictor sections"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#EAE2D8] dark:border-[#443E3A] pb-3"
      >
        {(
          [
            ['predictions', languageMode === 'de_only' ? `Vorhersagen (${predictorTopics.length})` : `Predictions (${predictorTopics.length})`],
            ['traps', languageMode === 'de_only' ? `Fallen (${trapAlerts.length})` : `Traps (${trapAlerts.length})`],
            ['weights', languageMode === 'de_only' ? 'Gewichte' : 'Weights'],
            ['drills', languageMode === 'de_only' ? `Drills (${activeCardDrills.length})` : `Drills (${activeCardDrills.length})`],
          ] as const
        ).map(([id, label]) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                selected
                  ? 'bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524]'
                  : 'border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div key={activeTab} className="space-y-6 animate-ink-reveal">
      {/* TAB 2: Traps - Ready-to-File Predictor Card + Classic Trap Alert */}
      {activeTab === 'traps' && activeCardProfile && cardHeading && (
        <section
          data-testid="ready-predictor-card"
          className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] border-l-[4px] border-l-[#B4432E] dark:border-l-[#E05252] bg-white dark:bg-[#332F2D] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-base font-bold text-[#B4432E] dark:text-[#E05252]">
                  {cardHeading}
                </h2>
                {!activeCardProfile.nameOnPaper && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835] text-[#6B655F] dark:text-[#C8BFB5]">
                    Kein Lehrername auf dem Blatt
                  </span>
                )}
              </div>
              {activeCardProfile.context && (
                <p className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5] mt-0.5">{activeCardProfile.context}</p>
              )}
            </div>

            {subProfiles.length > 1 && (
              <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835]">
                {subProfiles.map((profile) => {
                  const active = profile.id === activeCardProfile.id;
                  const shortLabel =
                    profile.nameOnPaper && profile.teacher
                      ? profile.teacher
                      : `${profile.subject} (ohne Namen)`;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => setSelectedCardId(profile.id)}
                      className={`px-2.5 py-1 rounded-[4px] text-[11px] font-medium ${
                        active
                          ? 'bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524]'
                          : 'text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-3 space-y-1">
              <div className="font-semibold text-[#B4432E] dark:text-[#E05252] text-[11px] uppercase tracking-wider">
                Falle (Was Punkte kostet)
              </div>
              <p className="text-[#292524] dark:text-[#FFF8F0] leading-relaxed">
                {activeCardTraps.slice(0, 3).join(' · ')}
              </p>
            </div>

            <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-3 space-y-1">
              <div className="font-semibold text-[#292524] dark:text-[#FFF8F0] text-[11px] uppercase tracking-wider">
                Letzter Pflichtteil
              </div>
              <p className="text-[#292524] dark:text-[#FFF8F0] leading-relaxed">
                {activeCardProfile.lastMandatoryPart}
              </p>
            </div>

            <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-3 space-y-1">
              <div className="font-semibold text-[#6B655F] dark:text-[#C8BFB5] text-[11px] uppercase tracking-wider">
                Halber Punkt & Korrekturstil
              </div>
              <p className="text-[#6B655F] dark:text-[#C8BFB5] leading-relaxed">
                {activeCardProfile.halfPointHabit}
              </p>
            </div>

            <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-3 space-y-1">
              <div className="font-semibold text-[#6B655F] dark:text-[#C8BFB5] text-[11px] uppercase tracking-wider">
                Notenspiegel & Gesehene Noten
              </div>
              <p className="text-[#292524] dark:text-[#FFF8F0] leading-relaxed">{activeCardProfile.curve}</p>
            </div>
          </div>

          <div className="rounded border border-[#3A5F4C]/30 dark:border-[#86C79C]/35 bg-[#FDFCF9] dark:bg-[#3D3835] px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-[#3A5F4C] dark:text-[#86C79C]">Gratis-Punkte sichern: </span>
            <span className="text-[#292524] dark:text-[#FFF8F0]">
              {activeCardFreePoints.join(' · ')}
            </span>
          </div>
        </section>
      )}

      {/* TAB 1: Clean Plain-English Probability Bars (leads view) */}
      {activeTab === 'predictions' && (
        <section className="lh-card space-y-3.5" aria-label="Topic likelihood probability bars">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-[18px] m-0" style={{ color: 'var(--ink)' }}>
                What Will Likely Be Tested ({subject.name})
              </h2>
              <p className="text-[12.5px] m-0 mt-0.5" style={{ color: 'var(--muted)' }}>
                Simple likelihood bars based on your worksheets, Teacher DNA habits, and textbook order.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPipelineDetails((v) => !v)}
              className="lh-btn sm"
            >
              {showPipelineDetails ? 'Hide Forecast Pipeline' : 'Show Technical Pipeline'}
            </button>
          </div>

          <div className="flex flex-col gap-3.5">
            {predictorTopics.map((topic) => {
              const basePct = topic.tier === 'high' ? 80 : topic.tier === 'medium' ? 56 : 36;
              const pct = Math.min(
                96,
                basePct + (topic.teacherDnaMatch ? 6 : 0) + Math.min(10, topic.homeworkStruggles * 4 + topic.sourceHits)
              );
              const badgeLabel =
                topic.tier === 'high'
                  ? `Very Likely · ${pct}%`
                  : topic.tier === 'medium'
                  ? `Likely · ${pct}%`
                  : `Possible · ${pct}%`;
              const badgeCls = topic.tier === 'high' ? 'red' : topic.tier === 'medium' ? 'sage' : 'slate';
              const barCls = topic.tier === 'high' ? 'red' : topic.tier === 'medium' ? 'sage' : '';
              return (
                <div key={`bar-${topic.id}`}>
                  <div className="flex justify-between items-center gap-2 flex-wrap">
                    <strong className="text-[13.5px]" style={{ color: 'var(--ink)' }}>
                      {languageMode === 'de_only' ? topic.titleDe : topic.titleEn}
                    </strong>
                    <span className={`lh-badge ${badgeCls}`}>{badgeLabel}</span>
                  </div>
                  <div className="bar-track">
                    <div className={`bar-fill ${barCls}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 1: Optional Technical 3-Layer Weighted Forecast Pipeline + F09 Coherence Gate */}
      {activeTab === 'predictions' && showPipelineDetails && (
      <section className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655F] dark:text-[#C8BFB5] mb-3">
          3-Layer Weighted Forecast Pipeline
        </div>
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
          <div className="md:col-span-4 space-y-2">
            <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] px-3 py-2 text-xs">
              <div className="font-semibold text-[#292524] dark:text-[#FFF8F0]">1. Uploaded Sources</div>
              <div className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5]">
                {sources.length} worksheets, board scans & voice hints
              </div>
            </div>
            <div className="rounded border border-[#B4432E]/40 dark:border-[#E05252]/40 bg-[#FDFCF9] dark:bg-[#3D3835] px-3 py-2 text-xs">
              <div className="font-semibold text-[#B4432E] dark:text-[#E05252]">
                2. Teacher DNA Profile (Overrides Layer 1)
              </div>
              <div className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5]">
                {subject.teacherDna.nameOnPaper === false
                  ? `${subject.germanName} (ohne Namen)`
                  : subject.teacherDna.teacherName}{' '}
                · real returned-paper weights
              </div>
            </div>
            <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] px-3 py-2 text-xs">
              <div className="font-semibold text-[#292524] dark:text-[#FFF8F0]">3. Rahmenlehrplan Gymnasium</div>
              <div className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5]">
                {curriculumTopics.length} grade-level core exam patterns
              </div>
            </div>
          </div>

          <div className="md:col-span-1 flex justify-center text-[#6B655F] dark:text-[#C8BFB5]">
            <ArrowRight className="w-4 h-4 rotate-90 md:rotate-0" />
          </div>

          <div className="md:col-span-3 rounded-md bg-[#292524] dark:bg-[#3D3835] dark:border dark:border-[#443E3A] text-white dark:text-[#FFF8F0] p-4 text-center space-y-1">
            <Layers className="w-4 h-4 mx-auto opacity-80" />
            <div className="text-xs font-semibold">Weighted LEK Forecaster</div>
            <div className="text-[11px] text-[#EAE2D8]/80 dark:text-[#C8BFB5]">
              Auto-bumps 2× struggled homework topics · no fake %
            </div>
          </div>

          <div className="md:col-span-1 flex justify-center text-[#6B655F] dark:text-[#C8BFB5]">
            <ArrowRight className="w-4 h-4 rotate-90 md:rotate-0" />
          </div>

          <div className="md:col-span-2 space-y-1.5 text-xs">
            <div className="rounded border border-[#B4432E]/40 dark:border-[#E05252]/40 bg-[#FDFCF9] dark:bg-[#3D3835] px-2.5 py-1.5 font-semibold text-[#B4432E] dark:text-[#E05252]">
              High ({predictorTopics.filter((t) => t.tier === 'high').length})
            </div>
            <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] px-2.5 py-1.5 font-medium text-[#292524] dark:text-[#FFF8F0]">
              Medium ({predictorTopics.filter((t) => t.tier === 'medium').length})
            </div>
            <div className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] px-2.5 py-1.5 text-[#6B655F] dark:text-[#C8BFB5]">
              Wildcard ({predictorTopics.filter((t) => t.tier === 'wildcard').length})
            </div>
          </div>
        </div>

        {/* F09 Coherence Gate Bar */}
        <div className="pt-3 mt-4 border-t border-[#EAE2D8] dark:border-[#443E3A] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#3A5F4C] dark:text-[#86C79C] shrink-0" />
              <span className="font-semibold text-[#3A5F4C] dark:text-[#86C79C]">
                Coherence Gate: {coherence.passedCount}/{coherence.totalCount} tasks verified
              </span>
              <span className="text-[#6B655F] dark:text-[#C8BFB5]">
                (prerequisite → rule → application · fresh variation, zero verbatim copy-paste)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowCoherenceDetails((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
            >
              <span>{showCoherenceDetails ? 'Hide check' : 'Inspect gate'}</span>
              {showCoherenceDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showCoherenceDetails && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {coherence.checks.map((item) => (
                <div
                  key={item.aufgabeId}
                  className="rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] px-3 py-2 text-[11px] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#292524] dark:text-[#FFF8F0]">
                      Aufgabe {item.aufgabeId}
                    </span>
                    <span
                      className={`font-mono font-semibold ${
                        item.passed
                          ? 'text-[#3A5F4C] dark:text-[#86C79C]'
                          : 'text-[#8B6D38] dark:text-[#E2B866]'
                      }`}
                    >
                      {item.passed ? '✓ Passed' : 'Needs variation'}
                    </span>
                  </div>
                  <div className="text-[#6B655F] dark:text-[#C8BFB5]">
                    {item.prerequisite} → {item.rule} → {item.application}
                  </div>
                  <div className="text-[10px] text-[#6B655F] dark:text-[#C8BFB5]">
                    {item.isFreshVariation ? 'Fresh variation verified' : item.warning}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      )}

      {/* TAB 1: Topic Likelihood Board (High / Medium / Wildcard) + Homework-to-Predictor Link */}
      {activeTab === 'predictions' && (
      <div className="space-y-4">
        {tiers.map((tier) => {
          const items = predictorTopics.filter((t) => t.tier === tier.key);
          return (
            <section
              key={tier.key}
              className={`rounded-lg border ${tier.borderClass} bg-white dark:bg-[#332F2D] p-5 space-y-3`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className={`text-xs font-bold uppercase tracking-wider ${tier.labelColor}`}>
                  {tier.title} ({items.length})
                </h2>
                <span className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">{tier.subtitle}</span>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">
                  Thin notebook - add another worksheet or review Source Gaps to populate this tier.
                </p>
              ) : (
                <div className="divide-y divide-[#EAE2D8] dark:divide-[#443E3A]">
                  {items.map((topic) => (
                    <div
                      key={topic.id}
                      className="py-3 first:pt-1 last:pb-0 flex flex-wrap items-start justify-between gap-3"
                    >
                      <div className="space-y-1 max-w-2xl">
                        <div className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
                          {languageMode === 'de_only' ? topic.titleDe : topic.titleEn}
                        </div>
                        <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">
                          <strong className="text-[#292524] dark:text-[#FFF8F0]">Why: </strong>
                          {languageMode === 'de_only' ? topic.whyDe : topic.whyEn}
                        </p>
                        <div className="text-[11px] text-[#6B655F] dark:text-[#C8BFB5] flex flex-wrap items-center gap-2 font-mono">
                          <span>Sources: {topic.sourceHits}</span>
                          <span>·</span>
                          <span>Homework struggles: {topic.homeworkStruggles}×</span>
                          {topic.teacherDnaMatch && (
                            <>
                              <span>·</span>
                              <span className="text-[#292524] dark:text-[#FFF8F0]">Teacher DNA match</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onBumpHomeworkStruggle(topic.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835] text-xs font-medium text-[#292524] dark:text-[#FFF8F0] hover:border-[#B4432E] dark:hover:border-[#E05252] hover:text-[#B4432E] dark:hover:text-[#E05252]"
                        >
                          <Flag className="w-3 h-3" />
                          <span>Log HW Struggle</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
      )}

      {/* TAB 2: Classic Trap Alert (3-4 Sneaky Question Twists) */}
      {activeTab === 'traps' && (
      <section className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#B4432E] dark:text-[#E05252]" />
          <h2 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
            Classic Trap Alert ({trapAlerts.length} Teacher Twists)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {trapAlerts.map((trap) => (
            <div
              key={trap.id}
              className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 space-y-1.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-bold text-[#292524] dark:text-[#FFF8F0]">
                  {languageMode === 'de_only' ? trap.titleDe : trap.titleEn}
                </h3>
                <span className="font-mono text-[10px] text-[#6B655F] dark:text-[#C8BFB5] shrink-0">
                  [{trap.sourceCitation}]
                </span>
              </div>
              <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">
                {languageMode === 'de_only' ? trap.twistDe : trap.twistEn}
              </p>
              <p className="text-xs text-[#3A5F4C] dark:text-[#86C79C] font-medium pt-1">
                Counter-move: {languageMode === 'de_only' ? trap.counterMoveDe : trap.counterMoveEn}
              </p>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* TAB 4: Error-Based Practice Drills from Real Returned Papers */}
      {activeTab === 'drills' && (
        activeCardProfile && activeCardDrills.length > 0 ? (
        <section className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0] flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-[#3A5F4C] dark:text-[#86C79C]" />
                <span>
                  Aufgaben aus deinen echten Fehlern ({activeCardDrills.length} Drills)
                </span>
              </h2>
              <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5] mt-0.5">
                Gleiche Falle, neue Zahlen oder neuer Fall - hake ab, was du sauber durchgerechnet hast.
              </p>
            </div>
            <span className="font-mono text-xs text-[#6B655F] dark:text-[#C8BFB5]">
              {
                activeCardDrills.filter((_, i) =>
                  completedDrills.has(`${activeCardProfile.id}-${i}`)
                ).length
              }{' '}
              / {activeCardDrills.length} erledigt
            </span>
          </div>

          <div className="space-y-2">
            {activeCardDrills.map((drill, idx) => {
              const key = `${activeCardProfile.id}-${idx}`;
              const done = completedDrills.has(key);
              return (
                <label
                  key={key}
                  className={`flex items-start gap-2.5 rounded border px-3.5 py-2.5 text-xs cursor-pointer transition-colors ${
                    done
                      ? 'border-[#3A5F4C]/40 dark:border-[#86C79C]/40 bg-[#FDFCF9] dark:bg-[#3D3835] text-[#6B655F] dark:text-[#C8BFB5] line-through'
                      : 'border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] text-[#292524] dark:text-[#FFF8F0] hover:bg-[#FDFCF9] dark:hover:bg-[#3D3835]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleDrill(key)}
                    className="mt-0.5 accent-[#3A5F4C] dark:accent-[#86C79C]"
                  />
                  <span>{drill}</span>
                </label>
              );
            })}
          </div>
        </section>
        ) : (
          <section className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5 text-xs text-[#6B655F] dark:text-[#C8BFB5]">
            Thin notebook - upload a returned test or complete a Probe-LEK to unlock error-based drills for {subject.name}.
          </section>
        )
      )}

      {/* TAB 3: Cross-Subject Weighting Table */}
      {activeTab === 'weights' && (
      <section className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0] flex items-center gap-1.5">
          <Scale className="w-4 h-4 text-[#6B655F] dark:text-[#C8BFB5]" />
          <span>Fachübergreifende Predictor-Gewichte (Schicht 2 aus zurückgegebenen Blättern)</span>
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#EAE2D8] dark:border-[#443E3A] text-[#6B655F] dark:text-[#C8BFB5]">
                <th className="py-2 pr-4 font-semibold">Signal auf künftigen Blättern</th>
                <th className="py-2 pr-4 font-semibold">Gewicht</th>
                <th className="py-2 font-semibold">Warum, aus den echten Korrekturen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE2D8]/60 dark:divide-[#443E3A]/60">
              {crossSubjectWeights.map((row) => (
                <tr key={row.signal}>
                  <td className="py-2 pr-4 font-medium text-[#292524] dark:text-[#FFF8F0]">{row.signal}</td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        row.weight === 'sehr hoch'
                          ? 'text-[#B4432E] dark:text-[#E05252]'
                          : row.weight === 'Gewicht 0'
                          ? 'text-[#6B655F] dark:text-[#C8BFB5]'
                          : 'text-[#292524] dark:text-[#FFF8F0]'
                      }`}
                    >
                      {row.weight}
                    </span>
                  </td>
                  <td className="py-2 text-[#6B655F] dark:text-[#C8BFB5]">{row.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      )}

      {/* TAB 1: Post-Test Feedback Loop */}
      {activeTab === 'predictions' && (
      <section className="rounded-lg border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#6B655F] dark:text-[#C8BFB5]" />
              <span>Post-Test Feedback Loop</span>
            </h2>
            <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5] mt-0.5">
              Nach der nächsten echten LEK nur vier Dinge zurückmelden: Operator, 0/0,5-Zeile, gedruckter Spiegel, und ob ein letzter Pflichtteil die Note bewegt hat.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveFeedback}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524] text-xs font-semibold hover:opacity-90"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{feedbackSaved ? 'Forecast Weights Updated' : 'Update Forecast Weights'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {predictorTopics.map((topic) => {
            const checked = feedbackIds.has(topic.id);
            return (
              <label
                key={topic.id}
                className={`flex items-center gap-2.5 p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                  checked
                    ? 'border-[#292524] dark:border-[#FFF8F0] bg-[#FDFCF9] dark:bg-[#3D3835] font-medium text-[#292524] dark:text-[#FFF8F0]'
                    : 'border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] text-[#6B655F] dark:text-[#C8BFB5]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleAppeared(topic.id)}
                  className="accent-[#292524] dark:accent-[#FFF8F0]"
                />
                <span>{languageMode === 'de_only' ? topic.titleDe : topic.titleEn}</span>
              </label>
            );
          })}
        </div>
      </section>
      )}
      </div>
    </div>
  );
};
