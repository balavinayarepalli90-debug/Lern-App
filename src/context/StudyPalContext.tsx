import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  STUDY_PAL_CALM_CHANGE_EVENT,
  STUDY_PAL_CALM_KEY,
  STUDY_PAL_CHANGE_EVENT,
  STUDY_PAL_STORAGE_KEY,
  persistCalmMode,
  persistStudyPal,
  readStoredCalmMode,
  readStoredStudyPal,
  type StudyPalId,
  type StudyPalPose,
} from '../lib/studyPal';

interface StudyPalContextValue {
  pal: StudyPalId;
  setPal: (next: StudyPalId) => void;
  calmMode: boolean;
  setCalmMode: (next: boolean) => void;
  reducedMotion: boolean;
}

const StudyPalContext = createContext<StudyPalContextValue>({
  pal: 'milo',
  setPal: () => {},
  calmMode: false,
  setCalmMode: () => {},
  reducedMotion: false,
});

function readReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    if (localStorage.getItem('zeno-motion-v1') === 'reduced') return true;
    if (document.documentElement.getAttribute('data-motion') === 'reduced') return true;
  } catch {
    /* ignore */
  }
  return false;
}

export function StudyPalProvider({ children }: { children: React.ReactNode }) {
  const [pal, setPalState] = useState<StudyPalId>(() => readStoredStudyPal());
  const [calmMode, setCalmModeState] = useState<boolean>(() => readStoredCalmMode());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => readReducedMotion());

  const setPal = useCallback((next: StudyPalId) => {
    setPalState(next);
    persistStudyPal(next);
  }, []);

  const setCalmMode = useCallback((next: boolean) => {
    setCalmModeState(next);
    persistCalmMode(next);
  }, []);

  useEffect(() => {
    const onCustomChange = (ev: Event) => {
      const detail = (ev as CustomEvent<{ pal?: StudyPalId }>).detail;
      if (detail?.pal === 'milo' || detail?.pal === 'sora') {
        setPalState(detail.pal);
      } else {
        setPalState(readStoredStudyPal());
      }
    };

    const onCalmChange = (ev: Event) => {
      const detail = (ev as CustomEvent<{ calm?: boolean }>).detail;
      if (typeof detail?.calm === 'boolean') {
        setCalmModeState(detail.calm);
      } else {
        setCalmModeState(readStoredCalmMode());
      }
    };

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STUDY_PAL_STORAGE_KEY) {
        setPalState(readStoredStudyPal());
      }
      if (ev.key === STUDY_PAL_CALM_KEY) {
        setCalmModeState(readStoredCalmMode());
      }
      if (ev.key === 'zeno-motion-v1') {
        setReducedMotion(readReducedMotion());
      }
    };

    window.addEventListener(STUDY_PAL_CHANGE_EVENT, onCustomChange);
    window.addEventListener(STUDY_PAL_CALM_CHANGE_EVENT, onCalmChange);
    window.addEventListener('storage', onStorage);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMqChange = () => setReducedMotion(readReducedMotion());
    mq.addEventListener('change', onMqChange);

    const mo = new MutationObserver(() => setReducedMotion(readReducedMotion()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });

    return () => {
      window.removeEventListener(STUDY_PAL_CHANGE_EVENT, onCustomChange);
      window.removeEventListener(STUDY_PAL_CALM_CHANGE_EVENT, onCalmChange);
      window.removeEventListener('storage', onStorage);
      mq.removeEventListener('change', onMqChange);
      mo.disconnect();
    };
  }, []);

  const value = useMemo(
    () => ({ pal, setPal, calmMode, setCalmMode, reducedMotion }),
    [pal, setPal, calmMode, setCalmMode, reducedMotion]
  );

  return <StudyPalContext.Provider value={value}>{children}</StudyPalContext.Provider>;
}

export function useStudyPal(): StudyPalContextValue {
  return useContext(StudyPalContext);
}

/**
 * Deterministic Study Pal finite state machine hook:
 * - Honors one-shot celebrating (1.6s) and waving (1.2s) auto-settle
 * - Enforces debounce on rapid state flips to prevent strobing
 * - Entering 'reading' immediately preempts any wave/celebration timer
 */
export function useStudyPalPose(
  desiredPose: StudyPalPose,
  restingPose: StudyPalPose = 'peeking'
): { pose: StudyPalPose; triggerOneShot: (oneShot: 'waving' | 'celebrating') => void } {
  const [pose, setPose] = useState<StudyPalPose>(desiredPose);
  const oneShotTimer = useRef<number | null>(null);
  const debounceTimer = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (oneShotTimer.current !== null) {
      window.clearTimeout(oneShotTimer.current);
      oneShotTimer.current = null;
    }
    if (debounceTimer.current !== null) {
      window.clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
  }, []);

  useEffect(() => {
    if (desiredPose === 'reading') {
      clearTimers();
      setPose('reading');
      return;
    }

    if (debounceTimer.current !== null) {
      window.clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = window.setTimeout(() => {
      debounceTimer.current = null;
      setPose(desiredPose);
      if (desiredPose === 'celebrating' || desiredPose === 'waving') {
        const dwell = desiredPose === 'celebrating' ? 1600 : 1200;
        if (oneShotTimer.current !== null) window.clearTimeout(oneShotTimer.current);
        oneShotTimer.current = window.setTimeout(() => {
          oneShotTimer.current = null;
          setPose(restingPose);
        }, dwell);
      }
    }, desiredPose === 'thinking' || desiredPose === 'grading' ? 120 : 220);

    return () => {
      if (debounceTimer.current !== null) {
        window.clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
      }
    };
  }, [desiredPose, restingPose, clearTimers]);

  useEffect(() => clearTimers, [clearTimers]);

  const triggerOneShot = useCallback(
    (oneShot: 'waving' | 'celebrating') => {
      if (desiredPose === 'reading') return;
      clearTimers();
      setPose(oneShot);
      const dwell = oneShot === 'celebrating' ? 1600 : 1200;
      oneShotTimer.current = window.setTimeout(() => {
        oneShotTimer.current = null;
        setPose(desiredPose === oneShot ? restingPose : desiredPose);
      }, dwell);
    },
    [desiredPose, restingPose, clearTimers]
  );

  return { pose, triggerOneShot };
}
