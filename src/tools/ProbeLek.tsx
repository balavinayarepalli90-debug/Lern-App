import { useMemo, useState } from 'react';
import {
  PHYSICS_WHAT_IF,
  gradeQualitativeWorksheet,
  gradeTask,
  resolveGermanNote,
  simulateWhatIf,
  sliderToPreset,
} from '@/lib/gradingEngine';
import type { SubjectHub } from '@/data/subjects';

interface Props {
  subject: SubjectHub;
  examMode?: boolean;
  onExamMode: (value: boolean) => void;
  strictness: number;
  onStrictness: (value: number) => void;
}

export default function ProbeLek({ subject, onExamMode, strictness, onStrictness }: Props) {
  const [tab, setTab] = useState<'review' | 'exam' | 'stitch'>('review');
  const [fixConversion, setFixConversion] = useState(false);
  const [historyAnswer, setHistoryAnswer] = useState('(keine Antwort eingetragen)');
  const [examAnswer, setExamAnswer] = useState('');
  const preset = subject.id === 'physics' ? 'physics' : sliderToPreset(strictness);
  const whatIf = simulateWhatIf(
    PHYSICS_WHAT_IF.rawPoints,
    PHYSICS_WHAT_IF.maxPoints,
    [{ id: PHYSICS_WHAT_IF.conversionFix.id, delta: 0.5, active: fixConversion }],
    'physics',
  );
  const historyGrade = gradeTask({ maxPoints: 6, rawAnswer: historyAnswer, rubricPoints: 6, llmSuggestedScore: 6 }, 'standard');
  const qualitative = gradeQualitativeWorksheet(['Grammar', 'Preposition for/since', 'German Reason']);
  const examGrade = gradeTask({ maxPoints: 6, rawAnswer: examAnswer, rubricPoints: 6 }, preset);

  const headerScore = useMemo(() => {
    if (subject.gradingMode === 'qualitative') return qualitative;
    if (subject.id === 'history') {
      return {
        points: historyGrade.points,
        maxPoints: 6,
        note: historyGrade.note,
        percent: historyGrade.percent,
        showTopNoteBanner: historyGrade.showTopNoteBanner,
      };
    }
    if (subject.id === 'physics') {
      return {
        points: whatIf.points,
        maxPoints: 20,
        note: whatIf.note,
        percent: whatIf.percent,
        showTopNoteBanner: whatIf.note === 1 && whatIf.points > 0,
      };
    }
    return { points: 8, maxPoints: 10, note: resolveGermanNote(80, 'standard'), percent: 80, showTopNoteBanner: false };
  }, [historyGrade, qualitative, subject, whatIf]);

  return (
    <div className="space-y-4 exam-sheet print-world p-4" data-testid="probe-lek">
      <div className="flex flex-wrap gap-2 no-print">
        <button className="btn" onClick={() => setTab('review')}>Red-Pen Review</button>
        <button className="btn" onClick={() => { setTab('exam'); onExamMode(true); }}>Strict Exam Mode</button>
        <button className="btn" onClick={() => setTab('stitch')}>Auto-Stitcher</button>
      </div>

      <header className="border-b border-[var(--hairline)] pb-3">
        <p>Name: {'<student>'}</p>
        <p>Klasse: {'<class>'}</p>
        <p>Fach: {subject.name}</p>
        <p>Datum: 2026-12-19</p>
      </header>

      {tab === 'review' && subject.gradingMode === 'qualitative' && (
        <div data-testid="english-qualitative">
          <h2 className="text-xl font-bold">Qualitative worksheet feedback</h2>
          <p>No numerical total grade is printed on this English sheet.</p>
          <ul className="list-disc pl-5">
            {qualitative.criteria.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      )}

      {tab === 'review' && subject.id === 'physics' && (
        <div data-testid="physics-grade">
          <h2 className="text-xl font-bold">Red-Pen Review</h2>
          <p data-testid="what-if-score">
            {whatIf.points.toFixed(1).replace('.', ',')} / 20 · Note {whatIf.note} · {whatIf.percent.toFixed(1)}%
          </p>
          <p>0,5 P. away from Note 1 unless the conversion is fixed.</p>
          <label className="mt-3 flex items-center gap-2">
            <input
              type="checkbox"
              checked={fixConversion}
              onChange={(event) => setFixConversion(event.target.checked)}
            />
            Fix 0,28 N → 28 g (+0,5 P.)
          </label>
          <label className="mt-3 block">
            Notenspiegel strictness
            <input
              data-testid="strictness-slider"
              type="range"
              min={80}
              max={100}
              step={0.5}
              value={strictness}
              onChange={(event) => onStrictness(Number(event.target.value))}
            />
            <span> {strictness}%</span>
          </label>
        </div>
      )}

      {tab === 'review' && subject.id === 'history' && (
        <div data-testid="history-grade">
          <h2 className="text-xl font-bold">History Probe-LEK</h2>
          <label className="block">
            Student answer
            <textarea
              className="mt-1 w-full border border-[var(--hairline)] bg-white p-2 text-[#1c1b19]"
              value={historyAnswer}
              onChange={(event) => setHistoryAnswer(event.target.value)}
            />
          </label>
          <p data-testid="history-score">
            {historyGrade.points.toFixed(1)} / 6.0
            {historyGrade.showTopNoteBanner ? ' · Top German Note 1 achieved' : ' · Unanswered'}
          </p>
        </div>
      )}

      {tab === 'review' && subject.gradingMode === 'numeric' && subject.id !== 'physics' && subject.id !== 'history' && (
        <div>
          <h2 className="text-xl font-bold">Red-Pen Review</h2>
          <p>{headerScore && 'points' in headerScore ? `${headerScore.points} / ${headerScore.maxPoints}` : null}</p>
        </div>
      )}

      {tab === 'exam' && (
        <div data-testid="strict-exam">
          <h2 className="text-xl font-bold">Strict Exam Mode</h2>
          <p>Hints, gap cards, and tutor chat stay locked.</p>
          <textarea
            className="mt-2 w-full border border-[var(--hairline)] bg-white p-2 text-[#1c1b19]"
            value={examAnswer}
            onChange={(event) => setExamAnswer(event.target.value)}
            placeholder="Write your answer"
          />
          <p className="mt-2">
            Score {examGrade.points.toFixed(1)} / {examGrade.maxPoints.toFixed(1)}
            {examGrade.showTopNoteBanner ? ' · Top German Note 1 achieved' : ''}
          </p>
          <button className="btn mt-2 no-print" onClick={() => onExamMode(false)}>Leave exam lock</button>
        </div>
      )}

      {tab === 'stitch' && (
        <div>
          <h2 className="text-xl font-bold">Auto-Stitcher</h2>
          <p>Sample pages stay in order. Rotate in 90° steps.</p>
        </div>
      )}
    </div>
  );
}
