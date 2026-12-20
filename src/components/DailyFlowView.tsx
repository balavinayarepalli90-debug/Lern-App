import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Printer,
  Share2,
  Upload,
  FolderSync,
  Download,
  Check,
  AlertTriangle,
  Sunrise,
  Play,
  Pause,
  RotateCcw,
  FileText,
  Network,
  TrendingUp,
  Snowflake,
  ListTodo,
  Plus,
  History,
  Lock,
  WifiOff,
  Users,
  Copy,
} from 'lucide-react';
import type {
  AppState,
  CatchUpPack,
  DriveBackupState,
  HomeworkEstimateItem,
  LanguageMode,
  LernzettelLock,
  StudyRoom,
  SubjectHub,
  UserProfile,
} from '../types/study';
import {
  computeCountryGrade,
  computeCrossSubjectHabits,
  computeSourceDiff,
  formatGermanNumber,
  getDaysUntilDate,
} from '../utils/gradingEngine';
import { generateCatchUpPack } from '../services/geminiService';
import { TEACHER_DNA_METADATA, REAL_TEACHER_PROFILES } from '../data/teacherDnaProfiles';
import { safeArray } from '../lib/safeArray';
import { formatProfileCountLabel } from '../lib/formatters';
import { TimetableTab } from './TimetableTab';

interface DailyFlowViewProps {
  appState: AppState;
  subject: SubjectHub;
  languageMode: LanguageMode;
  survivalModeActive: boolean;
  onToggleSurvivalMode: () => void;
  onUpdateLekDate: (dateIso: string) => void;
  studyPhase: 'warmup' | 'drill' | 'review';
  studySecondsLeft: number;
  studyRunning: boolean;
  onSelectStudyPhase: (phase: 'warmup' | 'drill' | 'review') => void;
  onToggleStudyRunning: () => void;
  onResetStudyBlock: () => void;
  onOpenMorningWarmup: () => void;
  onAddCatchUpPack: (pack: CatchUpPack) => void;
  onUpdateDriveBackup: (backup: DriveBackupState) => void;
  onImportBackupJson: (state: AppState) => void;
  // V2.0 additions
  lernzettelLock?: LernzettelLock;
  onUpdateLernzettelLock?: (lock: LernzettelLock) => void;
  streakFreezeActive?: boolean;
  onToggleStreakFreeze?: () => void;
  studyRooms?: StudyRoom[];
  onCreateStudyRoom?: (name: string) => void;
  onJoinStudyRoom?: (code: string) => void;
  offlinePackSavedAt?: string | null;
  onSaveOfflinePack?: () => void;
  userProfile?: UserProfile;
  homeworkEstimates?: HomeworkEstimateItem[];
  onUpdateHomeworkEstimates?: (items: HomeworkEstimateItem[]) => void;
  initialSubTab?: DailySubTab;
  onSubTabChange?: (tab: DailySubTab) => void;
  onSelectSubject?: (subjectId: string) => void;
}

export type DailySubTab = 'overview' | 'timetable' | 'spickzettel' | 'archive_map' | 'catchup_drive';

const BUCKET_ORDER: Record<HomeworkEstimateItem['bucket'], number> = {
  quick_win: 0,
  deep_focus: 1,
};

