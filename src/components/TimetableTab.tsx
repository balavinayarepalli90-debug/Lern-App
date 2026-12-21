import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, Plus, Trash2, BookOpen } from 'lucide-react';
import type { LanguageMode, SubjectHub } from '../types/study';

interface TimetableBlock {
  id: string;
  day: 0 | 1 | 2 | 3 | 4; // 0 = Mon ... 4 = Fri
  periodIndex: number; // 0..5
  subjectId: string;
  room: string;
  teacherInitials: string; // Neutral subject-role initials only (zero PII)
}

interface LessonTask {
  id: string;
  blockId: string;
  day: number;
  subjectId: string;
  text: string;
  done: boolean;
}

interface TimetableTabProps {
  subjects: SubjectHub[];
  activeSubjectId: string;
  languageMode: LanguageMode;
  onSelectSubject?: (subjectId: string) => void;
}

const TASKS_STORAGE_KEY = 'lernheft_timetable_tasks_v1';

const PERIODS = [
  { label: '1', time: '08:00–08:45' },
  { label: '2', time: '08:50–09:35' },
  { label: '3', time: '09:55–10:40' },
  { label: '4', time: '10:45–11:30' },
  { label: '5', time: '11:50–12:35' },
  { label: '6', time: '12:40–13:25' },
];

const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const WEEKDAYS_DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];

const DEFAULT_BLOCKS: TimetableBlock[] = [
  // Monday
  { id: 'mon-1', day: 0, periodIndex: 0, subjectId: 'physics', room: 'Lab P', teacherInitials: 'T-PHY' },
  { id: 'mon-2', day: 0, periodIndex: 1, subjectId: 'physics', room: 'Lab P', teacherInitials: 'T-PHY' },
  { id: 'mon-3', day: 0, periodIndex: 2, subjectId: 'math', room: 'Rm 01', teacherInitials: 'T-MATH' },
  { id: 'mon-4', day: 0, periodIndex: 3, subjectId: 'german', room: 'Rm 02', teacherInitials: 'T-DEU' },
  { id: 'mon-5', day: 0, periodIndex: 4, subjectId: 'english', room: 'Rm 03', teacherInitials: 'T-ENG' },
  // Tuesday
  { id: 'tue-1', day: 1, periodIndex: 0, subjectId: 'biology', room: 'Lab B', teacherInitials: 'T-BIO' },
  { id: 'tue-2', day: 1, periodIndex: 1, subjectId: 'biology', room: 'Lab B', teacherInitials: 'T-BIO' },
  { id: 'tue-3', day: 1, periodIndex: 2, subjectId: 'history', room: 'Rm 04', teacherInitials: 'T-HIS' },
  { id: 'tue-4', day: 1, periodIndex: 3, subjectId: 'math', room: 'Rm 01', teacherInitials: 'T-MATH' },
  { id: 'tue-5', day: 1, periodIndex: 4, subjectId: 'wat', room: 'Lab W', teacherInitials: 'T-LER' },
  { id: 'tue-6', day: 1, periodIndex: 5, subjectId: 'wat', room: 'Lab W', teacherInitials: 'T-LER' },
  // Wednesday
  { id: 'wed-1', day: 2, periodIndex: 0, subjectId: 'german', room: 'Rm 02', teacherInitials: 'T-DEU' },
  { id: 'wed-2', day: 2, periodIndex: 1, subjectId: 'german', room: 'Rm 02', teacherInitials: 'T-DEU' },
  { id: 'wed-3', day: 2, periodIndex: 2, subjectId: 'english', room: 'Rm 03', teacherInitials: 'T-ENG' },
  { id: 'wed-4', day: 2, periodIndex: 3, subjectId: 'politische_bildung', room: 'Rm 05', teacherInitials: 'T-PB' },
  { id: 'wed-5', day: 2, periodIndex: 4, subjectId: 'physics', room: 'Lab P', teacherInitials: 'T-PHY' },
  // Thursday
  { id: 'thu-1', day: 3, periodIndex: 0, subjectId: 'math', room: 'Rm 01', teacherInitials: 'T-MATH' },
  { id: 'thu-2', day: 3, periodIndex: 1, subjectId: 'math', room: 'Rm 01', teacherInitials: 'T-MATH' },
  { id: 'thu-3', day: 3, periodIndex: 2, subjectId: 'english', room: 'Rm 03', teacherInitials: 'T-ENG' },
  { id: 'thu-4', day: 3, periodIndex: 3, subjectId: 'history', room: 'Rm 04', teacherInitials: 'T-HIS' },
  { id: 'thu-5', day: 3, periodIndex: 4, subjectId: 'biology', room: 'Lab B', teacherInitials: 'T-BIO' },
  // Friday
  { id: 'fri-1', day: 4, periodIndex: 0, subjectId: 'german', room: 'Rm 02', teacherInitials: 'T-DEU' },
  { id: 'fri-2', day: 4, periodIndex: 1, subjectId: 'politische_bildung', room: 'Rm 05', teacherInitials: 'T-PB' },
  { id: 'fri-3', day: 4, periodIndex: 2, subjectId: 'physics', room: 'Lab P', teacherInitials: 'T-PHY' },
  { id: 'fri-4', day: 4, periodIndex: 3, subjectId: 'english', room: 'Rm 03', teacherInitials: 'T-ENG' },
];

