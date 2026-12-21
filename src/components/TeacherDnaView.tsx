import React, { useState } from 'react';
import {
  Upload,
  Check,
  AlertTriangle,
  Calculator,
  Scale,
  ShieldAlert,
  FileText,
  FileJson,
  BookOpen,
  Ban,
} from 'lucide-react';
import type {
  LanguageMode,
  RealTeacherCardProfile,
  ReturnedTestAuditItem,
  SubjectHub,
  TeacherDnaProfile,
} from '../types/study';
import { TEACHER_DNA_METADATA } from '../data/teacherDnaProfiles';
import { getSubjectSchema } from '../data/subjectSchemas';
import { useLocalProfile } from '../hooks/useLocalProfile';
import { safeArray } from '../lib/safeArray';
import {
  auditReturnedTest,
  calculateExamSummary,
  deduplicateFavoredOperators,
  formatGermanNumber,
  getGradeCurveThresholds,
  parseTeacherDnaJson,
} from '../utils/gradingEngine';
import { analyzeTeacherDnaPaper } from '../services/geminiService';

interface TeacherDnaViewProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  onUpdateTeacherDna: (dna: TeacherDnaProfile) => void;
  onToggleGradingMode: (mode: 'my_teacher' | 'standard') => void;
  onUpdateReturnedAudit: (audit: SubjectHub['returnedTestAudit']) => void;
  onImportTeacherDnaProfiles?: (profiles: RealTeacherCardProfile[]) => void;
}

const KORREKTUR_MATRIX = [
  {
    mark: '✓',
    where: 'Fast jede Seite',
    meaning: 'Correct / Partial Step',
    behavior: 'Awards full or 0,5 P. step credit per line/cell. Next line is a fresh judgment.',
  },
  {
    mark: '0,5',
    where: 'Biologie, WAT, PB, Mathe, Physik',
    meaning: 'Half-Point Normal Case',
    behavior: 'Core idea is present, but a rubric condition (unit, precision, or comparison sample) is missing.',
  },
  {
    mark: 'f',
    where: 'WAT, Physik, Mathe',
    meaning: 'Fehler (Factual Error)',
    behavior: 'Marks a factually wrong claim or rounding slip; calculation above it can still keep its ✓.',
  },
  {
    mark: 'F',
    where: 'Physik, Mathe, WAT',
    meaning: 'Folgefehler',
    behavior: 'Follow-through credit when an incorrect result from step a) is applied cleanly in step b).',
  },
  {
    mark: 'Einheit!',
    where: 'Physik, Mathe, WAT',
    meaning: 'Missing Unit',
    behavior: 'Flags omitted units (N, cm, m/s, Euro, DKR); logged separately in Silly-Mistake Guard.',
  },
  {
    mark: 'AS!',
    where: 'Physik, Mathe, WAT',
    meaning: 'Missing Antwortsatz',
    behavior: 'Flags omitted concluding sentence (or missing "weil" / Resultierende sentence); toggleable in Simulator.',
  },
  {
    mark: 'R / G / A',
    where: 'Deutsch, Englisch, WAT, PB',
    meaning: 'Rechtschreibung / Grammatik / Ausdruck',
    behavior: 'Marked inline on the exact word. Graded in a separate language bucket (Zwei Kassen), never hidden in content.',
  },
  {
    mark: 'welche?',
    where: 'Biologie (Nährstoffe)',
    meaning: 'Imprecise Everyday Word',
    behavior: 'Marks a soft everyday phrasing ("etwas", "irgendwie"); exact class Fachbegriff is required.',
  },
  {
    mark: 'Rechenweg?',
    where: 'Mathematik & Physik',
    meaning: 'Result Without Work',
    behavior: 'Graph read-off or numeric answer without written steps loses its step point.',
  },
  {
    mark: 'Trennung 0',
    where: 'Biologie (Protokolle)',
    meaning: 'Observation & Explanation Mixed',
    behavior: 'Mixing Deutung into Beobachtung scores 0 (not 0,5), just like unlabeled sketches (Skizze 0).',
  },
];

