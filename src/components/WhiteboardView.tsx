import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LanguageMode, SubjectHub } from '../types/study';

export interface WhiteboardLessonStep {
  label: string;
  text: string;
}

export interface WhiteboardLesson {
  id: string;
  title: string;
  steps: WhiteboardLessonStep[];
  renderSvg: (curStep: number, subject: SubjectHub) => React.ReactNode;
}

interface WhiteboardViewProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  autoPlayTrigger?: number;
  customLesson?: WhiteboardLesson | null;
  onExit?: () => void;
}

const BUILTIN_LESSONS: WhiteboardLesson[] = [
  {
    id: 'photo',
    title: 'Photosynthesis',
    steps: [
      {
        label: '1. Sunlight',
        text: 'Step one: I draw the sun. Sunlight brings the energy that starts photosynthesis.',
      },
      {
        label: '2. Water & CO₂',
        text: 'Step two: I add water from the roots and carbon dioxide from the air.',
      },
      {
        label: '3. Chloroplast',
        text: 'Step three: I sketch the leaf and its chloroplast — the tiny green kitchen where chlorophyll traps light.',
      },
      {
        label: '4. Glucose & O₂',
        text: 'Step four: Out comes glucose sugar for the plant to grow, plus fresh oxygen for us to breathe.',
      },
    ],
    renderSvg: (curStep) => (
      <>
        <path
          className={`wb-stroke ${curStep >= 1 ? 'drawn' : ''}`}
          d="M58 62 C55 34 102 31 106 60 C109 88 61 90 58 62 Z"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <g className={`wb-lbl ${curStep >= 1 ? 'drawn' : ''}`}>
          <path
            d="M82 21 L82 30 M116 61 L126 61 M82 95 L82 104 M40 61 L49 61 M106 38 L113 31"
            stroke="var(--red)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <text
            x="82"
            y="65"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="12.5"
            fill="var(--ink)"
          >
            Light
          </text>
          <text
            x="82"
            y="122"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
            fontSize="10.5"
            fill="var(--muted)"
          >
            1. sun
          </text>
        </g>
        <path
          className={`wb-stroke ${curStep >= 1 ? 'drawn' : ''}`}
          d="M122 72 Q178 82 238 112"
          fill="none"
          stroke="var(--red)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        <g className={`wb-lbl ${curStep >= 2 ? 'drawn' : ''}`}>
          <text
            x="38"
            y="176"
            fontFamily="Georgia, serif"
            fontSize="15"
            fontWeight="700"
            fill="var(--ink)"
          >
            6 H₂O + 6 CO₂
          </text>
          <path d="M36 184 Q88 186 142 183" fill="none" stroke="var(--ink)" strokeWidth="1.6" />
          <text
            x="38"
            y="201"
            fontFamily="ui-monospace, monospace"
            fontSize="10.5"
            fill="var(--muted)"
          >
            2. water + air
          </text>
        </g>
        <path
          className={`wb-stroke ${curStep >= 2 ? 'drawn' : ''}`}
          d="M150 174 Q194 166 238 144"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        <path
          className={`wb-stroke ${curStep >= 3 ? 'drawn' : ''}`}
          d="M248 130 C272 58 398 48 432 126 C394 198 278 206 248 130 Z M262 129 C308 126 364 128 418 127"
          fill="none"
          stroke="var(--sage)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <g className={`wb-lbl ${curStep >= 3 ? 'drawn' : ''}`}>
          <text
            x="340"
            y="114"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="14"
            fontWeight="700"
            fill="var(--sage)"
          >
            chloroplast
          </text>
          <text
            x="340"
            y="148"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
            fontSize="10.5"
            fill="var(--muted)"
          >
            3. chlorophyll traps light
          </text>
        </g>

        <path
          className={`wb-stroke ${curStep >= 4 ? 'drawn' : ''}`}
          d="M442 126 Q476 123 506 126 M496 119 L508 126 L497 134"
          fill="none"
          stroke="var(--red)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <g className={`wb-lbl ${curStep >= 4 ? 'drawn' : ''}`}>
          <text
            x="520"
            y="108"
            fontFamily="Georgia, serif"
            fontSize="15"
            fontWeight="700"
            fill="var(--red)"
          >
            C₆H₁₂O₆
          </text>
          <text
            x="520"
            y="124"
            fontFamily="ui-monospace, monospace"
            fontSize="10.5"
            fill="var(--muted)"
          >
            glucose (sugar)
          </text>
          <text
            x="520"
            y="156"
            fontFamily="Georgia, serif"
            fontSize="15"
            fontWeight="700"
            fill="var(--sage)"
          >
            + 6 O₂
          </text>
          <text
            x="520"
            y="172"
            fontFamily="ui-monospace, monospace"
            fontSize="10.5"
            fill="var(--muted)"
          >
            4. oxygen released
          </text>
        </g>
      </>
    ),
  },
  {
    id: 'force',
    title: 'Forces (F = m · a)',
    steps: [
      {
        label: '1. Surface',
        text: 'Step one: I draw a flat floor where our box can slide.',
      },
      {
        label: '2. Mass (m)',
        text: 'Step two: I sketch a box with a mass of two kilograms.',
      },
      {
        label: '3. Push Force (F)',
        text: 'Step three: I draw a red push arrow of six Newtons from the left.',
      },
      {
        label: '4. Acceleration (a)',
        text: 'Step four: Dividing six Newtons by two kilograms gives an acceleration of three meters per second squared.',
      },
    ],
    renderSvg: (curStep) => (
      <>
        <g className={`wb-lbl ${curStep >= 1 ? 'drawn' : ''}`}>
          <line x1="60" y1="190" x2="640" y2="190" stroke="var(--muted)" strokeWidth="2.5" />
          <text x="350" y="214" textAnchor="middle" fontSize="12" fill="var(--muted)">
            1. Smooth floor surface
          </text>
        </g>
        <path
          className={`wb-stroke ${curStep >= 2 ? 'drawn' : ''}`}
          d="M240 100 L350 100 L350 188 L240 188 Z"
          fill="var(--slate-soft)"
          stroke="var(--slate)"
          strokeWidth="3"
        />
        <g className={`wb-lbl ${curStep >= 2 ? 'drawn' : ''}`}>
          <text x="295" y="142" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--slate)">
            Mass (m)
          </text>
          <text x="295" y="160" textAnchor="middle" fontSize="12" fill="var(--slate)">
            2 kg
          </text>
        </g>
        <path
          className={`wb-stroke ${curStep >= 3 ? 'drawn' : ''}`}
          d="M120 144 L230 144"
          fill="none"
          stroke="var(--red)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g className={`wb-lbl ${curStep >= 3 ? 'drawn' : ''}`}>
          <polygon points="236,144 218,134 218,154" fill="var(--red)" />
          <text x="172" y="128" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--red)">
            Force (F = 6 N)
          </text>
        </g>
        <path
          className={`wb-stroke ${curStep >= 4 ? 'drawn' : ''}`}
          d="M366 144 L510 144"
          fill="none"
          stroke="var(--sage)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="8 6"
        />
        <g className={`wb-lbl ${curStep >= 4 ? 'drawn' : ''}`}>
          <polygon points="518,144 500,134 500,154" fill="var(--sage)" />
          <text x="444" y="126" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--sage)">
            a = 3 m/s²
          </text>
          <text x="580" y="148" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">
            F = m · a
          </text>
        </g>
      </>
    ),
  },
];

