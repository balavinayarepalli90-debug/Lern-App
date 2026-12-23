import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LanguageMode, SubjectHub } from '../types/study';
import {
  WB_COPY,
  getLessonsForSubject,
  type WhiteboardLesson,
  type WhiteboardLessonStep,
} from '../lib/whiteboardLessons';
import { PencilCanvas } from './PencilCanvas';

export type { WhiteboardLesson, WhiteboardLessonStep };

type PlaybackState = 'idle' | 'playing' | 'paused';

interface WhiteboardViewProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  boardResetVersion?: number;
  customLesson?: WhiteboardLesson | null;
  onExit?: () => void;
}

const STEP_DURATION_MS = 3200;

function useIsPhoneViewport(): boolean {
  const [isPhone, setIsPhone] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(max-width: 639px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsPhone(e.matches);
    setIsPhone(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isPhone;
}

export const WhiteboardView: React.FC<WhiteboardViewProps> = ({
  subject,
  languageMode,
  boardResetVersion = 0,
  customLesson = null,
}) => {
  const isDe = languageMode === 'de_only';
  const copy = isDe ? WB_COPY.de : WB_COPY.en;
  const isPhone = useIsPhoneViewport();

  const lessons = useMemo<WhiteboardLesson[]>(() => {
    const base = getLessonsForSubject(subject, isDe);
    return customLesson ? [...base, customLesson] : base;
  }, [subject, isDe, customLesson]);

  const [topicId, setTopicId] = useState<string>(() => lessons[0]?.id ?? `subject-${subject.id}`);
  // Non-blank first frame: step 1 visible immediately without auto-playing voice
  const [curStep, setCurStep] = useState<number>(1);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [replayKey, setReplayKey] = useState<number>(0);
  const [voiceOn, setVoiceOn] = useState<boolean>(true);
  const [speakBadge, setSpeakBadge] = useState<string>(() => copy.audioReady);
  const [drawClearVersion, setDrawClearVersion] = useState(0);

  const stepTimerRef = useRef<number | null>(null);
  const runTokenRef = useRef<number>(0);
  const speechTokenRef = useRef<number>(0);

  const activeLesson = useMemo<WhiteboardLesson>(
    () => lessons.find((l) => l.id === topicId) ?? lessons[0],
    [lessons, topicId]
  );

  const clearStepTimer = useCallback(() => {
    if (stepTimerRef.current !== null) {
      window.clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    speechTokenRef.current += 1;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore synthesis errors
    }
  }, []);

  const stopPlaybackCompletely = useCallback(() => {
    runTokenRef.current += 1;
    clearStepTimer();
    stopSpeech();
  }, [clearStepTimer, stopSpeech]);

  const speakLine = useCallback(
    (text: string, enabled: boolean, langIsDe: boolean) => {
      const c = langIsDe ? WB_COPY.de : WB_COPY.en;
      const token = ++speechTokenRef.current;
      if (!enabled) {
        setSpeakBadge(c.muted);
        return;
      }
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = langIsDe ? 'de-DE' : 'en-US';
          utterance.rate = 0.98;
          utterance.pitch = 1.0;
          utterance.onstart = () => {
            if (token === speechTokenRef.current) setSpeakBadge(c.speaking);
          };
          utterance.onend = () => {
            if (token === speechTokenRef.current) setSpeakBadge(c.audioReady);
          };
          utterance.onerror = (evt) => {
            if (token !== speechTokenRef.current) return;
            if (evt.error === 'canceled' || evt.error === 'interrupted') return;
            setSpeakBadge(c.textOnly);
          };
          window.speechSynthesis.speak(utterance);
        } else {
          setSpeakBadge(c.textOnly);
        }
      } catch {
        setSpeakBadge(c.textOnly);
      }
    },
    []
  );

  // Sync idle/muted badge when switching DE <-> EN
  useEffect(() => {
    if (playbackState === 'paused') {
      setSpeakBadge(copy.paused);
    } else if (!voiceOn) {
      setSpeakBadge(copy.muted);
    } else {
      setSpeakBadge(copy.audioReady);
    }
  }, [isDe, copy.paused, copy.muted, copy.audioReady, playbackState, voiceOn]);

  // Subject isolation & New Chat reset: swap cleanly to active subject's first board on step 1
  const prevSubjectIdRef = useRef<string>(subject.id);
  const prevResetVersionRef = useRef<number>(boardResetVersion);
  useEffect(() => {
    if (
      prevSubjectIdRef.current !== subject.id ||
      prevResetVersionRef.current !== boardResetVersion
    ) {
      prevSubjectIdRef.current = subject.id;
      prevResetVersionRef.current = boardResetVersion;
      stopPlaybackCompletely();
      const firstLesson = getLessonsForSubject(subject, isDe)[0];
      setTopicId(firstLesson.id);
      setCurStep(1);
      setPlaybackState('idle');
      setReplayKey((k) => k + 1);
      setSpeakBadge(voiceOn ? copy.audioReady : copy.muted);
    }
  }, [subject, isDe, boardResetVersion, stopPlaybackCompletely, voiceOn, copy.audioReady, copy.muted]);

  // Ensure topicId always stays inside active subject's lessons
  useEffect(() => {
    if (!lessons.some((l) => l.id === topicId)) {
      stopPlaybackCompletely();
      setTopicId(lessons[0].id);
      setCurStep(1);
      setPlaybackState('idle');
      setReplayKey((k) => k + 1);
    }
  }, [lessons, topicId, stopPlaybackCompletely]);

  const scheduleFromStep = useCallback(
    (startStep: number, lesson: WhiteboardLesson, runToken: number) => {
      const total = lesson.steps.length;
      const stepInfo = lesson.steps[startStep - 1];
      if (!stepInfo || runToken !== runTokenRef.current) return;

      setCurStep(startStep);
      speakLine(stepInfo.text, voiceOn, isDe);

      if (startStep < total) {
        stepTimerRef.current = window.setTimeout(() => {
          if (runToken !== runTokenRef.current) return;
          scheduleFromStep(startStep + 1, lesson, runToken);
        }, STEP_DURATION_MS);
      } else {
        stepTimerRef.current = window.setTimeout(() => {
          if (runToken !== runTokenRef.current) return;
          setPlaybackState('idle');
        }, STEP_DURATION_MS);
      }
    },
    [speakLine, voiceOn, isDe]
  );

  const handlePlayFromStart = useCallback(() => {
    stopPlaybackCompletely();
    const token = runTokenRef.current;
    setPlaybackState('playing');
    setReplayKey((k) => k + 1);
    setCurStep(1);
    scheduleFromStep(1, activeLesson, token);
  }, [stopPlaybackCompletely, scheduleFromStep, activeLesson]);

  const handlePause = useCallback(() => {
    stopPlaybackCompletely();
    setPlaybackState('paused');
    setSpeakBadge(copy.paused);
  }, [stopPlaybackCompletely, copy.paused]);

  const handleResume = useCallback(() => {
    stopPlaybackCompletely();
    const token = runTokenRef.current;
    const total = activeLesson.steps.length;
    const nextStep = curStep < total ? curStep + 1 : 1;
    setPlaybackState('playing');
    if (nextStep === 1) {
      setReplayKey((k) => k + 1);
    }
    scheduleFromStep(nextStep, activeLesson, token);
  }, [stopPlaybackCompletely, activeLesson, curStep, scheduleFromStep]);

  const handleReset = useCallback(() => {
    stopPlaybackCompletely();
    setPlaybackState('idle');
    setCurStep(1);
    setDrawClearVersion((n) => n + 1);
    setReplayKey((k) => k + 1);
    setSpeakBadge(voiceOn ? copy.audioReady : copy.muted);
  }, [stopPlaybackCompletely, voiceOn, copy.audioReady, copy.muted]);

  const handleSelectStep = useCallback(
    (stepNum: number) => {
      stopPlaybackCompletely();
      setPlaybackState('idle');
      setCurStep(stepNum);
      const info = activeLesson.steps[stepNum - 1];
      if (info) {
        speakLine(info.text, voiceOn, isDe);
      }
    },
    [stopPlaybackCompletely, activeLesson, speakLine, voiceOn, isDe]
  );

  // Persist last viewed topic per subject safely
  useEffect(() => {
    try {
      localStorage.setItem(
        `lernheft_whiteboard_last_${subject.id}`,
        JSON.stringify({ topicId: activeLesson.id, curStep, updatedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage errors
    }
  }, [activeLesson.id, curStep, subject.id]);

  // Cleanup timers and speech on unmount
  useEffect(() => {
    return () => {
      stopPlaybackCompletely();
    };
  }, [stopPlaybackCompletely]);

  const currentStepInfo = activeLesson.steps[curStep - 1] ?? activeLesson.steps[0];
  const layout = isPhone ? 'portrait' : 'landscape';
  const viewBox = isPhone ? '0 0 320 560' : '0 0 680 300';

  const primaryButtonLabel =
    playbackState === 'playing'
      ? copy.pause
      : playbackState === 'paused'
        ? copy.resume
        : copy.play;

  const handlePrimaryAction = () => {
    if (playbackState === 'playing') {
      handlePause();
    } else if (playbackState === 'paused') {
      handleResume();
    } else {
      handlePlayFromStart();
    }
  };

  return (
    <section aria-label={copy.sectionAria} className="animate-page-enter min-w-0">
      <div className="flex justify-between items-end flex-wrap gap-3 mb-4">
        <div className="min-w-0">
          <div className="eyebrow">{copy.eyebrow}</div>
          <h2 className="page-h" style={{ margin: 0 }}>
            {copy.heading}
          </h2>
        </div>

        <div className="chip-row" role="group" aria-label={copy.topicGroupAria}>
          {lessons.map((lesson) => (
            <button
              key={lesson.id}
              type="button"
              onClick={() => {
                stopPlaybackCompletely();
                setTopicId(lesson.id);
                setCurStep(1);
                setPlaybackState('idle');
                setReplayKey((k) => k + 1);
                setSpeakBadge(voiceOn ? copy.audioReady : copy.muted);
              }}
              aria-pressed={lesson.id === activeLesson.id}
              className={`lh-chip min-h-[44px] sm:min-h-[36px] ${lesson.id === activeLesson.id ? 'active' : ''}`}
            >
              {lesson.title}
            </button>
          ))}
        </div>
      </div>

      <div className="wb-stage-card min-w-0">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handlePrimaryAction}
              aria-pressed={playbackState === 'playing'}
              className="lh-btn red sm min-h-[44px] min-w-[44px]"
            >
              {primaryButtonLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                const total = activeLesson.steps.length;
                handleSelectStep(curStep >= total ? 1 : curStep + 1);
              }}
              className="lh-btn sm min-h-[44px] min-w-[44px]"
            >
              {copy.next}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="lh-btn sm min-h-[44px] min-w-[44px]"
            >
              {copy.reset}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (!next) stopSpeech();
              setSpeakBadge(
                playbackState === 'paused'
                  ? copy.paused
                  : next
                    ? copy.audioReady
                    : copy.muted
              );
            }}
            aria-pressed={voiceOn}
            className="lh-btn sm min-h-[44px] min-w-[44px]"
          >
            {voiceOn ? copy.voiceOn : copy.voiceOff}
          </button>
        </div>

        <div className="wb-paper">
          <svg
            key={`${activeLesson.id}-${layout}-${replayKey}`}
            viewBox={viewBox}
            className="w-full h-auto block max-w-full"
            role="img"
            aria-label={`${copy.boardAriaPrefix}: ${activeLesson.title}`}
          >
            {activeLesson.renderSvg(curStep, subject, layout)}
          </svg>
          <div className="mt-3 no-print">
            <PencilCanvas
              height={160}
              defaultColor="#292524"
              backgroundStyle="transparent"
              placeholderLabel={isDe ? 'Freihand auf dem Board' : 'Freehand on the board'}
              testId="whiteboard-pencil"
              clearVersion={drawClearVersion}
            />
          </div>
        </div>

        <div className="wb-caption-box">
          <div className="flex-1 min-w-[180px]">
            <div
              className="text-[11px] font-bold uppercase tracking-[0.06em]"
              style={{ color: 'var(--accent-primary-ink)' }}
            >
              {currentStepInfo ? currentStepInfo.label : `${copy.readyPrefix} · ${activeLesson.title}`}
            </div>
            <div className="text-[15px] font-medium" style={{ color: 'var(--ink)' }}>
              {currentStepInfo?.text}
            </div>
          </div>
          <span className={`lh-badge ${voiceOn && playbackState !== 'paused' ? 'sage' : ''}`}>
            {speakBadge}
          </span>
        </div>

        <div className="wb-step-strip" role="group" aria-label={copy.stepsGroupAria}>
          {activeLesson.steps.map((st, idx) => (
            <button
              key={st.label}
              type="button"
              onClick={() => handleSelectStep(idx + 1)}
              aria-pressed={curStep === idx + 1}
              className={`wb-step-pill min-h-[44px] ${curStep === idx + 1 ? 'active' : ''}`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