export const TeacherDnaView: React.FC<TeacherDnaViewProps> = ({
  subject,
  languageMode,
  onUpdateTeacherDna,
  onToggleGradingMode,
  onUpdateReturnedAudit,
  onImportTeacherDnaProfiles,
}) => {
  const dna = subject.teacherDna;
  const audit = subject.returnedTestAudit;
  const { teacherDnaHeaderLabel } = useLocalProfile();
  const schema = getSubjectSchema(subject.id);
  const [uploadConfirm, setUploadConfirm] = useState<string | null>(null);
  const [analyzingPaper, setAnalyzingPaper] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  const isBio = schema.category === 'science_lab';
  const isLanguage = schema.category === 'language';
  const isHumanities = schema.category === 'humanities' || isLanguage;

  // Deduplicate Favored Exam Operators (Bug #2: never show "Erkläre" twice)
  const uniqueOperators = deduplicateFavoredOperators(safeArray(dna.favoredOperators));

  const auditItems = safeArray(audit?.items);
  const auditResult = auditReturnedTest(auditItems, audit?.teacherWrittenTotal ?? 0);
  const examSummary = calculateExamSummary(subject.activeExam);

  const subProfiles = safeArray(dna.subProfiles);
  const activeSubProfile =
    subProfiles.find((p) => p.id === dna.activeSubProfileId) ?? subProfiles[0] ?? null;

  const displayAttributionTitle =
    dna.nameOnPaper === false
      ? `${subject.germanName} (kein Lehrername auf dem Blatt)`
      : dna.teacherName;

  // Subject-aware labels (Bug #1 & BUG-004)
  const operatorsHeading = isBio
    ? 'Favored Exam Operators (Nenne, Beschreibe, Erkläre, Vergleiche)'
    : isLanguage
    ? 'Favored Language & Reading Tasks (Explain, Compare, Justify, Mediate)'
    : isHumanities
    ? 'Favored Exam Operators (Benenne, Analysiere, Erkläre, Beurteile)'
    : 'Favored Exam Operators (Begründe! vs. Berechne!)';

  const partialCreditLabel = isBio
    ? '0,5 P. partial credit for clean Fachbegriffe & structure → function steps'
    : isHumanities
    ? '0,5 P. partial credit for clear structure & text evidence'
    : '0,5 P. partial credit for clean Rechenweg / steps';

  const penaltyRows: readonly [keyof TeacherDnaProfile['penalties'], string][] = isBio
    ? [
        ['missingUnit', 'Missing Fachbegriff / Einheit'],
        ['missingAntwortsatz', 'Beobachtung vs. Deutung / Satz'],
        ['unlabeledSketch', 'Unlabeled Diagram (Bleistift/Lineal)'],
        ['vagueWording', 'Vague Everyday Word (welche?)'],
      ]
    : isHumanities
    ? [
        ['missingUnit', 'Missing Source / Text Citation'],
        ['missingAntwortsatz', 'Missing Concluding Claim / Required Part'],
        ['unlabeledSketch', 'Missing Operator Structure Step'],
        ['vagueWording', 'Language / Wording (R/G/A, ~)'],
      ]
    : [
        ['missingUnit', 'Missing Unit (Einheit!)'],
        ['missingAntwortsatz', 'Missing Antwortsatz (AS!)'],
        ['unlabeledSketch', 'Unlabeled Sketch / Maßstab'],
        ['vagueWording', 'Vague Wording (~ / welche?)'],
      ];

  const sillyFreePointsCaption = isBio
    ? 'Fachbegriffe, diagram labels, wording'
    : isHumanities
    ? 'Citations, R/G/A, wording'
    : 'Units, AS!, wording';

  const conceptGapsCaption = isBio
    ? 'Biological concept / mechanism'
    : isHumanities
    ? 'Argument / analysis depth'
    : 'Formula / logic';

  const handleSwitchSubProfile = (profile: RealTeacherCardProfile) => {
    const strictName =
      profile.nameOnPaper && profile.teacher ? profile.teacher : profile.subject;
    onUpdateTeacherDna({
      ...dna,
      activeSubProfileId: profile.id,
      teacherName: strictName,
      nameOnPaper: profile.nameOnPaper,
      gradesSeen: profile.gradesSeen,
      halfPointHabitText: profile.halfPointHabit,
      printedCurveNote: profile.curve,
      marginCodesSeen: profile.marginCodes,
      freePointsChecklist: profile.freePoints,
      recurringPatterns: profile.traps.slice(0, 5),
      favoredOperators: deduplicateFavoredOperators(dna.favoredOperators),
    });
  };

  const handleImportDnaJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseTeacherDnaJson(String(reader.result ?? ''));
      if (!parsed || parsed.profiles.length === 0) {
        setUploadConfirm('Could not parse Teacher-DNA JSON (expected schema lernheft-teacher-dna-v1).');
        window.setTimeout(() => setUploadConfirm(null), 5000);
        return;
      }

      if (onImportTeacherDnaProfiles) {
        onImportTeacherDnaProfiles(parsed.profiles);
      } else {
        const match = parsed.profiles.find(
          (p) => p.subject.toLowerCase() === subject.germanName.toLowerCase()
        );
        if (match) {
          handleSwitchSubProfile(match);
        }
      }

      setUploadConfirm(
        `Imported ${parsed.profiles.length} verified Teacher-DNA profile(s) from ${file.name} (strict attribution enforced).`
      );
      window.setTimeout(() => setUploadConfirm(null), 5500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePastTestUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzingPaper(true);
    try {
      const dataUrl = await new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(file);
      });

      const res = await analyzeTeacherDnaPaper({
        subject,
        fileName: file.name,
        imageBase64: dataUrl,
        mimeType: file.type || 'image/jpeg',
      });

      const clampedStrictness = Math.min(
        98,
        Math.max(
          80,
          Math.round((res.data.autoReadCurveStrictness || dna.autoReadCurveStrictness) * 2) / 2
        )
      );
      const label = `${file.name} (${new Date().toLocaleDateString('de-DE')})`;
      onUpdateTeacherDna({
        ...dna,
        pastPapersUploaded: [label, ...dna.pastPapersUploaded],
        typicalPointWeights: res.data.typicalPointWeights || dna.typicalPointWeights,
        rechenwegHalfPoint: res.data.rechenwegHalfPoint,
        folgefehlerFriendly: res.data.folgefehlerFriendly,
        autoReadCurveStrictness: clampedStrictness,
        autoReadTable: getGradeCurveThresholds(clampedStrictness),
        favoredOperators: deduplicateFavoredOperators(dna.favoredOperators),
        penalties: {
          ...dna.penalties,
          missingUnit: res.data.missingUnit,
          missingAntwortsatz: res.data.missingAntwortsatz,
          unlabeledSketch: res.data.unlabeledSketch,
          vagueWording: res.data.vagueWording,
        },
        recurringPatterns:
          res.data.recurringPatterns?.length > 0 ? res.data.recurringPatterns : dna.recurringPatterns,
      });

      setUploadConfirm(
        res.engine === 'gemini'
          ? `Gemini extracted Teacher DNA from ${file.name}: updated penalties, patterns & Note 1–6 curve (${formatGermanNumber(clampedStrictness)}% = 1).`
          : res.notice || `Linked ${file.name} to Teacher DNA profile.`
      );
      window.setTimeout(() => setUploadConfirm(null), 5500);
    } finally {
      setAnalyzingPaper(false);
    }
  };

  const handleCurveChange = (strictness: number) => {
    onUpdateTeacherDna({
      ...dna,
      autoReadCurveStrictness: strictness,
      autoReadTable: getGradeCurveThresholds(strictness),
    });
  };

  const handlePenaltyChange = (
    key: keyof TeacherDnaProfile['penalties'],
    value: number
  ) => {
    onUpdateTeacherDna({
      ...dna,
      penalties: {
        ...dna.penalties,
        [key]: value,
      },
    });
  };

  const updateAuditItem = (idx: number, patch: Partial<ReturnedTestAuditItem>) => {
    const nextItems = auditItems.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onUpdateReturnedAudit({ ...audit, items: nextItems });
  };

  const doNotWeightList = safeArray(dna.doNotWeight ?? [...TEACHER_DNA_METADATA.doNotWeight]);

  return (
    <div data-testid="teacher-dna" className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-page-enter">
      {/* Header & Grading Mode Toggle */}
      <header className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E6E3DC] dark:border-[#33302A]">
        <div>
          <h1 className="text-xl font-bold text-[#1C1B19] dark:text-[#F0EDE6] tracking-tight">
            {languageMode === 'de_only'
              ? `Lehrer-DNA & Echte Korrekturgewohnheiten · ${subject.germanName}`
              : `Grade Like My Teacher & Teacher DNA · ${subject.name}`}
          </h1>
          <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-1">
            {teacherDnaHeaderLabel}
            {' · '}
            <span className="font-medium text-[#1C1B19] dark:text-[#F0EDE6]">{displayAttributionTitle}</span>
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B]">
          <button
            type="button"
            onClick={() => onToggleGradingMode('my_teacher')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[4px] ${
              subject.activeExam.gradingMode === 'my_teacher'
                ? 'bg-[#C62828] dark:bg-[#E05252] text-white'
                : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
            }`}
          >
            My Teacher
          </button>
          <button
            type="button"
            onClick={() => onToggleGradingMode('standard')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[4px] ${
              subject.activeExam.gradingMode === 'standard'
                ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
            }`}
          >
            Standard Gymnasium
          </button>
        </div>
      </header>

      {/* Plain-English Teacher DNA Summary Cards */}
      <section aria-label="Plain-English Teacher DNA profiles">
        <p className="sub-lead" style={{ marginBottom: '12px' }}>
          Plain-English summary of how each subject teacher usually builds tests — raw JSON stays tucked away unless you open it.
        </p>
        <div className="g3">
          <div className="lh-card" style={{ borderTop: '3px solid var(--sage)' }}>
            <strong className="font-serif text-[18px] block" style={{ color: 'var(--ink)' }}>Biology</strong>
            <div className="my-1.5"><span className="lh-badge sage">Definitions + Diagrams</span></div>
            <p className="text-[13.5px] m-0" style={{ color: 'var(--muted)' }}>
              Awards full credit for labeled sketches, exact Fachbegriffe, and separating observation from explanation.
            </p>
          </div>
          <div className="lh-card" style={{ borderTop: '3px solid var(--slate)' }}>
            <strong className="font-serif text-[18px] block" style={{ color: 'var(--ink)' }}>Physics</strong>
            <div className="my-1.5"><span className="lh-badge slate">Units + Folgefehler</span></div>
            <p className="text-[13.5px] m-0" style={{ color: 'var(--muted)' }}>
              Checks units (N, cm, m/s) on every answer. Gives partial credit if your method is valid after an earlier slip.
            </p>
          </div>
          <div className="lh-card" style={{ borderTop: '3px solid var(--amber)' }}>
            <strong className="font-serif text-[18px] block" style={{ color: 'var(--ink)' }}>German</strong>
            <div className="my-1.5"><span className="lh-badge amber">Structure + Spelling</span></div>
            <p className="text-[13.5px] m-0" style={{ color: 'var(--muted)' }}>
              Grades clear thesis statements, paragraphs, and clean grammar citations from the text.
            </p>
          </div>
        </div>
      </section>

      {/* Provenance & Returned-Paper Boundary Bar (Zero PII) */}
      <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              {teacherDnaHeaderLabel}
            </span>
            <span className="text-[#57534C] dark:text-[#A39E93]">· {TEACHER_DNA_METADATA.builtFrom}</span>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[#57534C] dark:text-[#A39E93]">
              Returned papers only
            </span>
          </div>
          <p className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
            Teacher DNA comes from returned papers only — never from AI-added fill-ins.
            {dna.nameOnPaper === false
              ? ` This returned sheet has no instructor name, so only the subject (${subject.germanName}) is recorded.`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={TEACHER_DNA_METADATA.pdfAssetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#C62828] dark:text-[#E05252]" />
            <span>Korrektur-Heft (PDF)</span>
          </a>
          <button
            type="button"
            onClick={() => setShowRawJson((v) => !v)}
            className="lh-btn sm"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>{showRawJson ? 'Hide Advanced JSON' : 'Advanced JSON View'}</span>
          </button>
        </div>
      </section>

      {showRawJson && (
        <div className="lh-card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="font-serif text-[15px]" style={{ color: 'var(--ink)' }}>
              Advanced Teacher-DNA JSON Tools
            </strong>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={TEACHER_DNA_METADATA.jsonAssetUrl}
                download="Lehrer-DNA_LEK-Predictor.json"
                className="lh-btn sm"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>Download DNA JSON</span>
              </a>
              <label className="lh-btn sm cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Import Teacher-DNA JSON</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportDnaJson}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <pre
            className="m-0 rounded-[8px] border p-3 font-mono text-[11.5px] overflow-x-auto"
            style={{
              background: 'var(--paper-subtle)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            {JSON.stringify(
              {
                subject: subject.id,
                mode: subject.activeExam.gradingMode,
                rechenwegHalfPoint: dna.rechenwegHalfPoint,
                folgefehlerFriendly: dna.folgefehlerFriendly,
                curveStrictness: dna.autoReadCurveStrictness,
                penalties: dna.penalties,
              },
              null,
              2
            )}
          </pre>
        </div>
      )}

      {/* Dual Sub-Profile Switcher */}
      {subProfiles.length > 1 && (
        <section
          aria-label="Paper profile switcher"
          className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="text-xs text-[#57534C] dark:text-[#A39E93]">
            <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Zwei getrennte Korrekturprofile in {subject.germanName}:</span>{' '}
            Blätter ohne Lehrerunterschrift bleiben strikt getrennt.
          </div>
          <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420]">
            {subProfiles.map((profile) => {
              const active = activeSubProfile?.id === profile.id;
              const label =
                profile.nameOnPaper && profile.teacher
                  ? `${profile.teacher} — ${profile.subject}`
                  : `${profile.subject} · ${profile.context?.split('(')[0].trim() || 'ohne Namen'} [kein Name]`;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleSwitchSubProfile(profile)}
                  className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                      : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Row 1: Teacher DNA Profile + Penalty Calibration + Auto-Read Grade Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Profile & Calibration (7 cols) */}
        <section className="lg:col-span-7 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                Teacher DNA Profile · {displayAttributionTitle}
              </h2>
              <div className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                {dna.pastPapersUploaded.length} zurückgegebene Arbeit(en) · {dna.typicalPointWeights}
              </div>
            </div>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{analyzingPaper ? 'Analyzing Paper…' : 'Upload Past Graded Test'}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                disabled={analyzingPaper}
                onChange={handlePastTestUpload}
                className="hidden"
              />
            </label>
          </div>

          {uploadConfirm && (
            <div className="rounded border border-[#3A5F4C]/40 dark:border-[#86C79C]/40 bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 text-xs text-[#3A5F4C] dark:text-[#86C79C] flex items-center gap-2 animate-ink-reveal">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{uploadConfirm}</span>
            </div>
          )}

          {/* Observed Returned Grades & Half-Point Habit */}
          {(dna.gradesSeen?.length || dna.halfPointHabitText) && (
            <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3.5 space-y-2.5 text-xs">
              {dna.gradesSeen && dna.gradesSeen.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
                    Was auf den zurückgegebenen Blättern steht
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {dna.gradesSeen.map((g) => (
                      <span
                        key={g}
                        className="font-mono text-[11px] px-2 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[#1C1B19] dark:text-[#F0EDE6]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {dna.halfPointHabitText && (
                <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A]">
                  <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">Halber-Punkt-Gewohnheit: </span>
                  <span className="text-[#57534C] dark:text-[#A39E93]">{dna.halfPointHabitText}</span>
                </div>
              )}

              {dna.marginCodesSeen && dna.marginCodesSeen.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#57534C] dark:text-[#A39E93] mr-1">
                    Echte Randzeichen:
                  </span>
                  {dna.marginCodesSeen.map((code) => (
                    <span
                      key={code}
                      className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded border border-[#C62828]/35 dark:border-[#E05252]/40 bg-white dark:bg-[#1F1E1B] text-[#C62828] dark:text-[#E05252]"
                    >
                      {code}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Operator Weightings (Deduplicated) */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
              {operatorsHeading}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {uniqueOperators.map((op) => (
                <div
                  key={op.operator}
                  className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-mono font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">{op.operator}</span>
                  <span
                    className={`text-[11px] font-medium capitalize ${
                      op.weight === 'high'
                        ? 'text-[#C62828] dark:text-[#E05252]'
                        : op.weight === 'medium'
                        ? 'text-[#1C1B19] dark:text-[#F0EDE6]'
                        : 'text-[#57534C] dark:text-[#A39E93]'
                    }`}
                  >
                    {op.weight}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Partial-Credit & Penalty Calibration (Subject-Category Decoupled — BUG-004) */}
          <div className="pt-3 border-t border-[#E6E3DC] dark:border-[#33302A] space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
              {schema.hasNumericGrade
                ? 'Partial-Credit & Penalty Habits'
                : 'Qualitative Language & Content Criteria'}
            </div>

            {!schema.hasNumericGrade ? (
              <div className="space-y-3">
                <div
                  data-testid="qualitative-dna-notice"
                  className="rounded border border-[#4D6660]/40 bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2.5 text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                >
                  {schema.qualitativeNotice ||
                    'Printed worksheet has no total numerical grade — showing qualitative language & content rules.'}
                </div>
                <div data-testid="qualitative-dna-penalties" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {safeArray(schema.teacherPenalties).map((rule) => (
                    <div
                      key={rule.id}
                      className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                          {rule.label}
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[#57534C] dark:text-[#A39E93] shrink-0">
                          {rule.severityTag ?? 'Key rule'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#57534C] dark:text-[#A39E93] leading-relaxed">
                        {rule.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-4 text-xs">
                  {schema.supportsRechenweg && (
                    <label className="inline-flex items-center gap-2 text-[#1C1B19] dark:text-[#F0EDE6] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dna.rechenwegHalfPoint}
                        onChange={(e) =>
                          onUpdateTeacherDna({ ...dna, rechenwegHalfPoint: e.target.checked })
                        }
                        className="accent-[#1C1B19] dark:accent-[#F0EDE6]"
                      />
                      <span>{partialCreditLabel}</span>
                    </label>
                  )}

                  {schema.supportsRechenweg && (
                    <label className="inline-flex items-center gap-2 text-[#1C1B19] dark:text-[#F0EDE6] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dna.folgefehlerFriendly}
                        onChange={(e) =>
                          onUpdateTeacherDna({ ...dna, folgefehlerFriendly: e.target.checked })
                        }
                        className="accent-[#1C1B19] dark:accent-[#F0EDE6]"
                      />
                      <span>Folgefehler (F) follow-through credit active</span>
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {penaltyRows.map(([key, label]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded border border-[#E6E3DC] dark:border-[#33302A] px-3 py-2 bg-white dark:bg-[#262420]"
                    >
                      <span className="text-[#57534C] dark:text-[#A39E93]">{label}</span>
                      <select
                        aria-label={label}
                        value={dna.penalties[key]}
                        onChange={(e) => handlePenaltyChange(key, Number(e.target.value))}
                        className="font-mono text-xs font-semibold text-[#C62828] dark:text-[#E05252] bg-transparent dark:bg-[#1F1E1B] rounded px-1 focus:outline-none"
                      >
                        <option value={0} className="dark:bg-[#1F1E1B]">0,0 P.</option>
                        <option value={-0.5} className="dark:bg-[#1F1E1B]">−0,5 P.</option>
                        <option value={-1} className="dark:bg-[#1F1E1B]">−1,0 P.</option>
                        <option value={-1.5} className="dark:bg-[#1F1E1B]">−1,5 P.</option>
                      </select>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Learned Teacher Patterns & Free Points */}
          <div className="pt-3 border-t border-[#E6E3DC] dark:border-[#33302A] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C62828] dark:text-[#E05252]">
                Echte Fallen auf diesen Blättern
              </div>
              <ul className="space-y-1 text-xs text-[#57534C] dark:text-[#A39E93] list-disc pl-4">
                {safeArray(dna.recurringPatterns).map((pattern) => (
                  <li key={pattern}>{pattern}</li>
                ))}
              </ul>
            </div>

            {safeArray(dna.freePointsChecklist).length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#3A5F4C] dark:text-[#86C79C]">
                  Gratis-Punkte, die sicher liegen
                </div>
                <ul className="space-y-1 text-xs text-[#57534C] dark:text-[#A39E93] list-disc pl-4">
                  {safeArray(dna.freePointsChecklist).map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Auto-Read Grade Curve, Do-Not-Weight Guardrail & Silly-Mistake Guard (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" />
                <span>{schema.hasNumericGrade ? 'Gedruckter Notenspiegel' : 'Qualitative Bewertungsbasis'}</span>
              </h2>
              {schema.hasNumericGrade ? (
                <span className="font-mono text-xs font-semibold text-[#C62828] dark:text-[#E05252]">
                  {formatGermanNumber(dna.autoReadCurveStrictness)}% = 1
                </span>
              ) : (
                <span className="font-mono text-[11px] px-2 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]">
                  Keine Gesamtnote
                </span>
              )}
            </div>

            {schema.hasNumericGrade ? (
              <>
                <input
                  type="range"
                  min={80}
                  max={98}
                  step={0.5}
                  value={dna.autoReadCurveStrictness}
                  onChange={(e) => handleCurveChange(Number(e.target.value))}
                  aria-label="Teacher auto-read Note 1 percentage threshold"
                  className="w-full accent-[#1C1B19] dark:accent-[#F0EDE6]"
                />

                <div className="flex justify-between text-[10px] text-[#57534C] dark:text-[#A39E93] font-mono">
                  <span>Mild (80% = 1)</span>
                  <span>Streng (98% = 1)</span>
                </div>

                {dna.printedCurveNote && (
                  <div className="rounded border border-[#C62828]/30 dark:border-[#E05252]/35 bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 text-[11px] text-[#1C1B19] dark:text-[#F0EDE6] leading-relaxed">
                    {dna.printedCurveNote}
                  </div>
                )}

                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]">
                      <th className="py-1.5 text-left font-medium">Note</th>
                      <th className="py-1.5 text-left font-medium">Bezeichnung</th>
                      <th className="py-1.5 text-right font-medium">Min. %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E3DC]/60 dark:divide-[#33302A]/60 font-mono tabular-nums">
                    {safeArray(dna.autoReadTable).map((row) => (
                      <tr key={row.note}>
                        <td className="py-1.5 font-bold text-[#1C1B19] dark:text-[#F0EDE6]">{row.note}</td>
                        <td className="py-1.5 font-sans text-[#57534C] dark:text-[#A39E93]">{row.label}</td>
                        <td className="py-1.5 text-right text-[#1C1B19] dark:text-[#F0EDE6]">
                          ≥ {formatGermanNumber(row.minPercent)} %
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <div className="space-y-2 text-xs text-[#57534C] dark:text-[#A39E93] leading-relaxed">
                <p>
                  {schema.qualitativeNotice ||
                    'Printed worksheet has no total numerical grade — showing qualitative language & content rules.'}
                </p>
                {dna.printedCurveNote && (
                  <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 text-[11px] text-[#1C1B19] dark:text-[#F0EDE6]">
                    {dna.printedCurveNote}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Do-Not-Weight Guardrail */}
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              <Ban className="w-3.5 h-3.5 text-[#C62828] dark:text-[#E05252]" />
              <span>Gewicht 0 — Was der Predictor nicht hochrechnen darf</span>
            </div>
            <ul className="space-y-1 text-[11px] text-[#57534C] dark:text-[#A39E93] list-disc pl-4">
              {doNotWeightList.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </section>

          {/* Silly-Mistake Guard ("Free Points" Radar) */}
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              <ShieldAlert className="w-4 h-4 text-[#C62828] dark:text-[#E05252]" />
              <span>Silly-Mistake Guard (“Free Points” Radar)</span>
            </div>
            <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
              Splits true concept gaps from avoidable half-point losses in {subject.activeExam.title}:
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3">
                <div className="text-[11px] text-[#57534C] dark:text-[#A39E93]">Free Points Lost</div>
                <div className="font-mono tabular-nums text-lg font-bold text-[#C62828] dark:text-[#E05252]">
                  −{formatGermanNumber(examSummary.sillyPointsLost)} P.
                </div>
                <div className="text-[10px] text-[#57534C] dark:text-[#A39E93]">{sillyFreePointsCaption}</div>
              </div>
              <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3">
                <div className="text-[11px] text-[#57534C] dark:text-[#A39E93]">Real Concept Gaps</div>
                <div className="font-mono tabular-nums text-lg font-bold text-[#1C1B19] dark:text-[#F0EDE6]">
                  −{formatGermanNumber(examSummary.conceptPointsLost)} P.
                </div>
                <div className="text-[10px] text-[#57534C] dark:text-[#A39E93]">{conceptGapsCaption}</div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Row 2: Real German Korrekturzeichen Matrix (Observed on Returned Papers) */}
      <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" />
            <span>Zeichen, die auf den Seiten wirklich vorkommen (Korrekturzeichen Matrix)</span>
          </h2>
          <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
            Knapp am Rand — kein Aufsatz, sondern ein Code & ein Ersatz.
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]">
                <th className="py-2 pr-4 font-semibold">Mark</th>
                <th className="py-2 pr-4 font-semibold">Wo gesehen</th>
                <th className="py-2 pr-4 font-semibold">Meaning</th>
                <th className="py-2 font-semibold">Exact Grading Behavior & Margin Style</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E3DC]/60 dark:divide-[#33302A]/60">
              {KORREKTUR_MATRIX.map((row) => (
                <tr key={row.mark}>
                  <td className="py-2.5 pr-4">
                    <span className="inline-block font-mono font-bold text-[#C62828] dark:text-[#E05252] px-2 py-0.5 rounded border border-[#C62828]/40 dark:border-[#E05252]/40 bg-[#FDFCF9] dark:bg-[#262420] whitespace-nowrap">
                      {row.mark}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-[11px] text-[#57534C] dark:text-[#A39E93] whitespace-nowrap">
                    {row.where}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-[#1C1B19] dark:text-[#F0EDE6] whitespace-nowrap">
                    {row.meaning}
                  </td>
                  <td className="py-2.5 text-[#57534C] dark:text-[#A39E93]">{row.behavior}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Row 3: Real-Test Point-Check (Addition & Folgefehler Finder) */}
      <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#C62828] dark:text-[#E05252]" />
              <span>Real-Test Point-Check (Addition & Folgefehler Audit)</span>
            </h2>
            <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
              Double-check teacher point addition on a returned test ({audit.paperTitle}) and flag fair Folgefehler or missed half-points.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="teacher-written-total" className="text-[#57534C] dark:text-[#A39E93]">
              Teacher Written Total:
            </label>
            <input
              id="teacher-written-total"
              type="number"
              step={0.5}
              value={audit.teacherWrittenTotal}
              onChange={(e) =>
                onUpdateReturnedAudit({
                  ...audit,
                  teacherWrittenTotal: Number(e.target.value) || 0,
                })
              }
              className="w-20 px-2 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#262420] font-mono tabular-nums text-xs font-bold text-[#1C1B19] dark:text-[#F0EDE6]"
            />
            <span className="font-mono text-[#57534C] dark:text-[#A39E93]">/ {formatGermanNumber(auditResult.totalMax)} P.</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]">
                <th className="py-2 pr-3 font-semibold">Aufgabe</th>
                <th className="py-2 pr-3 font-semibold">Awarded / Max</th>
                <th className="py-2 pr-3 font-semibold">Folgefehler?</th>
                <th className="py-2 font-semibold">Returned Paper Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E3DC]/60 dark:divide-[#33302A]/60">
              {auditItems.map((item, idx) => (
                <tr key={item.aufgabeId}>
                  <td className="py-2 pr-3 font-mono font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    {item.aufgabeId}
                  </td>
                  <td className="py-2 pr-3 font-mono tabular-nums">
                    <input
                      type="number"
                      step={0.5}
                      min={0}
                      max={item.maxPoints}
                      aria-label={`Points awarded for Aufgabe ${item.aufgabeId}`}
                      value={item.teacherAwarded}
                      onChange={(e) =>
                        updateAuditItem(idx, { teacherAwarded: Number(e.target.value) || 0 })
                      }
                      className="w-16 px-1.5 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#262420] text-xs font-mono text-[#1C1B19] dark:text-[#F0EDE6]"
                    />{' '}
                    <span className="text-[#57534C] dark:text-[#A39E93]">/ {formatGermanNumber(item.maxPoints)} P.</span>
                  </td>
                  <td className="py-2 pr-3">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[#57534C] dark:text-[#A39E93]">
                      <input
                        type="checkbox"
                        checked={item.dependsOnPreviousWrongResult && item.methodCorrectAfterPreviousError}
                        onChange={(e) =>
                          updateAuditItem(idx, {
                            dependsOnPreviousWrongResult: e.target.checked,
                            methodCorrectAfterPreviousError: e.target.checked,
                          })
                        }
                        className="accent-[#C62828] dark:accent-[#E05252]"
                      />
                      <span>Valid follow-through</span>
                    </label>
                  </td>
                  <td className="py-2 text-[#57534C] dark:text-[#A39E93]">{item.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Deterministic Audit Findings */}
        <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              Deterministic Sum: {formatGermanNumber(auditResult.computedSum)} P. vs. Written{' '}
              {formatGermanNumber(auditResult.teacherWrittenTotal)} P.
            </span>
            <span
              className={`font-mono tabular-nums font-bold ${
                auditResult.totalRecoverablePoints > 0
                  ? 'text-[#C62828] dark:text-[#E05252]'
                  : 'text-[#3A5F4C] dark:text-[#86C79C]'
              }`}
            >
              {auditResult.totalRecoverablePoints > 0
                ? `+${formatGermanNumber(auditResult.totalRecoverablePoints)} P. fair review case`
                : 'Addition & scoring verified clean'}
            </span>
          </div>

          {auditResult.additionDiscrepancy > 0 && (
            <div className="flex items-start gap-2 text-[#C62828] dark:text-[#E05252]">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                <strong>Addition Slip Found:</strong> Sum of individual Aufgaben is{' '}
                {formatGermanNumber(auditResult.computedSum)} P., which is{' '}
                <strong>+{formatGermanNumber(auditResult.additionDiscrepancy)} P.</strong> higher than the written total ({formatGermanNumber(auditResult.teacherWrittenTotal)} P.).
              </span>
            </div>
          )}

          {auditResult.folgefehlerFlags.map((flag) => (
            <div key={flag.aufgabeId} className="flex items-start gap-2 text-[#8B6D38] dark:text-[#E2B866]">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                <strong>Aufgabe {flag.aufgabeId} (Folgefehler):</strong> {flag.reason} Suggested polite check: +{formatGermanNumber(flag.suggestedGain)} P.
              </span>
            </div>
          ))}

          {auditResult.potentialMissedHalfPoints.map((flag) => (
            <div key={flag.aufgabeId} className="flex items-start gap-2 text-[#8B6D38] dark:text-[#E2B866]">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                <strong>Aufgabe {flag.aufgabeId} ({isBio ? 'Fachbegriff/Step' : isHumanities ? 'Structure/Evidence' : 'Rechenweg'}):</strong> {flag.reason} (+{formatGermanNumber(flag.suggestedGain)} P.)
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