function buildSubjectLesson(subject: SubjectHub): WhiteboardLesson {
  const formula = subject.sources[0]?.pages[0]?.formulas?.[0] || 'Core rule + exact units';
  const term = subject.flashcards[0]?.fachbegriffe?.[0] || subject.unitName;
  const trap = subject.trapAlerts[0]?.counterMoveEn || 'Check units and write one full Antwortsatz.';
  return {
    id: `subject-${subject.id}`,
    title: `${subject.name} Notes`,
    steps: [
      {
        label: '1. Given & Goal',
        text: `Step one: Write what is given and wanted for ${subject.name} (${subject.unitName}).`,
      },
      {
        label: '2. Core Rule',
        text: `Step two: Note the grounded formula or rule: ${formula}.`,
      },
      {
        label: '3. Key Term',
        text: `Step three: Anchor the explanation with the class term ${term}.`,
      },
      {
        label: '4. Exam Check',
        text: `Step four: Avoid losing half points. ${trap}`,
      },
    ],
    renderSvg: (curStep) => (
      <>
        <path
          className={`wb-stroke ${curStep >= 1 ? 'drawn' : ''}`}
          d="M40 76 L210 76 L210 156 L40 156 Z"
          fill="var(--paper)"
          stroke="var(--ink)"
          strokeWidth="2.2"
        />
        <g className={`wb-lbl ${curStep >= 1 ? 'drawn' : ''}`}>
          <text x="125" y="108" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13.5" fontWeight="700" fill="var(--ink)">
            1. Given / Goal
          </text>
          <text x="125" y="130" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="10.5" fill="var(--muted)">
            {subject.name.slice(0, 18)}
          </text>
        </g>

        <path
          className={`wb-stroke ${curStep >= 2 ? 'drawn' : ''}`}
          d="M214 116 L252 116 M258 76 L438 76 L438 156 L258 156 Z"
          fill="var(--paper)"
          stroke="var(--slate)"
          strokeWidth="2.4"
        />
        <g className={`wb-lbl ${curStep >= 2 ? 'drawn' : ''}`}>
          <text x="348" y="108" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13.5" fontWeight="700" fill="var(--slate)">
            2. Core Formula
          </text>
          <text x="348" y="130" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="10.5" fill="var(--ink)">
            {formula.slice(0, 24)}
          </text>
        </g>

        <path
          className={`wb-stroke ${curStep >= 3 ? 'drawn' : ''}`}
          d="M442 116 L478 116 M484 76 L660 76 L660 156 L484 156 Z"
          fill="var(--sage-soft)"
          stroke="var(--sage)"
          strokeWidth="2.4"
        />
        <g className={`wb-lbl ${curStep >= 3 ? 'drawn' : ''}`}>
          <text x="572" y="108" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13.5" fontWeight="700" fill="var(--sage)">
            3. Key Term
          </text>
          <text x="572" y="130" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="10.5" fill="var(--ink)">
            {term.slice(0, 20)}
          </text>
        </g>

        <path
          className={`wb-stroke ${curStep >= 4 ? 'drawn' : ''}`}
          d="M120 186 L580 186 L580 232 L120 232 Z"
          fill="var(--red-soft)"
          stroke="var(--red)"
          strokeWidth="2"
        />
        <g className={`wb-lbl ${curStep >= 4 ? 'drawn' : ''}`}>
          <text x="350" y="214" textAnchor="middle" fontFamily="Georgia, serif" fontSize="12.5" fontWeight="700" fill="var(--red)">
            4. {trap.slice(0, 56)}
          </text>
        </g>
      </>
    ),
  };
}