const DEFAULT_TASKS: LessonTask[] = [
  {
    id: 'tt-task-1',
    blockId: 'mon-1',
    day: 0,
    subjectId: 'physics',
    text: 'Convert cm → m on Hooke worksheet [AB S. 2]',
    done: false,
  },
  {
    id: 'tt-task-2',
    blockId: 'tue-1',
    day: 1,
    subjectId: 'biology',
    text: 'Review Beobachtung vs. Deutung lab protocol steps',
    done: false,
  },
  {
    id: 'tt-task-3',
    blockId: 'wed-1',
    day: 2,
    subjectId: 'german',
    text: 'Highlight M1 quote for argument outline',
    done: true,
  },
];

function loadSavedTasks(): LessonTask[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return DEFAULT_TASKS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as LessonTask[];
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_TASKS;
}

export const TimetableTab: React.FC<TimetableTabProps> = ({
  subjects,
  activeSubjectId,
  languageMode,
  onSelectSubject,
}) => {
  const isDe = languageMode === 'de_only';
  const [showWeekend, setShowWeekend] = useState(false);
  const [tasks, setTasks] = useState<LessonTask[]>(() => loadSavedTasks());
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [draftTask, setDraftTask] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      // Ignore storage errors
    }
  }, [tasks]);

  const subjectById = useMemo(() => {
    const map = new Map<string, SubjectHub>();
    for (const s of subjects) map.set(s.id, s);
    return map;
  }, [subjects]);

  // JS getDay(): 0 = Sun, 1 = Mon ... 6 = Sat
  const jsDay = new Date().getDay();
  const todayWeekdayIndex = jsDay >= 1 && jsDay <= 5 ? jsDay - 1 : -1;
  const isWeekendToday = jsDay === 0 || jsDay === 6;

  const blockLookup = useMemo(() => {
    const map = new Map<string, TimetableBlock>();
    for (const b of DEFAULT_BLOCKS) {
      map.set(`${b.day}-${b.periodIndex}`, b);
    }
    return map;
  }, []);

  const tasksByBlock = useMemo(() => {
    const map = new Map<string, LessonTask[]>();
    for (const t of tasks) {
      const list = map.get(t.blockId) ?? [];
      list.push(t);
      map.set(t.blockId, list);
    }
    return map;
  }, [tasks]);

  const activeBlock = useMemo(
    () => DEFAULT_BLOCKS.find((b) => b.id === activeBlockId) ?? null,
    [activeBlockId]
  );

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBlock || !draftTask.trim()) return;
    const next: LessonTask = {
      id: `tt-task-${Date.now()}`,
      blockId: activeBlock.id,
      day: activeBlock.day,
      subjectId: activeBlock.subjectId,
      text: draftTask.trim(),
      done: false,
    };
    setTasks((prev) => [next, ...prev]);
    setDraftTask('');
    setActiveBlockId(null);
  };

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const weekdays = isDe ? WEEKDAYS_DE : WEEKDAYS_EN;
  const openTasksCount = tasks.filter((t) => !t.done).length;

  return (
    <div className="space-y-5">
      {/* Header strip */}
      <section className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" strokeWidth={1.6} />
              <span>{isDe ? 'Wochenstundenplan (Mo–Fr)' : 'Weekly Timetable (Mon–Fri)'}</span>
            </h2>
            <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-0.5">
              {isDe
                ? 'Klicke auf + in einer Stunde, um eine Aufgabe direkt anzuhängen.'
                : 'Click + on any lesson block to attach a lesson-tied task.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isWeekendToday && (
              <span className="px-2 py-1 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] text-[11px] font-mono text-[#57534C] dark:text-[#A39E93]">
                {isDe ? 'Wochenende' : 'Weekend'}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setTasks([]);
                try {
                  localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify([]));
                } catch {
                  // Ignore storage errors
                }
              }}
              className="lh-btn sm"
            >
              {isDe ? 'Aufgaben leeren' : 'Clear Tasks'}
            </button>
            <button
              type="button"
              onClick={() => setShowWeekend((v) => !v)}
              className={`px-2.5 py-1.5 rounded-[6px] border text-xs font-medium transition-colors ${
                showWeekend
                  ? 'border-[#C8C3B8] dark:border-[#524D45] bg-[#ECE9E2] dark:bg-[#2B2925] text-[#1C1B19] dark:text-[#F0EDE6]'
                  : 'border-[#E6E3DC] dark:border-[#33302A] text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
              }`}
            >
              {showWeekend
                ? isDe
                  ? 'Wochenende ausblenden'
                  : 'Hide Weekend'
                : isDe
                  ? 'Wochenende & Feiertag'
                  : 'Weekend & Holiday'}
            </button>
          </div>
        </div>

        {/* Inline task composer when a lesson block is selected */}
        {activeBlock && (
          <form
            onSubmit={handleAddTask}
            className="p-3 rounded-[7px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] flex flex-wrap items-center gap-2 animate-ink-reveal"
          >
            <span className="text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] shrink-0">
              {weekdays[activeBlock.day]} ·{' '}
              {isDe
                ? subjectById.get(activeBlock.subjectId)?.germanName ?? activeBlock.subjectId
                : subjectById.get(activeBlock.subjectId)?.name ?? activeBlock.subjectId}
              :
            </span>
            <input
              type="text"
              value={draftTask}
              onChange={(e) => setDraftTask(e.target.value)}
              placeholder={
                isDe
                  ? 'z. B. Arbeitsblatt mitbringen, Protokoll prüfen…'
                  : 'e.g. Bring worksheet, ask about N/cm conversion…'
              }
              autoFocus
              className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-[6px] bg-[#1C1B19] text-[#F7F6F2] dark:bg-[#F0EDE6] dark:text-[#161513] text-xs font-medium"
            >
              {isDe ? 'Speichern' : 'Add Task'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveBlockId(null);
                setDraftTask('');
              }}
              className="px-2 py-1.5 text-xs text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
            >
              {isDe ? 'Abbrechen' : 'Cancel'}
            </button>
          </form>
        )}

        {/* Responsive Timetable Grid */}
        <div className="overflow-x-auto -mx-1 px-1">
          <div
            className={`grid gap-2 min-w-[660px] ${
              showWeekend ? 'grid-cols-[78px_repeat(7,minmax(0,1fr))]' : 'grid-cols-[78px_repeat(5,minmax(0,1fr))]'
            }`}
          >
            {/* Column Headers */}
            <div className="text-[11px] font-mono text-[#57534C] dark:text-[#A39E93] px-1 py-1.5">
              {isDe ? 'Zeit' : 'Time'}
            </div>
            {weekdays.map((dayLabel, dayIdx) => {
              const isToday = dayIdx === todayWeekdayIndex;
              return (
                <div
                  key={dayLabel}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-[6px] border text-xs font-medium ${
                    isToday
                      ? 'border-[#1C1B19]/35 dark:border-[#F0EDE6]/35 bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6]'
                      : 'border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2]/60 dark:bg-[#161513]/60 text-[#57534C] dark:text-[#A39E93]'
                  }`}
                >
                  <span>{dayLabel}</span>
                  {isToday && (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#1C1B19] dark:text-[#F0EDE6]">
                      {isDe ? 'Heute' : 'Today'}
                    </span>
                  )}
                </div>
              );
            })}
            {showWeekend && (
              <>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2]/40 dark:bg-[#161513]/40 text-xs font-medium text-[#57534C] dark:text-[#A39E93]">
                  <span>{isDe ? 'Sa' : 'Sat'}</span>
                  <span className="font-mono text-[10px]">{isDe ? 'Frei' : 'Weekend'}</span>
                </div>
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2]/40 dark:bg-[#161513]/40 text-xs font-medium text-[#57534C] dark:text-[#A39E93]">
                  <span>{isDe ? 'So' : 'Sun'}</span>
                  <span className="font-mono text-[10px]">{isDe ? 'Feiertag' : 'Holiday'}</span>
                </div>
              </>
            )}

            {/* Period Rows */}
            {PERIODS.map((period, pIdx) => (
              <React.Fragment key={period.label}>
                <div className="flex flex-col justify-center px-1 py-1.5 border-t border-[#E6E3DC]/60 dark:border-[#33302A]/60">
                  <span className="font-mono text-[11px] font-semibold text-[#1C1B19] dark:text-[#F0EDE6] tabular-nums">
                    {period.label}. {isDe ? 'Std' : 'Per'}
                  </span>
                  <span className="font-mono text-[10px] text-[#57534C] dark:text-[#A39E93] tabular-nums">
                    {period.time}
                  </span>
                </div>

                {weekdays.map((_, dayIdx) => {
                  const block = blockLookup.get(`${dayIdx}-${pIdx}`);
                  const isToday = dayIdx === todayWeekdayIndex;
                  if (!block) {
                    return (
                      <div
                        key={`${dayIdx}-${pIdx}`}
                        className={`min-h-[60px] rounded-[6px] border border-dashed ${
                          isToday
                            ? 'border-[#1C1B19]/20 dark:border-[#F0EDE6]/20 bg-[#F7F6F2]/30 dark:bg-[#161513]/30'
                            : 'border-[#E6E3DC]/70 dark:border-[#33302A]/60'
                        }`}
                      />
                    );
                  }

                  const hub = subjectById.get(block.subjectId);
                  const accent = hub?.accentColor ?? '#57534C';
                  const blockTasks = tasksByBlock.get(block.id) ?? [];
                  const openCount = blockTasks.filter((t) => !t.done).length;
                  const isCurrentSubject = block.subjectId === activeSubjectId;

                  return (
                    <div
                      key={block.id}
                      className={`group relative min-h-[60px] rounded-[6px] border p-2 flex flex-col justify-between transition-colors ${
                        isCurrentSubject
                          ? 'border-[#C8C3B8] dark:border-[#524D45] bg-[#F7F6F2] dark:bg-[#262420]'
                          : isToday
                            ? 'border-[#1C1B19]/25 dark:border-[#F0EDE6]/25 bg-[#FFFFFF] dark:bg-[#1F1E1B]'
                            : 'border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B]'
                      }`}
                      style={{ borderLeftWidth: '3px', borderLeftColor: accent }}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectSubject?.(block.subjectId)}
                          title={
                            isDe
                              ? `Zu ${hub?.germanName ?? block.subjectId} wechseln`
                              : `Switch to ${hub?.name ?? block.subjectId}`
                          }
                          className="text-left text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6] truncate hover:underline underline-offset-2"
                        >
                          {isDe ? hub?.germanName ?? block.subjectId : hub?.name ?? block.subjectId}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveBlockId(block.id)}
                          aria-label={`Attach task to ${hub?.name ?? block.subjectId}`}
                          title={isDe ? 'Aufgabe anhängen' : 'Attach lesson task'}
                          className="w-5 h-5 rounded-[4px] flex items-center justify-center text-[#57534C] dark:text-[#A39E93] opacity-70 group-hover:opacity-100 hover:bg-[#ECE9E2] dark:hover:bg-[#33302A] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] shrink-0"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-1 mt-1.5 text-[10px] font-mono tabular-nums text-[#57534C] dark:text-[#A39E93]">
                        <span>
                          {block.room} · {block.teacherInitials}
                        </span>
                        {openCount > 0 && (
                          <span className="px-1 rounded-[4px] bg-[#ECE9E2] dark:bg-[#2F2D28] text-[#1C1B19] dark:text-[#F0EDE6]">
                            {openCount}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {showWeekend && (
                  <>
                    <div className="min-h-[60px] rounded-[6px] border border-[#E6E3DC]/60 dark:border-[#33302A]/50 bg-[#F7F6F2]/40 dark:bg-[#161513]/40 flex items-center justify-center text-[10px] font-mono text-[#57534C]/70 dark:text-[#A39E93]/60">
                      {pIdx === 0 ? (isDe ? 'Wochenende' : 'Weekend') : '—'}
                    </div>
                    <div className="min-h-[60px] rounded-[6px] border border-[#E6E3DC]/60 dark:border-[#33302A]/50 bg-[#F7F6F2]/40 dark:bg-[#161513]/40 flex items-center justify-center text-[10px] font-mono text-[#57534C]/70 dark:text-[#A39E93]/60">
                      {pIdx === 0 ? (isDe ? 'Feiertag / Frei' : 'Holiday / Rest') : '—'}
                    </div>
                  </>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Lesson-Tied Tasks List */}
      <section className="rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-sm font-semibold text-[#1C1B19] dark:text-[#F0EDE6] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#57534C] dark:text-[#A39E93]" strokeWidth={1.6} />
            <span>{isDe ? 'Aufgaben aus dem Stundenplan' : 'Lesson-Tied Tasks'}</span>
          </h3>
          <span className="font-mono text-[11px] tabular-nums text-[#57534C] dark:text-[#A39E93]">
            {openTasksCount} {isDe ? 'offen' : 'open'}
          </span>
        </div>

        {tasks.length === 0 ? (
          <p className="text-xs text-[#57534C] dark:text-[#A39E93] py-2">
            {isDe
              ? 'Noch keine Stundenplan-Aufgaben. Tippe auf + in einer Stunde oben.'
              : 'No lesson tasks yet. Click + on any lesson block above to attach one.'}
          </p>
        ) : (
          <ul className="divide-y divide-[#E6E3DC] dark:divide-[#33302A]">
            {tasks.map((task) => {
              const hub = subjectById.get(task.subjectId);
              const accent = hub?.accentColor ?? '#57534C';
              return (
                <li
                  key={task.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                  >
                    <span
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                        task.done
                          ? 'border-[#3A5F4C] bg-[#3A5F4C] text-white dark:border-[#5B8A72] dark:bg-[#5B8A72]'
                          : 'border-[#C8C3B8] dark:border-[#524D45] bg-transparent'
                      }`}
                    >
                      {task.done && <Check className="w-3 h-3" strokeWidth={2.2} />}
                    </span>
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: accent }}
                    />
                    <span className="font-mono text-[11px] text-[#57534C] dark:text-[#A39E93] shrink-0">
                      {weekdays[task.day] ?? '—'} ·{' '}
                      {isDe ? hub?.germanName ?? task.subjectId : hub?.name ?? task.subjectId}
                    </span>
                    <span
                      className={`truncate ${
                        task.done
                          ? 'line-through text-[#57534C] dark:text-[#A39E93]'
                          : 'text-[#1C1B19] dark:text-[#F0EDE6]'
                      }`}
                    >
                      {task.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    aria-label="Remove task"
                    className="p-1 rounded-[4px] text-[#57534C] dark:text-[#A39E93] hover:text-[#C62828] dark:hover:text-[#E05252]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
