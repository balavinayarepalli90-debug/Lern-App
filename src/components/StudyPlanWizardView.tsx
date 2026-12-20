import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Play, AlertCircle } from 'lucide-react';
import type { LanguageMode, SubjectHub } from '../types/study';
import { computeSourceDiff } from '../utils/gradingEngine';

interface StudyPlanWizardViewProps {
  subjects: SubjectHub[];
  activeSubject: SubjectHub;
  languageMode: LanguageMode;
  onStartSession: (subjectId: string) => void;
  onBack: () => void;
}

type TestType = 'LEK' | 'Klassenarbeit' | 'Klausur' | 'Mündlich';

export const StudyPlanWizardView: React.FC<StudyPlanWizardViewProps> = ({
  subjects,
  activeSubject,
  languageMode,
  onStartSession,
  onBack,
}) => {
  const isDe = languageMode === 'de_only';
  const [step, setStep] = useState(0); // 0..5 wizard, 6 = vertical session path
  const [subjectId, setSubjectId] = useState(activeSubject.id);
  const [examDate, setExamDate] = useState(activeSubject.upcomingLekDate || '2026-12-24');
  const [testType, setTestType] = useState<TestType>('LEK');
  const [usePoints, setUsePoints] = useState(false);
  const [targetGrade, setTargetGrade] = useState(2.0);
  const [targetPoints, setTargetPoints] = useState(12);
  const [sessionsPerDay, setSessionsPerDay] = useState(2);

  const chosenSubject = useMemo(
    () => subjects.find((s) => s.id === subjectId) ?? activeSubject,
    [subjects, subjectId, activeSubject]
  );

  const sourceDiff = useMemo(() => computeSourceDiff(chosenSubject), [chosenSubject]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>(() =>
    chosenSubject.predictorTopics.slice(0, 4).map((t) => t.titleDe)
  );

  const sessions = useMemo(() => {
    const topics =
      selectedTopics.length > 0
        ? selectedTopics
        : chosenSubject.predictorTopics.slice(0, 3).map((t) => t.titleDe);
    return topics.map((topic, i) => ({
      id: `sess-${i}`,
      dayLabel: `Day ${Math.floor(i / Math.max(1, sessionsPerDay)) + 1}`,
      title: topic,
      durationMin: 20,
      hasGap: sourceDiff.missing.some((m) => m.toLowerCase().includes(topic.toLowerCase().slice(0, 8))),
    }));
  }, [selectedTopics, chosenSubject, sessionsPerDay, sourceDiff.missing]);

  return (
    <div className="max-w-[680px] mx-auto px-4 py-6 pb-24 space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#57534C] dark:text-[#A39E93]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isDe ? 'Zurück' : 'Back'}</span>
        </button>
        <span className="font-mono text-xs text-[#57534C] dark:text-[#A39E93]">
          {step < 6 ? `STEP ${step + 1} / 6` : isDe ? 'LERNPFAD BEREIT' : 'SESSION PATH'}
        </span>
      </div>

      {step < 6 ? (
        <div className="rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-6 space-y-5">
          {step === 0 && (
            <div className="space-y-3">
              <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Für welches Fach lernst du?' : 'Which subject are you preparing for?'}
              </h1>
              <div className="grid grid-cols-2 gap-2">
                {subjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSubjectId(s.id);
                      setSelectedTopics(s.predictorTopics.slice(0, 4).map((t) => t.titleDe));
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-[8px] border text-left text-xs font-medium ${
                      subjectId === s.id
                        ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]'
                    }`}
                  >
                    {isDe ? s.germanName : s.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Wann ist der Prüfungstermin?' : 'When is your exam date?'}
              </h1>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                aria-label="Exam date"
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] font-mono text-sm text-[#1C1B19] dark:text-[#F0EDE6]"
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Welche Prüfungsform steht an?' : 'What type of test is it?'}
              </h1>
              <div className="grid grid-cols-2 gap-2">
                {(['LEK', 'Klassenarbeit', 'Klausur', 'Mündlich'] as TestType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTestType(t)}
                    className={`min-h-[44px] px-3 py-2 rounded-[8px] border text-xs font-medium ${
                      testType === t
                        ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  {isDe ? 'Dein Ziel (Note oder Punkte)' : 'Set your target grade'}
                </h1>
                <button
                  type="button"
                  onClick={() => setUsePoints((v) => !v)}
                  className="min-h-[36px] px-2.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] font-mono text-[11px] text-[#57534C] dark:text-[#A39E93]"
                >
                  {usePoints ? '0–15 P.' : 'Note 1.0–6.0'}
                </button>
              </div>
              <div className="text-center py-2">
                <span className="font-mono text-3xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  {usePoints ? `${targetPoints} / 15 P.` : `Note ${targetGrade.toFixed(1).replace('.', ',')}`}
                </span>
              </div>
              {usePoints ? (
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={1}
                  value={targetPoints}
                  onChange={(e) => setTargetPoints(Number(e.target.value))}
                  aria-label="Target Oberstufe points"
                  className="w-full accent-[#1C1B19] dark:accent-[#F0EDE6]"
                />
              ) : (
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={0.5}
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(Number(e.target.value))}
                  aria-label="Target German grade 1.0 to 6.0"
                  className="w-full accent-[#1C1B19] dark:accent-[#F0EDE6]"
                />
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Themen & F101 Quellen-Lücken' : 'Topics & F101 Source-Gap Check'}
              </h1>
              {sourceDiff.missing.length > 0 && (
                <div className="rounded-[8px] border border-[#C62828]/40 bg-[#FFF8F7] dark:bg-[#2A1D1B] p-3 text-xs text-[#C62828] dark:text-[#F28B82] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {sourceDiff.missing.length} {isDe ? 'Themen fehlen noch in deinen Quellen:' : 'curriculum topics missing from your sources:'}{' '}
                    {sourceDiff.missing.slice(0, 2).join(' · ')}
                  </span>
                </div>
              )}
              <div className="space-y-2">
                {chosenSubject.predictorTopics.map((topic) => {
                  const checked = selectedTopics.includes(topic.titleDe);
                  return (
                    <label
                      key={topic.id}
                      className="flex items-center gap-2.5 p-2.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedTopics((prev) => [...prev, topic.titleDe]);
                          } else {
                            setSelectedTopics((prev) => prev.filter((x) => x !== topic.titleDe));
                          }
                        }}
                        className="accent-[#1C1B19] dark:accent-[#F0EDE6]"
                      />
                      <span className="text-[#1C1B19] dark:text-[#F0EDE6]">
                        {isDe ? topic.titleDe : topic.titleEn}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3">
              <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {isDe ? 'Wie viele 20-Min-Sessions pro Tag?' : 'How many 20-min sessions per day?'}
              </h1>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSessionsPerDay(n)}
                    className={`min-h-[44px] rounded-[8px] border font-mono text-sm font-semibold ${
                      sessionsPerDay === n
                        ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]'
                    }`}
                  >
                    {n} / day
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#E6E3DC] dark:border-[#33302A] flex items-center justify-between">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="min-h-[44px] px-3.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#57534C] disabled:opacity-40"
            >
              {isDe ? 'Zurück' : 'Previous'}
            </button>
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[6px] bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513] text-xs font-semibold"
            >
              <span>{step === 5 ? (isDe ? 'Lernpfad erstellen' : 'Build Path') : isDe ? 'Weiter' : 'Next'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-5">
            <h1 className="font-serif text-xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              {chosenSubject.germanName} · {testType}
            </h1>
            <p className="text-xs font-mono text-[#57534C] dark:text-[#A39E93] mt-1">
              Exam {examDate} · Target{' '}
              {usePoints ? `${targetPoints} P.` : `Note ${targetGrade.toFixed(1).replace('.', ',')}`} ·{' '}
              {sessionsPerDay} sessions/day
            </p>
          </div>

          {/* Vertical Session Path */}
          <ol className="relative border-l border-[#E6E3DC] dark:border-[#33302A] ml-3 space-y-4 pl-6">
            {sessions.map((s, idx) => (
              <li
                key={s.id}
                className="relative rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4"
              >
                <span className="absolute -left-[33px] top-4 w-4 h-4 rounded-full border border-[#1C1B19] dark:border-[#F0EDE6] bg-[#F7F6F2] dark:bg-[#161513] flex items-center justify-center">
                  {idx === 0 && <CheckCircle2 className="w-3 h-3 text-[#3A5F4C]" />}
                </span>
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#57534C] dark:text-[#A39E93]">
                  <span>{s.dayLabel}</span>
                  <span>{s.durationMin} min</span>
                </div>
                <div className="font-medium text-sm text-[#1C1B19] dark:text-[#F0EDE6] mt-1">
                  {s.title}
                </div>
                {s.hasGap && (
                  <div className="mt-1.5 text-[11px] text-[#C62828] dark:text-[#E05252]">
                    F101 Gap: Missing source coverage — review notes first
                  </div>
                )}
              </li>
            ))}
          </ol>

          {/* Sticky Start Session Bar */}
          <div className="sticky bottom-3 rounded-[10px] border border-[#1C1B19]/20 dark:border-[#F0EDE6]/20 bg-[#FFFFFF] dark:bg-[#1F1E1B] p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[#57534C] dark:text-[#A39E93]">NEXT SESSION</div>
              <div className="text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] truncate">
                {sessions[0]?.title || chosenSubject.unitName}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onStartSession(chosenSubject.id)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[6px] bg-[#C62828] dark:bg-[#E05252] text-white dark:text-[#161513] text-xs font-semibold shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isDe ? 'Session starten' : 'Start session'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