export const WhiteboardView: React.FC<WhiteboardViewProps> = ({
  subject,
  autoPlayTrigger = 0,
  customLesson = null,
}) => {
  const lessons = useMemo<WhiteboardLesson[]>(() => {
    const list = [...BUILTIN_LESSONS, buildSubjectLesson(subject)];
    if (customLesson) list.push(customLesson);
    return list;
  }, [subject, customLesson]);

  const [topicId, setTopicId] = useState<string>('photo');
  const [curStep, setCurStep] = useState<number>(0);
  const [voiceOn, setVoiceOn] = useState<boolean>(true);
  const [speakBadge, setSpeakBadge] = useState<string>('Audio Ready');
  const timersRef = useRef<number[]>([]);
  const speechTokenRef = useRef<number>(0);

  const activeLesson = lessons.find((l) => l.id === topicId) ?? lessons[0];

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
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

  const speakLine = useCallback(
    (text: string, enabled: boolean) => {
      const token = ++speechTokenRef.current;
      if (!enabled) {
        setSpeakBadge('Muted');
        return;
      }
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 0.98;
          utterance.pitch = 1.0;
          utterance.onstart = () => {
            if (token === speechTokenRef.current) setSpeakBadge('Speaking...');
          };
          utterance.onend = () => {
            if (token === speechTokenRef.current) setSpeakBadge('Audio Ready');
          };
          utterance.onerror = (evt) => {
            if (token !== speechTokenRef.current) return;
            if (evt.error === 'canceled' || evt.error === 'interrupted') return;
            setSpeakBadge('Text only');
          };
          window.speechSynthesis.speak(utterance);
        } else {
          setSpeakBadge('Text only');
        }
      } catch {
        setSpeakBadge('Text only');
      }
    },
    []
  );

  const resetBoard = useCallback(() => {
    clearTimers();
    stopSpeech();
    setCurStep(0);
    setSpeakBadge(voiceOn ? 'Audio Ready' : 'Muted');
  }, [clearTimers, stopSpeech, voiceOn]);

  const showStep = useCallback(
    (stepNum: number, lesson: WhiteboardLesson = activeLesson) => {
      setCurStep(stepNum);
      const info = lesson.steps[stepNum - 1];
      if (info) {
        speakLine(info.text, voiceOn);
      }
    },
    [activeLesson, speakLine, voiceOn]
  );

  const playFull = useCallback(
    (lesson: WhiteboardLesson = activeLesson) => {
      clearTimers();
      stopSpeech();
      setCurStep(0);
      lesson.steps.forEach((step, idx) => {
        const timerId = window.setTimeout(() => {
          setCurStep(idx + 1);
          speakLine(step.text, voiceOn);
        }, idx * 3200 + (idx === 0 ? 60 : 0));
        timersRef.current.push(timerId);
      });
    },
    [activeLesson, clearTimers, stopSpeech, speakLine, voiceOn]
  );

  // Trigger autoplay when launched from Home "Draw on Whiteboard"
  const lastTriggerRef = useRef<number>(0);
  useEffect(() => {
    if (autoPlayTrigger > 0 && autoPlayTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = autoPlayTrigger;
      const photoLesson = BUILTIN_LESSONS[0];
      setTopicId(photoLesson.id);
      const id = window.setTimeout(() => playFull(photoLesson), 180);
      timersRef.current.push(id);
    }
  }, [autoPlayTrigger, playFull]);

  // Save last viewed whiteboard step safely
  useEffect(() => {
    try {
      localStorage.setItem(
        `lernheft_whiteboard_last_${subject.id}`,
        JSON.stringify({ topicId, curStep, updatedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage errors
    }
  }, [topicId, curStep, subject.id]);

  // Cleanup timers and speech on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      stopSpeech();
    };
  }, [clearTimers, stopSpeech]);

  const currentStepInfo = curStep > 0 ? activeLesson.steps[curStep - 1] : null;

  return (
    <section aria-label="Animated Paper Whiteboard" className="animate-page-enter">
      <div className="flex justify-between items-end flex-wrap gap-3 mb-4">
        <div>
          <div className="eyebrow">Animated Paper Whiteboard · With Live Voice</div>
          <h2 className="page-h" style={{ margin: 0 }}>
            Watch, read, and listen step by step.
          </h2>
        </div>

        <div className="chip-row" role="group" aria-label="Whiteboard topic switcher">
          {lessons.map((lesson) => (
            <button
              key={lesson.id}
              type="button"
              onClick={() => {
                clearTimers();
                stopSpeech();
                setTopicId(lesson.id);
                setCurStep(0);
                setSpeakBadge(voiceOn ? 'Audio Ready' : 'Muted');
              }}
              aria-pressed={lesson.id === activeLesson.id}
              className={`lh-chip ${lesson.id === activeLesson.id ? 'active' : ''}`}
            >
              {lesson.title}
            </button>
          ))}
        </div>
      </div>

      <div className="wb-stage-card">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => playFull(activeLesson)} className="lh-btn red sm">
              Play &amp; Explain
            </button>
            <button
              type="button"
              onClick={() => {
                clearTimers();
                const total = activeLesson.steps.length;
                showStep(curStep >= total ? 1 : curStep + 1);
              }}
              className="lh-btn sm"
            >
              Next Step
            </button>
            <button type="button" onClick={resetBoard} className="lh-btn sm">
              Reset Board
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (!next) stopSpeech();
              setSpeakBadge(next ? 'Audio Ready' : 'Muted');
            }}
            aria-pressed={voiceOn}
            className="lh-btn sm"
          >
            Voice: {voiceOn ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="wb-paper">
          <svg
            key={activeLesson.id}
            viewBox="0 0 700 260"
            className="w-full h-auto block"
            role="img"
            aria-label={`Narrated teaching whiteboard: ${activeLesson.title}`}
          >
            {activeLesson.renderSvg(curStep, subject)}
          </svg>
        </div>

        <div className="wb-caption-box">
          <div className="flex-1 min-w-[200px]">
            <div
              className="text-[11px] font-bold uppercase tracking-[0.06em]"
              style={{ color: 'var(--red)' }}
            >
              {currentStepInfo ? currentStepInfo.label : `Ready · ${activeLesson.title}`}
            </div>
            <div className="text-[15px] font-medium" style={{ color: 'var(--ink)' }}>
              {currentStepInfo ? (
                currentStepInfo.text
              ) : (
                <>
                  Press <strong>Play &amp; Explain</strong> to watch the board draw each step, write
                  labels, and read the explanation aloud.
                </>
              )}
            </div>
          </div>
          <span className={`lh-badge ${voiceOn ? 'sage' : ''}`}>{speakBadge}</span>
        </div>

        <div className="wb-step-strip" role="group" aria-label="Whiteboard steps">
          {activeLesson.steps.map((st, idx) => (
            <button
              key={st.label}
              type="button"
              onClick={() => {
                clearTimers();
                showStep(idx + 1);
              }}
              aria-pressed={curStep === idx + 1}
              className={`wb-step-pill ${curStep === idx + 1 ? 'active' : ''}`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
