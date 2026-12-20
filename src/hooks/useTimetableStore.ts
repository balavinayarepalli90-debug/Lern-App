import { useCallback, useMemo, useState } from 'react';
import { DEMO_SLOTS, DEMO_TASKS } from '../data/demoFixtures';
import { LH_KEYS, readVersioned, writeVersioned } from '../lib/lhStorage';
import type { Bundesland, ClassTask, TimetableSetup, TimetableSlot } from '../types/timetable';

const DEFAULT_SETUP: TimetableSetup = {
  completedIds: ['slots'],
  bundesland: 'BE',
  dismissed: false,
};

export const SETUP_ITEMS = [
  { id: 'bundesland', label: 'Select German Bundesland' },
  { id: 'slots', label: 'Add Mon–Fri core lessons' },
  { id: 'bells', label: 'Confirm period bell times' },
  { id: 'rooms', label: 'Verify room numbers' },
  { id: 'teachers', label: 'Assign neutral teacher codes' },
  { id: 'splits', label: 'Mark split/elective cohorts' },
  { id: 'source', label: 'Link at least 1 Subject Hub or source' },
] as const;

export function useTimetableStore() {
  const [slots, setSlots] = useState<TimetableSlot[]>(() => readVersioned(LH_KEYS.slots, DEMO_SLOTS));
  const [tasks, setTasks] = useState<ClassTask[]>(() => readVersioned(LH_KEYS.tasks, DEMO_TASKS));
  const [setup, setSetup] = useState<TimetableSetup>(() => readVersioned(LH_KEYS.setup, DEFAULT_SETUP));
  const [holdHintDismissed, setHoldHintDismissed] = useState(() => readVersioned(LH_KEYS.holdHint, false));

  const persistSlots = useCallback((next: TimetableSlot[]) => {
    setSlots(next);
    writeVersioned(LH_KEYS.slots, next);
  }, []);

  const persistTasks = useCallback((next: ClassTask[]) => {
    setTasks(next);
    writeVersioned(LH_KEYS.tasks, next);
  }, []);

  const persistSetup = useCallback((next: TimetableSetup) => {
    setSetup(next);
    writeVersioned(LH_KEYS.setup, next);
  }, []);

  const addTask = useCallback(
    (task: ClassTask) => {
      persistTasks([...tasks, task]);
      if (!holdHintDismissed) {
        setHoldHintDismissed(true);
        writeVersioned(LH_KEYS.holdHint, true);
      }
    },
    [holdHintDismissed, persistTasks, tasks],
  );

  const toggleTask = useCallback(
    (id: string) => {
      persistTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
    },
    [persistTasks, tasks],
  );

  const dismissHint = useCallback(() => {
    setHoldHintDismissed(true);
    writeVersioned(LH_KEYS.holdHint, true);
  }, []);

  const markSetup = useCallback(
    (id: string) => {
      if (setup.completedIds.includes(id)) return;
      persistSetup({ ...setup, completedIds: [...setup.completedIds, id] });
    },
    [persistSetup, setup],
  );

  const setBundesland = useCallback(
    (bundesland: Bundesland) => {
      persistSetup({
        ...setup,
        bundesland,
        completedIds: setup.completedIds.includes('bundesland') ? setup.completedIds : [...setup.completedIds, 'bundesland'],
      });
    },
    [persistSetup, setup],
  );

  const openTasks = useMemo(() => tasks.filter((task) => !task.done), [tasks]);

  return {
    slots,
    tasks,
    openTasks,
    setup,
    holdHintDismissed,
    persistSlots,
    persistTasks,
    persistSetup,
    addTask,
    toggleTask,
    dismissHint,
    markSetup,
    setBundesland,
  };
}
