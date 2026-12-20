import { useEffect, useMemo, useState } from 'react';
import { BUNDESLAND_NAMES, subjectByCode } from '../../data/subjects';
import { SETUP_ITEMS, useTimetableStore } from '../../hooks/useTimetableStore';
import { downloadText, exportTimetableIcs } from '../../lib/icsExport';
import { exportBackup } from '../../lib/lhStorage';
import type { SubjectCode } from '../../types/chat';
import type { Bundesland, TimetableSlot, TimetableViewMode } from '../../types/timetable';
import { OcrImportModal } from './OcrImportModal';
import { QuickTaskSheet } from './QuickTaskSheet';
import { SetupStrip } from './SetupStrip';
import { SlotEditorModal } from './SlotEditorModal';
import { TaskDrawer } from './TaskDrawer';
import { TimetableGrid, type DayColumn } from './TimetableGrid';

function iso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function startOfWeekMonday(base: Date): Date {
  const date = new Date(base);
  const dow = date.getDay() === 0 ? 7 : date.getDay();
  date.setDate(date.getDate() - (dow - 1));
  date.setHours(12, 0, 0, 0);
  return date;
}

function buildDays(mode: TimetableViewMode, anchor: Date): DayColumn[] {
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  if (mode === 'weekday') {
    const monday = startOfWeekMonday(anchor);
    return [0, 1, 2, 3, 4].map((offset) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + offset);
      return { iso: iso(date), label: labels[offset]!, dateNum: date.getDate(), dayOfWeek: offset + 1, weekend: false };
    });
  }
  const count = mode === 'phone3' ? 3 : 5;
  return Array.from({ length: count }, (_, offset) => {
    const date = new Date(anchor);
    date.setDate(anchor.getDate() + offset);
    const dow = date.getDay() === 0 ? 7 : date.getDay();
    return {
      iso: iso(date),
      label: labels[dow - 1]!,
      dateNum: date.getDate(),
      dayOfWeek: dow,
      weekend: dow >= 6,
    };
  });
}