export const DailyFlowView: React.FC<DailyFlowViewProps> = ({
  appState,
  subject,
  languageMode,
  survivalModeActive,
  onToggleSurvivalMode,
  onUpdateLekDate,
  studyPhase,
  studySecondsLeft,
  studyRunning,
  onSelectStudyPhase,
  onToggleStudyRunning,
  onResetStudyBlock,
  onOpenMorningWarmup,
  onAddCatchUpPack,
  onUpdateDriveBackup,
  onImportBackupJson,
  lernzettelLock,
  onUpdateLernzettelLock,
  streakFreezeActive = false,
  onToggleStreakFreeze,
  studyRooms = [],
  onCreateStudyRoom,
  onJoinStudyRoom,
  offlinePackSavedAt,
  onSaveOfflinePack,
  userProfile,
  homeworkEstimates,
  onUpdateHomeworkEstimates,
  initialSubTab,
  onSubTabChange,
  onSelectSubject,
}) => {
  const [subTab, setSubTab] = useState<DailySubTab>(initialSubTab ?? 'overview');

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const handleChangeSubTab = (next: DailySubTab) => {
    setSubTab(next);
    onSubTabChange?.(next);
  };
  const [selectedMapNodeId, setSelectedMapNodeId] = useState<string | null>(
    subject.predictorTopics[0]?.id ?? null
  );
  const [cleanSpickzettelShare, setCleanSpickzettelShare] = useState(false);
  const [spickzettelViewMode, setSpickzettelViewMode] = useState<'subject_sheet' | 'night_before_9'>('subject_sheet');
  const [catchUpBusy, setCatchUpBusy] = useState(false);
  const [revealedCheck, setRevealedCheck] = useState<Record<string, boolean>>({});
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // F77 Homework Time Estimator local add state
  const [newHwTitle, setNewHwTitle] = useState('');
  const [newHwMinutes, setNewHwMinutes] = useState(15);
  const [newHwCategory, setNewHwCategory] = useState<HomeworkEstimateItem['bucket']>('quick_win');

  // F81 Memory Decay quick refresh state
  const [activeRefreshTopic, setActiveRefreshTopic] = useState<string | null>(null);
  const [refreshRevealed, setRefreshRevealed] = useState<Record<number, boolean>>({});

  // F79 Lernzettel Lock text input
  const [lockInput, setLockInput] = useState(
    [...(lernzettelLock?.allowedPages ?? []), ...(lernzettelLock?.allowedTopics ?? [])].join(', ')
  );

  // F94 Private 2–4 Friend Study Rooms
  const [newRoomName, setNewRoomName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [roomNotice, setRoomNotice] = useState<string | null>(null);

  const crossHabits = computeCrossSubjectHabits(appState.subjects);
  const sourceDiff = computeSourceDiff(subject);
  const daysUntil = getDaysUntilDate(subject.upcomingLekDate);
  const effectiveHomework = homeworkEstimates ?? appState.homeworkEstimates ?? [];
  const sortedHomework = useMemo(
    () =>
      [...effectiveHomework].sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return BUCKET_ORDER[a.bucket] - BUCKET_ORDER[b.bucket];
      }),
    [effectiveHomework]
  );
  const remainingMinutes = sortedHomework
    .filter((i) => !i.done)
    .reduce((acc, i) => acc + i.estimatedMinutes, 0);

  const decayUnits = useMemo(() => {
    const base = subject.standardCurriculumTopics.slice(0, 3);
    const daysAgo = [21, 18, 15];
    return base.map((topic, idx) => ({
      id: `decay-${idx}`,
      topic,
      daysSinceCheck: daysAgo[idx] ?? 16,
      questions: subject.flashcards.slice(idx, idx + 3),
    }));
  }, [subject]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handlePrintSpickzettel = (cleanShare = false) => {
    setCleanSpickzettelShare(cleanShare);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => setCleanSpickzettelShare(false), 300);
    }, 80);
  };

  const handleCatchUpUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCatchUpBusy(true);
    try {
      const res = await generateCatchUpPack({
        subject,
        fileName: file.name,
        notesPreview: `Uploaded classmate photo: ${file.name}`,
      });
      onAddCatchUpPack(res.data);
    } finally {
      setCatchUpBusy(false);
    }
  };

  const handleGenerateSampleCatchUp = async () => {
    setCatchUpBusy(true);
    try {
      const res = await generateCatchUpPack({
        subject,
        fileName: `Mitschriften_Freund_${subject.germanName}.jpg`,
        notesPreview: `Classmate board notes covering core ${subject.unitName} examples.`,
      });
      onAddCatchUpPack(res.data);
    } finally {
      setCatchUpBusy(false);
    }
  };

  const handleDownloadJsonBackup = () => {
    const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${appState.driveBackup.rootFolderName}_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSyncNotice('Downloaded full JSON backup mirror.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
          onImportBackupJson(parsed);
          setSyncNotice(`Restored backup (${parsed.subjects.length} Subject Hubs).`);
        }
      } catch {
        setSyncNotice('Could not parse backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleSyncDriveMirror = () => {
    const now = new Date().toLocaleString('de-DE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    onUpdateDriveBackup({
      ...appState.driveBackup,
      lastSyncedAt: now,
    });
    setSyncNotice(
      `Mirrored ${appState.subjects.length} Subject Hubs into ${appState.driveBackup.rootFolderName} (${now}).`
    );
  };

  const handleAddHomework = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHwTitle.trim() || !onUpdateHomeworkEstimates) return;
    const nextItem: HomeworkEstimateItem = {
      id: `hw-${Date.now()}`,
      subjectId: subject.id,
      title: newHwTitle.trim(),
      estimatedMinutes: Math.max(5, Math.min(180, newHwMinutes)),
      bucket: newHwCategory,
      done: false,
    };
    onUpdateHomeworkEstimates([...effectiveHomework, nextItem]);
    setNewHwTitle('');
  };

  const handleToggleHomework = (id: string) => {
    if (!onUpdateHomeworkEstimates) return;
    onUpdateHomeworkEstimates(
      effectiveHomework.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleSaveLernzettelLock = (active: boolean) => {
    if (!onUpdateLernzettelLock) return;
    const parsed = lockInput
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
    onUpdateLernzettelLock({
      active,
      subjectId: subject.id,
      title: lernzettelLock?.title || `Lernzettel ${subject.germanName}`,
      allowedPages: parsed.length > 0 ? parsed : [subject.unitName],
      allowedTopics: parsed.length > 0 ? parsed : [subject.unitName],
      lockedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard restriction in headless mode
    }
    setRoomNotice(`Copied invite code ${code} (invite-only · max 4 friends).`);
  };

  const masteryColor = (m: string) => {
    if (m === 'exam_ready') return '#3A5F4C';
    if (m === 'solid') return subject.accentColor;
    if (m === 'shaky') return '#B7791F';
    return '#9A958B';
  };

  const selectedNode = subject.predictorTopics.find((t) => t.id === selectedMapNodeId);

  // Build Grade Climb SVG coordinates (German Note 1 at top y=24, Note 6 at bottom y=176)
  const archive = subject.archive;
  const chartW = 460;
  const chartH = 190;
  const noteToY = (note: number) => 22 + ((Math.max(1, Math.min(6, note)) - 1) / 5) * 145;
  const archivePoints = archive.map((entry, idx) => {
    const x =
      archive.length <= 1
        ? chartW / 2
        : 48 + (idx / (archive.length - 1)) * (chartW - 84);
    const y = noteToY(entry.note);
    return { x, y, entry };
  });

  const showNonGermanGrade = Boolean(userProfile && userProfile.country !== 'DE');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-page-enter">
      {/* Header & Sub-Tabs */}
      <header className="no-print flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E6E3DC] dark:border-[#33302A]">
        <div>
          <h1 className="text-xl font-bold text-[#1C1B19] dark:text-[#F0EDE6] tracking-tight">
            {languageMode === 'de_only'
              ? `Tagesplan, Spickzettel & Archiv · ${subject.germanName}`
              : `Daily Study Flow, Spickzettel & Organization · ${subject.name}`}
          </h1>
          <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-1">
            1-hour weekday study block, Survival Mode, Homework Estimator, Memory Decay, printable A4 Spickzettel, Offline Pack & Study Rooms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] max-w-full">
          {(
            [
              ['overview', languageMode === 'de_only' ? 'Flow & Gewohnheiten' : 'Flow & Habits'],
              ['timetable', languageMode === 'de_only' ? 'Stundenplan' : 'Timetable'],
              ['spickzettel', 'Spickzettel A4'],
              ['archive_map', languageMode === 'de_only' ? 'Karte & Archiv' : 'Map & Archive'],
              ['catchup_drive', languageMode === 'de_only' ? 'Nachholen & Räume' : 'Catch-Up, Offline & Rooms'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => handleChangeSubTab(id)}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-[4px] whitespace-nowrap transition-colors ${
                subTab === id
                  ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                  : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div key={subTab} className="animate-ink-reveal">
      {/* WEEKLY TIMETABLE TAB */}
      {subTab === 'timetable' && (
        <TimetableTab
          subjects={appState.subjects}
          activeSubjectId={subject.id}
          languageMode={languageMode}
          onSelectSubject={onSelectSubject}
        />
      )}

      {/* TAB 1: 1-HOUR STUDY BLOCK + SURVIVAL MODE + STREAK FREEZE + HOMEWORK ESTIMATOR + MEMORY DECAY + HABITS + SOURCE DIFF */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 1-Hour Study Block Mode (15 / 30 / 15) */}
            <section className="lg:col-span-7 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" />
                    <span>1-Hour Study Block Mode (15 / 30 / 15)</span>
                  </h2>
                  <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                    Weekday rhythm: 15 min warm-up → 30 min drill/Probe-LEK → 15 min red-pen review.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-2xl font-bold text-[#1C1B19] dark:text-[#F0EDE6]">
                  {formatTimer(studySecondsLeft)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['warmup', '15 min Warm-Up', 'Flashcards & hooks'],
                    ['drill', '30 min Drill / LEK', 'Probe-LEK or drills'],
                    ['review', '15 min Red-Pen', 'Mistake Boss review'],
                  ] as const
                ).map(([key, title, desc]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectStudyPhase(key)}
                    className={`rounded-md border p-3 text-left transition-colors ${
                      studyPhase === key
                        ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#FDFCF9] dark:bg-[#262420]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">{title}</div>
                    <div className="text-[11px] text-[#57534C] dark:text-[#A39E93] mt-0.5">{desc}</div>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onToggleStudyRunning}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold"
                >
                  {studyRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{studyRunning ? 'Pause Block' : 'Start Phase Timer'}</span>
                </button>
                <button
                  type="button"
                  onClick={onResetStudyBlock}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenMorningWarmup}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
                >
                  <Sunrise className="w-3.5 h-3.5 text-[#8B6D38] dark:text-[#E2B866]" />
                  <span>5-Min Morning Warm-Up</span>
                </button>
              </div>
            </section>

            {/* Night-Before Survival Mode + F82 No-Guilt Streak Freeze */}
            <section className="lg:col-span-5 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-[#C62828] dark:text-[#E05252]" />
                  <span>Night-Before Survival Mode</span>
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                  Auto-triggers in the final 3 days before your real LEK date to focus only on shaky/red concepts.
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <label htmlFor="upcoming-lek-date" className="block font-medium text-[#1C1B19] dark:text-[#F0EDE6]">
                  Upcoming Real LEK Date ({subject.name})
                </label>
                <input
                  id="upcoming-lek-date"
                  type="date"
                  value={subject.upcomingLekDate}
                  onChange={(e) => onUpdateLekDate(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] font-mono text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                />
                <div className="text-[11px] font-mono text-[#57534C] dark:text-[#A39E93]">
                  {daysUntil >= 0 ? `${daysUntil} days remaining` : 'Date passed'} ·{' '}
                  {daysUntil >= 0 && daysUntil <= 3
                    ? 'Within 3-day auto-trigger window'
                    : 'Outside 3-day window'}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onToggleSurvivalMode}
                  className={`w-full py-2 px-3 rounded text-xs font-semibold transition-colors ${
                    survivalModeActive
                      ? 'bg-[#C62828] dark:bg-[#E05252] text-white'
                      : 'border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]'
                  }`}
                >
                  {survivalModeActive ? 'Survival Mode Active (Tap to Exit)' : 'Activate Survival Mode Now'}
                </button>

                {/* F82 No-Guilt Streak Freeze */}
                {onToggleStreakFreeze && (
                  <button
                    type="button"
                    onClick={onToggleStreakFreeze}
                    className={`w-full py-2 px-3 rounded text-xs font-medium inline-flex items-center justify-center gap-1.5 border transition-colors ${
                      streakFreezeActive
                        ? 'border-[#3B5B7A] bg-[#3B5B7A]/10 text-[#3B5B7A] dark:text-[#9BC2E6]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                    }`}
                  >
                    <Snowflake className="w-3.5 h-3.5" />
                    <span>
                      {streakFreezeActive
                        ? 'No-Guilt Streak Freeze Active (Rest Day Protected)'
                        : 'Enable No-Guilt Streak Freeze (Sick / Rest Day)'}
                    </span>
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* F77 Homework Time Estimator + F81 Memory Decay Forecast */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* F77 Homework Time Estimator */}
            <section className="lg:col-span-6 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                    <ListTodo className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" />
                    <span>Homework Time Estimator</span>
                  </h2>
                  <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                    Sorted automatically from Quick Win → Deep Focus with realistic minutes.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold px-2 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6]">
                  {remainingMinutes} min left
                </span>
              </div>

              <div className="space-y-1.5">
                {sortedHomework.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 text-xs cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => handleToggleHomework(item.id)}
                        className="accent-[#3A5F4C]"
                      />
                      <span
                        className={`truncate ${
                          item.done
                            ? 'line-through text-[#57534C] dark:text-[#A39E93]'
                            : 'text-[#1C1B19] dark:text-[#F0EDE6] font-medium'
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]">
                        {item.bucket === 'quick_win' ? 'Quick Win' : 'Deep Focus'}
                      </span>
                      <span className="font-mono tabular-nums text-[11px] font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                        {item.estimatedMinutes}m
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              {onUpdateHomeworkEstimates && (
                <form onSubmit={handleAddHomework} className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    value={newHwTitle}
                    onChange={(e) => setNewHwTitle(e.target.value)}
                    placeholder="Add homework task…"
                    className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                  />
                  <input
                    type="number"
                    min={5}
                    max={120}
                    step={5}
                    value={newHwMinutes}
                    onChange={(e) => setNewHwMinutes(Number(e.target.value))}
                    aria-label="Estimated minutes"
                    className="w-16 px-2 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] font-mono text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                  />
                  <select
                    value={newHwCategory}
                    onChange={(e) => setNewHwCategory(e.target.value as HomeworkEstimateItem['bucket'])}
                    aria-label="Task difficulty"
                    className="px-2 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                  >
                    <option value="quick_win">Quick Win</option>
                    <option value="deep_focus">Deep Focus</option>
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>
              )}
            </section>

            {/* F81 Memory Decay Forecast */}
            <section className="lg:col-span-6 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3.5">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                  <History className="w-4 h-4 text-[#8B6D38] dark:text-[#E2B866]" />
                  <span>Memory Decay Forecast</span>
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                  Flags older units (~2–3 weeks since last review) with a 3-question refresh before finals.
                </p>
              </div>

              <div className="space-y-2">
                {decayUnits.map((unit) => {
                  const isOpen = activeRefreshTopic === unit.id;
                  return (
                    <div
                      key={unit.id}
                      className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6] truncate">
                            {unit.topic}
                          </div>
                          <div className="text-[11px] font-mono text-[#8B6D38] dark:text-[#E2B866]">
                            {unit.daysSinceCheck} days since last active check
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveRefreshTopic(isOpen ? null : unit.id);
                            setRefreshRevealed({});
                          }}
                          className="px-2.5 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[11px] font-semibold text-[#1C1B19] dark:text-[#F0EDE6] shrink-0"
                        >
                          {isOpen ? 'Close Refresh' : '3-Q Refresh'}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] space-y-2">
                          {unit.questions.map((card, qIdx) => (
                            <div
                              key={card.id}
                              className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] px-3 py-2 space-y-1"
                            >
                              <div className="font-medium text-[#1C1B19] dark:text-[#F0EDE6]">
                                Q{qIdx + 1}: {languageMode === 'de_only' ? card.frontDe : card.frontEn}
                              </div>
                              {refreshRevealed[qIdx] ? (
                                <div className="text-[11px] text-[#3A5F4C] dark:text-[#86C79C]">
                                  {languageMode === 'de_only' ? card.backDe : card.backEn}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRefreshRevealed((prev) => ({ ...prev, [qIdx]: true }))
                                  }
                                  className="text-[11px] font-semibold text-[#C62828] dark:text-[#E05252] hover:underline"
                                >
                                  Reveal Answer
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Cross-Subject "Top 3 Habits" Radar */}
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3.5">
            <div>
              <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                Cross-Subject “Top 3 Habits” Radar
              </h2>
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                Detects recurring grading habits across all {appState.subjects.length} Subject Hubs and surfaces a 1-line pre-exam reminder.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {crossHabits.map((habit, idx) => (
                <div
                  key={habit.id}
                  className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#57534C] dark:text-[#A39E93]">
                    <span>Habit #{idx + 1}</span>
                    <span className="text-[#C62828] dark:text-[#E05252] font-semibold">
                      {habit.occurrences}× logged
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#1C1B19] dark:text-[#F0EDE6]">
                    {languageMode === 'de_only' ? habit.labelDe : habit.labelEn}
                  </div>
                  <div className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                    Subjects: {habit.subjects.join(', ')}
                  </div>
                  <p className="text-[11px] text-[#3A5F4C] dark:text-[#86C79C] pt-1 border-t border-[#E6E3DC] dark:border-[#33302A]">
                    Pre-exam reminder: {habit.preExamReminder}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Source-Diff "What's Missing?" Check */}
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              Source-Diff “What’s Missing?” Check ({subject.unitName})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3.5 space-y-1.5">
                <div className="font-semibold text-[#3A5F4C] dark:text-[#86C79C]">
                  Covered in Uploaded Sources ({sourceDiff.covered.length})
                </div>
                {sourceDiff.covered.map((item) => (
                  <div key={item} className="flex items-start gap-1.5 text-[#1C1B19] dark:text-[#F0EDE6]">
                    <Check className="w-3.5 h-3.5 text-[#3A5F4C] dark:text-[#86C79C] mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
              <div className="rounded border border-[#C62828]/30 dark:border-[#E05252]/35 bg-[#FDFCF9] dark:bg-[#262420] p-3.5 space-y-1.5">
                <div className="font-semibold text-[#C62828] dark:text-[#E05252]">
                  Missing vs. Gymnasium Curriculum ({sourceDiff.missing.length})
                </div>
                {sourceDiff.missing.length === 0 ? (
                  <div className="text-[#3A5F4C] dark:text-[#86C79C]">
                    All core curriculum topics are covered in your sources.
                  </div>
                ) : (
                  sourceDiff.missing.map((item) => (
                    <div key={item} className="flex items-start gap-1.5 text-[#1C1B19] dark:text-[#F0EDE6]">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#C62828] dark:text-[#E05252] mt-0.5 shrink-0" />
                      <span>{item} — ask a classmate or upload the missing handout!</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: 1-PAGE SPICKZETTEL A4 BUILDER (FRONT & BACK + NACHT-DAVOR-LISTE ALLE 9 PROFILE + F79 LERNZETTEL LOCK) */}
      {subTab === 'spickzettel' && (
        <div className="space-y-4">
          {/* F79 Lernzettel / Topic-List Lock */}
          {onUpdateLernzettelLock && (
            <div className="no-print rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  <Lock className="w-3.5 h-3.5 text-[#3B5B7A] dark:text-[#9BC2E6]" />
                  <span>Lernzettel / Topic-List Lock</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveLernzettelLock(!(lernzettelLock?.active ?? false))}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                    lernzettelLock?.active
                      ? 'bg-[#3A5F4C] text-white'
                      : 'border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6]'
                  }`}
                >
                  {lernzettelLock?.active ? 'Lock Active (Tap to Unlock)' : 'Activate Topic Lock'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={lockInput}
                  onChange={(e) => setLockInput(e.target.value)}
                  placeholder="Allowed exam pages/topics (comma-separated, e.g. LB S. 142–145, Enzyme, Blut)"
                  className="flex-1 min-w-[220px] px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                />
                <button
                  type="button"
                  onClick={() => handleSaveLernzettelLock(true)}
                  className="px-3 py-1.5 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold"
                >
                  Save Allowed List
                </button>
              </div>
            </div>
          )}

          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setSpickzettelViewMode('subject_sheet')}
                className={`px-3 py-1.5 rounded font-medium transition-colors ${
                  spickzettelViewMode === 'subject_sheet'
                    ? 'bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513]'
                    : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                }`}
              >
                Fach-Spickzettel A4
              </button>
              <button
                type="button"
                data-testid="tab-nacht-davor-liste"
                onClick={() => setSpickzettelViewMode('night_before_9')}
                className={`px-3 py-1.5 rounded font-medium transition-colors ${
                  spickzettelViewMode === 'night_before_9'
                    ? 'bg-[#C62828] dark:bg-[#E05252] text-white'
                    : 'text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
                }`}
              >
                Nacht-davor-Liste ({formatProfileCountLabel(safeArray(appState.subjects).length)} · 1 Seite A4)
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePrintSpickzettel(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>
                  {spickzettelViewMode === 'night_before_9'
                    ? 'Print Nacht-davor-Liste A4'
                    : 'Print A4 Spickzettel'}
                </span>
              </button>
              {spickzettelViewMode === 'subject_sheet' && (
                <button
                  type="button"
                  onClick={() => handlePrintSpickzettel(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Clean Study Share PDF</span>
                </button>
              )}
            </div>
          </div>

          {spickzettelViewMode === 'night_before_9' ? (
            <div className="print-container">
              <article
                data-testid="nacht-davor-sheet"
                className="rounded-[8px] border border-[#E6E3DC] exam-paper-surface p-6 space-y-4 text-[#1C1B19]"
              >
                <header className="border-b-2 border-[#1C1B19] pb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#C62828] font-semibold">
                      {TEACHER_DNA_METADATA.school} · {TEACHER_DNA_METADATA.klasse} · 1 Seite A4
                    </div>
                    <h2 className="font-serif text-xl font-bold text-[#1C1B19]">
                      Nacht-davor-Liste — {formatProfileCountLabel(safeArray(appState.subjects).length)}
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] text-[#57534C]">
                    {TEACHER_DNA_METADATA.klasse} · {TEACHER_DNA_METADATA.builtFrom}
                  </span>
                </header>

                <div className="border-l-[3px] border-[#C62828] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#1C1B19]">
                  <span className="font-semibold text-[#C62828]">Goldene Regel über jedem Fach: </span>
                  {TEACHER_DNA_METADATA.globalPredictorBanner}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b-2 border-[#1C1B19] text-[10px] uppercase tracking-wider text-[#57534C]">
                        <th className="py-2 pr-3 w-48">Fach (Name nur wenn auf Blatt)</th>
                        <th className="py-2 pr-3">Nur das, was auf den Blättern punktentscheidend war</th>
                        <th className="py-2 w-44 text-right">Beobachtete Noten</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E3DC]">
                      {Object.values(REAL_TEACHER_PROFILES).map((profile) => {
                        const label =
                          profile.nameOnPaper && profile.teacher
                            ? `${profile.teacher}, ${profile.subject}`
                            : profile.subject;
                        return (
                          <tr key={profile.id} className="align-top break-inside-avoid">
                            <td className="py-2.5 pr-3 font-semibold text-[#1C1B19]">
                              <div>{label}</div>
                              {!profile.nameOnPaper && (
                                <div className="font-mono text-[10px] font-normal text-[#57534C]">
                                  kein Name auf Blatt
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 pr-3 text-[#1C1B19] leading-snug">
                              {profile.nightBeforeSummary}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-[11px] text-[#57534C]">
                              {profile.gradesSeen.join(' · ')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </article>
            </div>
          ) : (
            /* Front & Back Printable A4 Sheet */
            <div className="print-container grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Front Side: Formulas & Grounded Core Concepts */}
              <article data-testid="must-know-recap" className="spickzettel-page rounded-[8px] border border-[#E6E3DC] exam-paper-surface p-6 space-y-4 text-[#1C1B19]">
                <header className="border-b-2 border-[#1C1B19] pb-2 flex items-baseline justify-between">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#57534C]">
                      1-Page Spickzettel · Vorderseite (A4)
                    </div>
                    <h2 className="font-serif text-lg font-bold text-[#1C1B19]">
                      {subject.germanName} {subject.klasse} · {subject.unitName}
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] text-[#57534C]">
                    {cleanSpickzettelShare ? 'Clean Share' : subject.teacherDna.teacherName}
                  </span>
                </header>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1C1B19]">
                    Kernwissen & Grundgesetze
                  </h3>
                  {safeArray(subject.sources).slice(0, 3).map((src) =>
                    safeArray(src.pages).map((pg) => (
                      <div
                        key={`${src.id}-${pg.pageNumber}`}
                        className="border-b border-[#E6E3DC] pb-2.5 last:border-b-0 space-y-1"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1C1B19]">{pg.heading}</span>
                          <span className="font-mono text-[10px] text-[#57534C]">
                            [{src.shortCitation}]
                          </span>
                        </div>
                        <p className="font-serif text-xs text-[#57534C] leading-snug">
                          {pg.excerptDe}
                        </p>
                        {safeArray(pg.formulas).length > 0 && (
                          <div className="font-mono text-xs font-semibold text-[#1C1B19]">
                            {safeArray(pg.formulas).join('   |   ')}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </article>

              {/* Back Side: Trap Alerts, Fachbegriffe & Exam Checklist */}
              <article className="rounded-[8px] border border-[#E6E3DC] exam-paper-surface p-6 space-y-4 text-[#1C1B19]">
                <header className="border-b-2 border-[#1C1B19] pb-2 flex items-baseline justify-between">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#57534C]">
                      1-Page Spickzettel · Rückseite (A4)
                    </div>
                    <h2 className="font-serif text-lg font-bold text-[#1C1B19]">
                      Fachbegriffe, Fallen & Operatoren-Check
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] text-[#C62828]">Gratis-Punkte sichern</span>
                </header>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#C62828]">
                    Classic Trap Alerts
                  </h3>
                  {safeArray(subject.trapAlerts).map((trap) => (
                    <div key={trap.id} className="text-xs space-y-0.5 border-b border-[#E6E3DC] pb-2">
                      <div className="font-semibold text-[#1C1B19]">{trap.titleDe}</div>
                      <div className="text-[#57534C]">{trap.counterMoveDe}</div>
                    </div>
                  ))}
                </div>

                {!cleanSpickzettelShare && (
                  <div
                    data-testid="spickzettel-dna-checklist"
                    className="rounded-[6px] border border-[#C62828]/30 bg-[#FFFFFF] p-3 space-y-1 text-xs"
                  >
                    <div className="font-semibold text-[#C62828]">
                      Persönliche Checkliste vor Abgabe ({subject.teacherDna.teacherName})
                    </div>
                    <ul className="list-disc pl-4 text-[#57534C] space-y-0.5">
                      {(safeArray(subject.teacherDna.freePointsChecklist).length > 0
                        ? safeArray(subject.teacherDna.freePointsChecklist).slice(0, 4)
                        : safeArray(subject.teacherDna.recurringPatterns).length > 0
                        ? safeArray(subject.teacherDna.recurringPatterns).slice(0, 4)
                        : TEACHER_DNA_METADATA.top3Habits.map((h) => h.titleDe)
                      ).map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TOPIC CONNECTION MAP & PAPER ARCHIVE / GRADE CLIMB */}
      {subTab === 'archive_map' && (
        <div className="space-y-6">
          {/* Topic Connection Map (Minimal Mastery-Colored SVG Node Graph) */}
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                <Network className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" />
                <span>Topic Connection Map ({subject.name})</span>
              </h2>
              <div className="flex items-center gap-3 text-[11px] text-[#57534C] dark:text-[#A39E93]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#9A958B]" /> New
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B7791F]" /> Shaky
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3A5F4C]" /> Exam-Ready
                </span>
              </div>
            </div>

            <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#161513] p-3">
              <svg viewBox="0 0 680 300" className="w-full h-auto" aria-label="Topic connection map">
                {/* Edges */}
                {safeArray(subject.predictorTopics).map((topic) =>
                  safeArray(topic.connectedTo).map((targetId) => {
                    const target = safeArray(subject.predictorTopics).find((t) => t.id === targetId);
                    if (!target) return null;
                    return (
                      <line
                        key={`${topic.id}-${target.id}`}
                        x1={topic.mapPos.x}
                        y1={topic.mapPos.y}
                        x2={target.mapPos.x}
                        y2={target.mapPos.y}
                        className="stroke-[#D5D1C7] dark:stroke-[#33302A]"
                        strokeWidth="1.8"
                      />
                    );
                  })
                )}

                {/* Nodes */}
                {subject.predictorTopics.map((topic) => {
                  const active = selectedMapNodeId === topic.id;
                  const fill = masteryColor(topic.mastery);
                  return (
                    <g
                      key={topic.id}
                      onClick={() => setSelectedMapNodeId(topic.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={topic.mapPos.x}
                        cy={topic.mapPos.y}
                        r={active ? 22 : 18}
                        className="fill-white dark:fill-[#1F1E1B]"
                        stroke={fill}
                        strokeWidth={active ? 4 : 3}
                      />
                      <circle cx={topic.mapPos.x} cy={topic.mapPos.y} r="6" fill={fill} />
                      <text
                        x={topic.mapPos.x}
                        y={topic.mapPos.y + 34}
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fontWeight={active ? '600' : '500'}
                        className="fill-[#1C1B19] dark:fill-[#F0EDE6]"
                      >
                        {topic.titleDe.slice(0, 24)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {selectedNode && (
              <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">{selectedNode.titleDe}</span>
                  <span className="text-[#57534C] dark:text-[#A39E93]"> — {selectedNode.whyDe}</span>
                </div>
                <span className="font-mono text-[11px] uppercase text-[#57534C] dark:text-[#A39E93]">
                  Mastery: {selectedNode.mastery.replace('_', ' ')}
                </span>
              </div>
            )}
          </section>

          {/* Paper Archive & Grade Climb (Country-Aware + German Note 1–6 Line Graph) */}
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#3A5F4C] dark:text-[#86C79C]" />
              <span>
                Paper Archive & Grade Climb{' '}
                {userProfile ? `(${userProfile.country} Scale · Note 1–6)` : '(Note 1–6)'}
              </span>
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              {/* SVG Grade Climb Line Chart */}
              <div className="lg:col-span-6 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#161513] p-3">
                <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto" aria-label="Grade climb chart">
                  {[1, 2, 3, 4, 5, 6].map((grade) => {
                    const y = noteToY(grade);
                    return (
                      <g key={grade}>
                        <line
                          x1="36"
                          y1={y}
                          x2={chartW - 18}
                          y2={y}
                          className="stroke-[#ECE9E2] dark:stroke-[#33302A]"
                          strokeWidth="1"
                        />
                        <text
                          x="14"
                          y={y + 3.5}
                          fontSize="10"
                          fontFamily="IBM Plex Mono, monospace"
                          className="fill-[#57534C] dark:fill-[#A39E93]"
                        >
                          {grade}
                        </text>
                      </g>
                    );
                  })}

                  {archivePoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke={subject.accentColor}
                      strokeWidth="2.5"
                      points={archivePoints.map((p) => `${p.x},${p.y}`).join(' ')}
                    />
                  )}

                  {archivePoints.map((pt) => (
                    <g key={pt.entry.id}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="5"
                        className="fill-white dark:fill-[#1F1E1B]"
                        stroke={subject.accentColor}
                        strokeWidth="2.5"
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                        className="fill-[#1C1B19] dark:fill-[#F0EDE6]"
                        fontWeight="600"
                      >
                        {formatGermanNumber(pt.entry.note)}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* Archive Table */}
              <div className="lg:col-span-6 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93]">
                      <th className="py-2 pr-2 font-semibold">Paper</th>
                      <th className="py-2 pr-2 font-semibold">Date</th>
                      <th className="py-2 pr-2 font-semibold text-right">Points</th>
                      <th className="py-2 font-semibold text-right">
                        {showNonGermanGrade && userProfile ? `${userProfile.country} / DE` : 'Note'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E3DC]/60 dark:divide-[#33302A] font-mono tabular-nums">
                    {archive.map((entry) => {
                      const countryGrade = userProfile
                        ? computeCountryGrade(
                            entry.awardedPoints,
                            entry.maxPoints,
                            userProfile.country,
                            subject.teacherDna.autoReadCurveStrictness,
                            {
                              classGrade: userProfile.classGrade,
                              useOberstufePoints: userProfile.useOberstufePoints,
                              useUkALevel: userProfile.useUkALevel,
                            }
                          )
                        : null;
                      return (
                        <tr key={entry.id}>
                          <td className="py-2 pr-2 font-sans font-medium text-[#1C1B19] dark:text-[#F0EDE6]">
                            {entry.title}
                          </td>
                          <td className="py-2 pr-2 text-[#57534C] dark:text-[#A39E93]">{entry.date}</td>
                          <td className="py-2 pr-2 text-right text-[#1C1B19] dark:text-[#F0EDE6]">
                            {formatGermanNumber(entry.awardedPoints)}/{formatGermanNumber(entry.maxPoints)}
                          </td>
                          <td className="py-2 text-right font-bold text-[#1C1B19] dark:text-[#F0EDE6]">
                            {showNonGermanGrade && countryGrade
                              ? `${countryGrade.label} (${formatGermanNumber(entry.note)})`
                              : formatGermanNumber(entry.note)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: CATCH-UP PACK + F78 OFFLINE BUS-RIDE PACK + F94 PRIVATE STUDY ROOMS + DRIVE MIRROR */}
      {subTab === 'catchup_drive' && (
        <div className="space-y-6">
          {/* "I Missed That Class" Catch-Up Pack */}
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  “I Missed That Class” Catch-Up Pack (10-Min Card)
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                  Upload a photo of a classmate’s notes to build what you missed, 3 worked examples, and 2 quick checks.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Classmate Notes</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleCatchUpUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleGenerateSampleCatchUp}
                  disabled={catchUpBusy}
                  className="px-3.5 py-2 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold"
                >
                  {catchUpBusy ? 'Building Pack…' : 'Generate Sample Catch-Up'}
                </button>
              </div>
            </div>

            {subject.catchUpPacks.map((pack) => (
              <div
                key={pack.id}
                className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-3 text-xs"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1C1B19] dark:text-[#F0EDE6]">{pack.title}</h3>
                  <span className="font-mono text-[11px] text-[#57534C] dark:text-[#A39E93]">{pack.date}</span>
                </div>
                <p className="text-[#1C1B19] dark:text-[#F0EDE6] leading-relaxed">{pack.missedSummary}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                  {pack.workedExamples.map((ex, i) => (
                    <div
                      key={i}
                      className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-3 space-y-1"
                    >
                      <div className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">{ex.heading}</div>
                      <div className="font-mono text-[11px] text-[#57534C] dark:text-[#A39E93]">{ex.steps}</div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] space-y-2">
                  <div className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">2 Quick Checks</div>
                  {pack.quickChecks.map((qc, i) => {
                    const key = `${pack.id}-${i}`;
                    return (
                      <div
                        key={key}
                        className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#1F1E1B] rounded border border-[#E6E3DC] dark:border-[#33302A] px-3 py-2"
                      >
                        <span className="text-[#1C1B19] dark:text-[#F0EDE6]">{qc.question}</span>
                        {revealedCheck[key] ? (
                          <span className="font-mono text-[#3A5F4C] dark:text-[#86C79C] font-semibold">
                            {qc.answer}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRevealedCheck((r) => ({ ...r, [key]: true }))}
                            className="text-[11px] font-semibold text-[#C62828] dark:text-[#E05252] hover:underline"
                          >
                            Check Answer
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          {/* F78 Offline Bus-Ride Pack + F94 Private 2–4 Friend Study Rooms */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* F78 Offline Bus-Ride Pack */}
            <section className="lg:col-span-5 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3.5">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                  <WifiOff className="w-4 h-4 text-[#3A5F4C] dark:text-[#86C79C]" />
                  <span>Offline Bus-Ride Pack</span>
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                  Caches your upcoming {subject.name} flashcards, grounded notes, and A4 Spickzettel locally for zero-Wi-Fi review.
                </p>
              </div>

              <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#57534C] dark:text-[#A39E93]">Included in cache:</span>
                  <span className="font-mono font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    {subject.flashcards.length} cards · {subject.sources.length} sources
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#57534C] dark:text-[#A39E93]">Offline status:</span>
                  <span className="font-mono text-[#3A5F4C] dark:text-[#86C79C] font-semibold">
                    {offlinePackSavedAt ? `Cached ${offlinePackSavedAt}` : 'Ready to cache'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSaveOfflinePack?.()}
                className="w-full py-2 px-3 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold"
              >
                Cache Offline Bus-Ride Pack Now
              </button>
            </section>

            {/* F94 Private 2–4 Friend Study Rooms */}
            <section className="lg:col-span-7 rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-3.5">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#3B5B7A] dark:text-[#9BC2E6]" />
                  <span>Private 2–4 Friend Study Rooms</span>
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                  Invite-only unit rooms for sharing clean flashcards and blank Probe-LEKs — strictly no public feed or leaderboards.
                </p>
              </div>

              {roomNotice && (
                <div className="rounded border border-[#3A5F4C]/40 bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 text-xs text-[#3A5F4C] dark:text-[#86C79C] flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{roomNotice}</span>
                </div>
              )}

              <div className="space-y-2">
                {studyRooms.map((room) => (
                  <div
                    key={room.id}
                    className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">{room.name}</div>
                      <div className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                        Members ({room.members.length}/4): {room.members.join(', ')} · {room.sharedCardsCount} clean packs shared
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyInviteCode(room.inviteCode)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] font-mono text-[11px] text-[#1C1B19] dark:text-[#F0EDE6]"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{room.inviteCode}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRoomNotice(`Shared clean ${subject.name} flashcards & blank Probe-LEK to "${room.name}" (personal grades stripped).`)
                        }
                        className="px-2.5 py-1 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-[11px] font-semibold"
                      >
                        Share Clean Pack
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="New private room name…"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newRoomName.trim()) return;
                      onCreateStudyRoom?.(newRoomName.trim());
                      setRoomNotice(`Created private room "${newRoomName.trim()}".`);
                      setNewRoomName('');
                    }}
                    className="px-3 py-1.5 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold shrink-0"
                  >
                    Create
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="Enter invite code (e.g. STUDY-8A)"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] font-mono text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!joinCode.trim()) return;
                      onJoinStudyRoom?.(joinCode.trim().toUpperCase());
                      setRoomNotice(`Joined private study room ${joinCode.trim().toUpperCase()}.`);
                      setJoinCode('');
                    }}
                    className="px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6] shrink-0"
                  >
                    Join
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Auto-Backup to Google Drive Mirror Architecture */}
          <section className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                  <FolderSync className="w-4 h-4 text-[#3A5F4C] dark:text-[#86C79C]" />
                  <span>Auto-Backup to Google Drive (Organized Folder Mirror)</span>
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
                  Persists all Subject Hubs in localStorage and mirrors folders for Worksheets, Spickzettel, and Graded Probe-LEKs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSyncDriveMirror}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1C1B19] text-white dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-semibold"
                >
                  <FolderSync className="w-3.5 h-3.5" />
                  <span>Sync Folder Mirror</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJsonBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON</span>
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>
            </div>

            {syncNotice && (
              <div className="rounded border border-[#3A5F4C]/40 bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 text-xs text-[#3A5F4C] dark:text-[#86C79C] flex items-center gap-2">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{syncNotice}</span>
              </div>
            )}

            {/* Folder Mirror Tree Preview */}
            <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 font-mono text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E3DC] dark:border-[#33302A] pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                    {appState.driveBackup.rootFolderName?.startsWith('/')
                      ? appState.driveBackup.rootFolderName
                      : `/Lernheft_Backups/Demo_Workspace/`}
                  </span>
                  {!appState.driveBackup.connectedAccount && (
                    <span className="rounded border border-[#E6E3DC] dark:border-[#33302A] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#57534C] dark:text-[#A39E93]">
                      SAMPLE DATA
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-[#57534C] dark:text-[#A39E93]">
                  Last synced: {appState.driveBackup.lastSyncedAt || 'Local only'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                {safeArray(appState.subjects).map((hub) => (
                  <div
                    key={hub.id}
                    className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-2.5 space-y-1"
                  >
                    <div className="font-sans font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: hub.accentColor }} />
                      <span>{hub.germanName}/</span>
                    </div>
                    <div className="text-[11px] text-[#57534C] dark:text-[#A39E93] pl-3 space-y-0.5">
                      <div className="flex items-center gap-1">
                        <FileText className="w-3 h-3" /> Worksheets ({hub.sources.length})
                      </div>
                      <div className="flex items-center gap-1">
                        <FileText className="w-3 h-3" /> Spickzettel_A4.pdf
                      </div>
                      <div className="flex items-center gap-1">
                        <FileText className="w-3 h-3" /> Graded_ProbeLEKs ({hub.archive.length})
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
      </div>
    </div>
  );
};