export function TimetableView({
  onOpenSubject,
}: {
  onOpenSubject: (code: SubjectCode, slot: TimetableSlot) => void;
}) {
  const store = useTimetableStore();
  const [mode, setMode] = useState<TimetableViewMode>('weekday');
  const [anchor, setAnchor] = useState(() => new Date());
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [taskSlot, setTaskSlot] = useState<TimetableSlot | null>(null);
  const [editor, setEditor] = useState<TimetableSlot | 'new' | null>(null);
  const [ocr, setOcr] = useState(false);
  const todayIso = iso(new Date());

  useEffect(() => {
    if (window.innerWidth <= 639) setMode('phone3');
  }, []);
  const days = useMemo(() => buildDays(mode, anchor), [anchor, mode]);
  const monthLabel = anchor.toLocaleString('en-GB', { month: 'long' });
  const done = SETUP_ITEMS.filter((item) => store.setup.completedIds.includes(item.id)).length;
  const tueFirst = store.slots.find((slot) => slot.dayOfWeek === 2);

  return (
    <div className="relative pb-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="text-sm">
          <span className="sr-only">Month</span>
          <select
            className="min-h-11 rounded border px-2"
            style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
            value={anchor.getMonth()}
            onChange={(event) => {
              const next = new Date(anchor);
              next.setMonth(Number(event.target.value));
              setAnchor(next);
            }}
          >
            {Array.from({ length: 12 }, (_, month) => (
              <option key={month} value={month}>
                {new Date(2026, month, 1).toLocaleString('en-GB', { month: 'long' })}
              </option>
            ))}
          </select>
        </label>
        <div className="flex rounded-full border p-1" style={{ borderColor: 'var(--hairline)' }}>
          {(
            [
              ['weekday', 'Mon–Fri'],
              ['rolling5', 'Rolling 5-Day'],
              ['phone3', '3-Day'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="min-h-11 rounded-full px-3 text-xs"
              style={mode === id ? { background: 'var(--ink)', color: 'var(--bg)' } : undefined}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="min-h-11 rounded border px-3 text-sm" style={{ borderColor: 'var(--hairline)' }} onClick={() => setCompact((value) => !value)}>
          {compact ? 'Detailed' : 'Compact'}
        </button>
        <div className="relative ml-auto">
          <button type="button" className="min-h-11 min-w-11" aria-label="Timetable settings" onClick={() => setMenu((value) => !value)}>
            ⋮
          </button>
          {menu && (
            <div className="absolute right-0 z-20 mt-1 w-52 rounded border p-1 text-sm" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
              <button
                type="button"
                className="min-h-11 w-full px-3 text-left"
                onClick={() => {
                  downloadText('lernheft-timetable.ics', exportTimetableIcs(store.slots, store.setup.bundesland), 'text/calendar');
                  setMenu(false);
                }}
              >
                Export .ics
              </button>
              <button
                type="button"
                className="min-h-11 w-full px-3 text-left"
                onClick={() => {
                  downloadText(
                    'lernheft-backup.json',
                    exportBackup({ slots: store.slots, tasks: store.tasks, setup: store.setup }),
                    'application/json',
                  );
                  setMenu(false);
                }}
              >
                JSON backup
              </button>
              <button type="button" className="min-h-11 w-full px-3 text-left" onClick={() => { setEditor('new'); setMenu(false); }}>
                Edit periods
              </button>
              <button type="button" className="min-h-11 w-full px-3 text-left" onClick={() => { setOcr(true); setMenu(false); }}>
                Import photo
              </button>
            </div>
          )}
        </div>
      </div>
      <p className="mb-2 text-xs" style={{ color: 'var(--secondary)' }}>
        {monthLabel} · {BUNDESLAND_NAMES[store.setup.bundesland]}
      </p>
      {!store.holdHintDismissed && tueFirst && (
        <div className="mb-2 flex items-center justify-between rounded border px-3 py-2 text-sm" style={{ background: 'var(--ink)', color: 'var(--bg)' }}>
          <p>Hold a class and let go to add a task</p>
          <button type="button" className="min-h-11 min-w-11" aria-label="Dismiss hint" onClick={store.dismissHint}>
            ×
          </button>
        </div>
      )}
      <TimetableGrid
        days={days}
        slots={store.slots}
        tasks={store.tasks}
        bundesland={store.setup.bundesland}
        compact={compact}
        todayIso={todayIso}
        onOpen={(slot) => onOpenSubject(slot.subject, slot)}
        onAddTask={setTaskSlot}
      />
      <div className="mt-3">
        {!store.setup.dismissed && (
          <SetupStrip
            done={done}
            total={7}
            onOpen={() => setSetupOpen(true)}
            onDismiss={() => store.persistSetup({ ...store.setup, dismissed: true })}
            onAdd={() => setTaskSlot(store.slots[0] ?? null)}
          />
        )}
        <TaskDrawer
          tasks={store.tasks}
          expanded={drawerOpen}
          onToggle={() => setDrawerOpen((value) => !value)}
          onAdd={() => setTaskSlot(store.slots[0] ?? null)}
          onToggleTask={store.toggleTask}
        />
      </div>
      {setupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button type="button" className="absolute inset-0 bg-black/30" aria-label="Close setup" onClick={() => setSetupOpen(false)} />
          <div className="relative w-full max-w-md rounded-[8px] border p-4" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
            <h2 className="font-brand text-lg">Finish your schedule</h2>
            <label className="mt-3 block text-sm">
              Bundesland
              <select
                className="mt-1 min-h-11 w-full rounded border px-2"
                value={store.setup.bundesland}
                onChange={(event) => store.setBundesland(event.target.value as Bundesland)}
              >
                {Object.entries(BUNDESLAND_NAMES).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <ul className="mt-3 space-y-1">
              {SETUP_ITEMS.map((item) => (
                <li key={item.id}>
                  <label className="flex min-h-11 items-center gap-2 text-sm">
                    <input type="checkbox" checked={store.setup.completedIds.includes(item.id)} onChange={() => store.markSetup(item.id)} />
                    {item.label}
                  </label>
                </li>
              ))}
            </ul>
            <button type="button" className="mt-3 min-h-11 px-3 text-sm" onClick={() => setSetupOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
      {taskSlot && (
        <QuickTaskSheet
          subject={taskSlot.subject}
          slotId={taskSlot.id}
          onClose={() => setTaskSlot(null)}
          onSave={(title, dueDate) => {
            store.addTask({
              id: `task-${Date.now()}`,
              subject: taskSlot.subject,
              slotId: taskSlot.id,
              title,
              dueDate,
              done: false,
              createdAt: new Date().toISOString(),
            });
            setTaskSlot(null);
          }}
        />
      )}
      {editor && (
        <SlotEditorModal
          slot={editor === 'new' ? undefined : editor}
          onClose={() => setEditor(null)}
          onSave={(slot) => {
            const exists = store.slots.some((item) => item.id === slot.id);
            store.persistSlots(exists ? store.slots.map((item) => (item.id === slot.id ? slot : item)) : [...store.slots, slot]);
            store.markSetup('rooms');
            store.markSetup('teachers');
            if (slot.splitGroupId) store.markSetup('splits');
            setEditor(null);
          }}
        />
      )}
      {ocr && (
        <OcrImportModal
          onClose={() => setOcr(false)}
          onConfirm={(slots) => {
            store.persistSlots(slots);
            setOcr(false);
          }}
        />
      )}
      <p className="sr-only">{subjectByCode('Ma').name}</p>
    </div>
  );
}
