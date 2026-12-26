import React, { useCallback, useEffect, useRef, useState } from 'react';
import '../../styles/study-pal.css';
import {
  STUDY_PAL_META,
  getStudyPalLine,
  resolveStudyPalAsset,
  type StudyPalId,
  type StudyPalLang,
  type StudyPalPose,
} from '../../lib/studyPal';
import { useStudyPal } from '../../context/StudyPalContext';

export interface StudyPalProps {
  /** Override active pal; defaults to user's selected pal from StudyPalContext. */
  pal?: StudyPalId;
  pose?: StudyPalPose;
  /** Square rendered size in px (default 64). */
  size?: number;
  /**
   * 'svg' renders the crisp watermark-free inline vector character (ideal 24px-140px).
   * 'media' uses the 4-step Drive asset fallback chain (GIF -> PNG -> nearest PNG -> SVG).
   */
  variant?: 'svg' | 'media';
  /** Enables subtle clamped cursor eye tracking (±3px X, ±2px Y) on SVG avatars. */
  eyeTracking?: boolean;
  /** Enables click-to-wave / spring nod interaction. */
  interactive?: boolean;
  onClick?: () => void;
  /** Decorative instances set aria-hidden="true". Non-decorative get accessible alt/label. */
  decorative?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function StudyPal({
  pal: palProp,
  pose = 'peeking',
  size = 64,
  variant = 'svg',
  eyeTracking = false,
  interactive = false,
  onClick,
  decorative = true,
  ariaLabel,
  className = '',
}: StudyPalProps) {
  const { pal: activePal, reducedMotion } = useStudyPal();
  const pal = palProp ?? activePal;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [eyeOffset, setEyeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [imgFailed, setImgFailed] = useState(false);
  const [clickedWave, setClickedWave] = useState(false);
  const [justNodded, setJustNodded] = useState(false);
  const waveTimer = useRef<number | null>(null);

  const effectivePose: StudyPalPose = clickedWave ? 'waving' : pose;
  const isQuietReading = effectivePose === 'reading';

  useEffect(() => {
    setImgFailed(false);
  }, [pal, effectivePose, reducedMotion]);

  useEffect(() => {
    return () => {
      if (waveTimer.current !== null) window.clearTimeout(waveTimer.current);
    };
  }, []);

  // Clamped cursor eye tracking (±3px X, ±2px Y) — SVG only, disabled in reading & reduced-motion
  useEffect(() => {
    if (!eyeTracking || reducedMotion || isQuietReading || variant !== 'svg') {
      setEyeOffset({ x: 0, y: 0 });
      return;
    }

    let rafId: number | null = null;
    const onPointerMove = (e: PointerEvent) => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const el = rootRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const factor = Math.min(1, dist / 240);
        const nx = Math.max(-3, Math.min(3, (dx / dist) * 3 * factor));
        const ny = Math.max(-2, Math.min(2, (dy / dist) * 2 * factor));
        setEyeOffset({ x: Number(nx.toFixed(2)), y: Number(ny.toFixed(2)) });
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [eyeTracking, reducedMotion, isQuietReading, variant]);

  const handleInteract = useCallback(() => {
    if (!interactive) return;
    if (!reducedMotion && !isQuietReading) {
      setJustNodded(true);
      setClickedWave(true);
      if (waveTimer.current !== null) window.clearTimeout(waveTimer.current);
      waveTimer.current = window.setTimeout(() => {
        setJustNodded(false);
        setClickedWave(false);
        waveTimer.current = null;
      }, 1100);
    }
    onClick?.();
  }, [interactive, reducedMotion, isQuietReading, onClick]);

  const resolvedMedia = variant === 'media' ? resolveStudyPalAsset(pal, effectivePose, reducedMotion) : null;
  const useRaster = variant === 'media' && resolvedMedia?.src && !imgFailed;

  const canBob = !reducedMotion && !isQuietReading && effectivePose !== 'celebrating';
  const canBlink = !reducedMotion && !isQuietReading;

  const rootClasses = [
    'study-pal-root',
    `pose-${effectivePose}`,
    canBob ? 'can-bob' : '',
    canBlink ? 'can-blink' : '',
    interactive ? 'is-interactive' : '',
    justNodded ? 'just-nodded' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const defaultLabel = `${STUDY_PAL_META[pal].name} (${effectivePose})`;

  const content = useRaster ? (
    <img
      src={resolvedMedia!.src!}
      alt={decorative ? '' : ariaLabel ?? defaultLabel}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className="study-pal-img study-pal-figure"
      style={{ width: size, height: size }}
      onError={() => setImgFailed(true)}
    />
  ) : (
    <StudyPalSvg
      pal={pal}
      pose={effectivePose}
      size={size}
      eyeOffset={eyeOffset}
    />
  );

  if (interactive) {
    return (
      <div ref={rootRef} className="inline-flex">
        <button
          type="button"
          className={rootClasses}
          style={{ width: size, height: size }}
          onClick={handleInteract}
          aria-label={ariaLabel ?? `${STUDY_PAL_META[pal].name}: wave`}
        >
          {content}
        </button>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={rootClasses}
      style={{ width: size, height: size }}
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : ariaLabel ?? defaultLabel}
    >
      {content}
    </div>
  );
}

/**
 * Crisp inline vector character following Character Bible Pages 3 & 4:
 * - Head ellipse 1.11:1, torso 83% head width, rounded warm-charcoal / dark-mode cream ink
 * - Milo: -11° tilted Sunlit Coral folded-paper beanie with #D84D33 origami crease & #F4B942 pin dot
 * - Sora: +9° tilted Sunlit Coral folded-ribbon bow + 2 subtle outer eyelashes per eye
 * - Pill eyes (14% viewBox height) with #F06449 coral glint speck
 */
function StudyPalSvg({
  pal,
  pose,
  size,
  eyeOffset,
}: {
  pal: StudyPalId;
  pose: StudyPalPose;
  size: number;
  eyeOffset: { x: number; y: number };
}) {
  const isReading = pose === 'reading';
  const isPeeking = pose === 'peeking';
  const isWaving = pose === 'waving';
  const isThinking = pose === 'thinking';
  const isWhiteboard = pose === 'whiteboard';
  const isCelebrating = pose === 'celebrating';
  const isGrading = pose === 'grading';

  const pupilX = isReading ? 0 : eyeOffset.x;
  const pupilY = isReading ? 2.4 : eyeOffset.y;

  return (
    <svg
      className="study-pal-svg"
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g className="study-pal-figure">
        {/* Ground shadow */}
        {!isPeeking && (
          <ellipse cx="60" cy="111" rx="28" ry="4.5" fill="var(--pal-shadow)" />
        )}

        {/* Celebrating Warm Spark & Sage subtle sparks */}
        {isCelebrating && (
          <g className="study-pal-spark-ring">
            <circle cx="17" cy="34" r="3.4" fill="var(--pal-spark)" />
            <circle cx="104" cy="30" r="3" fill="var(--pal-sage)" />
            <circle cx="101" cy="78" r="2.5" fill="var(--pal-coral)" />
            <path d="M16 56 L22 54 M19 51 L19 59" stroke="var(--pal-spark)" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {/* Thinking calm dots */}
        {isThinking && (
          <g>
            <circle cx="95" cy="30" r="2.5" fill="var(--pal-spark)" />
            <circle cx="103" cy="22" r="3.4" fill="var(--pal-coral)" opacity="0.9" />
            <circle cx="110" cy="15" r="2.3" fill="var(--pal-spark)" opacity="0.75" />
          </g>
        )}

        {isPeeking ? (
          <>
            {/* Peeking dome body matching Sora_07_Peeking.png */}
            <path
              d="M24 103 C24 58, 38 38, 60 38 C82 38, 96 58, 96 103 Z"
              fill="var(--pal-body)"
              stroke="var(--pal-outline)"
              strokeWidth="1.8"
            />
            {/* Peeking stubby paws resting on ledge */}
            <ellipse cx="32" cy="102" rx="10" ry="6.5" fill="var(--pal-body)" stroke="var(--pal-outline)" strokeWidth="1.6" />
            <ellipse cx="88" cy="102" rx="10" ry="6.5" fill="var(--pal-body)" stroke="var(--pal-outline)" strokeWidth="1.6" />
            <line x1="12" y1="104" x2="108" y2="104" stroke="var(--pal-hairline)" strokeWidth="2.4" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Left arm (relaxed stubby arm matching Milo_01_Waving.png) */}
            <path
              d="M34 65 C22 72, 18 82, 23 88 C27 92, 33 88, 36 81"
              fill="var(--pal-body)"
              stroke="var(--pal-outline)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />

            {/* Right arm varies cleanly by pose */}
            {isWaving ? (
              <g className="study-pal-wave-arm">
                <path
                  d="M84 68 C94 64, 102 54, 100 45 C98 40, 91 42, 89 48 C87 54, 83 58, 80 61"
                  fill="var(--pal-body)"
                  stroke="var(--pal-outline)"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M105 42 C108 46, 108 51, 105 55" stroke="var(--pal-coral)" strokeWidth="2.1" strokeLinecap="round" />
                <path d="M109 44 C112 47, 112 50, 109 53" stroke="var(--pal-spark)" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            ) : isCelebrating ? (
              <path
                d="M85 66 C96 58, 102 48, 98 41 C95 37, 89 41, 86 48"
                fill="var(--pal-body)"
                stroke="var(--pal-outline)"
                strokeWidth="1.6"
              />
            ) : isWhiteboard ? (
              <g>
                <path d="M84 68 C93 66, 98 60, 99 54" stroke="var(--pal-body)" strokeWidth="9" strokeLinecap="round" />
                <line x1="94" y1="60" x2="110" y2="44" stroke="var(--pal-coral)" strokeWidth="4.4" strokeLinecap="round" />
                <polygon points="109,42 115,40 112,46" fill="var(--pal-spark)" />
              </g>
            ) : isThinking ? (
              <path
                d="M84 68 C91 66, 92 58, 84 56 C79 55, 76 58, 78 62"
                fill="var(--pal-body)"
                stroke="var(--pal-outline)"
                strokeWidth="1.6"
              />
            ) : (
              <path
                d="M86 65 C98 72, 102 82, 97 88 C93 92, 87 88, 84 81"
                fill="var(--pal-body)"
                stroke="var(--pal-outline)"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            )}

            {/* Chunky single-piece bean body + two stubby feet matching Milo_01_Waving.png */}
            <path
              d="M32 72 C31 44, 42 28, 60 28 C78 28, 89 44, 88 72 C88 89, 81 97, 74 99 L74 106 C74 109, 64 109, 64 106 L64 100 L56 100 L56 106 C56 109, 46 109, 46 106 L46 99 C39 97, 32 89, 32 72 Z"
              fill="var(--pal-body)"
              stroke="var(--pal-outline)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Grading checklist clipboard */}
        {isGrading && (
          <g>
            <rect
              x="82"
              y="66"
              width="25"
              height="31"
              rx="5"
              fill="var(--pal-card)"
              stroke="var(--pal-hairline)"
              strokeWidth="1.8"
            />
            <path
              d="M88 78 L92 82 L101 73"
              stroke="var(--pal-sage)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="88" y1="89" x2="101" y2="89" stroke="var(--pal-hairline)" strokeWidth="2.1" strokeLinecap="round" />
          </g>
        )}

        {/* Signature Accessory */}
        {pal === 'milo' ? (
          /* Milo: Tilted Sunlit Coral folded-paper beanie on upper right crown matching Milo_01_Waving.png */
          <g transform={`translate(${isPeeking ? 74 : 74}, ${isPeeking ? 41 : 31}) rotate(24)`}>
            <polygon
              points="-18,4 -11,-12 11,-12 18,4"
              fill="var(--pal-coral)"
              stroke="var(--pal-crease)"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <polygon points="-4,-12 3,-12 1,4 -6,4" fill="var(--pal-crease)" opacity="0.45" />
            <line x1="0" y1="-12" x2="0" y2="4" stroke="var(--pal-crease)" strokeWidth="1.3" />
            <rect
              x="-20"
              y="1"
              width="40"
              height="8.5"
              rx="3.5"
              fill="var(--pal-coral)"
              stroke="var(--pal-crease)"
              strokeWidth="1.4"
            />
            <circle cx="11" cy="5.2" r="1.9" fill="var(--pal-spark)" />
          </g>
        ) : (
          /* Sora: Crisp Sunlit Coral folded-ribbon bow on top matching Sora_07_Peeking.png */
          <g transform={`translate(60, ${isPeeking ? 35 : 26})`}>
            <path
              d="M-4 0 C-14 -12, -26 -10, -25 2 C-24 12, -12 10, -4 3 Z"
              fill="var(--pal-coral)"
              stroke="var(--pal-crease)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M4 0 C14 -12, 26 -10, 25 2 C24 12, 12 10, 4 3 Z"
              fill="var(--pal-coral)"
              stroke="var(--pal-crease)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M-19 -2 L-7 1 M-18 4 L-7 2" stroke="var(--pal-crease)" strokeWidth="1.3" strokeLinecap="round" />
            <path d="M19 -2 L7 1 M18 4 L7 2" stroke="var(--pal-crease)" strokeWidth="1.3" strokeLinecap="round" />
            <rect
              x="-5.5"
              y="-4.5"
              width="11"
              height="10"
              rx="3.8"
              fill="var(--pal-coral)"
              stroke="var(--pal-crease)"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Big round white eyes with dark pupils matching Milo_01_Waving.png & Sora_07_Peeking.png */}
        <g className="study-pal-eye-lid">
          {/* Left eye white */}
          <ellipse cx="47" cy={isPeeking ? 72 : 57} rx="8.2" ry="10.2" fill="var(--pal-eye-white)" />
          {/* Right eye white */}
          <ellipse cx="73" cy={isPeeking ? 72 : 57} rx="8.2" ry="10.2" fill="var(--pal-eye-white)" />

          {/* Sora's cute outer eyelashes */}
          {pal === 'sora' && (
            <g stroke="var(--pal-eye-white)" strokeWidth="2.2" strokeLinecap="round">
              <line x1="39.5" y1={isPeeking ? 65 : 50} x2="35.5" y2={isPeeking ? 61.5 : 46.5} />
              <line x1="38.5" y1={isPeeking ? 69 : 54} x2="34.5" y2={isPeeking ? 67.5 : 52.5} />
              <line x1="80.5" y1={isPeeking ? 65 : 50} x2="84.5" y2={isPeeking ? 61.5 : 46.5} />
              <line x1="81.5" y1={isPeeking ? 69 : 54} x2="85.5" y2={isPeeking ? 67.5 : 52.5} />
            </g>
          )}

          {/* Moving dark pupils */}
          <g
            className="study-pal-eyes"
            style={{ transform: `translate3d(${pupilX}px, ${pupilY}px, 0)` }}
          >
            <ellipse cx="48" cy={isPeeking ? 73 : 58} rx="4.2" ry="5.6" fill="var(--pal-pupil)" />
            <ellipse cx="72" cy={isPeeking ? 73 : 58} rx="4.2" ry="5.6" fill="var(--pal-pupil)" />
            <circle cx="49.6" cy={isPeeking ? 70.5 : 55.5} r="1.3" fill="#FFFFFF" />
            <circle cx="73.6" cy={isPeeking ? 70.5 : 55.5} r="1.3" fill="#FFFFFF" />
          </g>
        </g>

        {/* Cute smile */}
        {!isPeeking && (
          isCelebrating ? (
            <path d="M54 66 Q60 73 66 66 Z" fill="var(--pal-eye-white)" />
          ) : (
            <path
              d="M55 66 Q60 70.5 65 66"
              stroke="var(--pal-eye-white)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )
        )}

        {/* Quiet Reading open book */}
        {isReading && (
          <g>
            <path
              d="M34 78 L60 83 L86 78 L84 99 L60 103 L36 99 Z"
              fill="var(--pal-card)"
              stroke="var(--pal-hairline)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="60" y1="83" x2="60" y2="103" stroke="var(--pal-hairline)" strokeWidth="1.5" />
            <line x1="41" y1="87" x2="54" y2="89" stroke="var(--pal-coral)" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
            <line x1="66" y1="89" x2="79" y2="87" stroke="var(--pal-sage)" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
      </g>
    </svg>
  );
}

/**
 * Organic Landing Page corner peek with hand-drawn curved Sunlit Coral arrow & Caveat name label.
 * Never wrapped in a bordered switcher box.
 */
export function StudyPalLandingPeek({
  pal,
  pose = 'peeking',
  size = 108,
  arrowDirection = 'down-right',
  className = '',
}: {
  pal: StudyPalId;
  pose?: StudyPalPose;
  size?: number;
  arrowDirection?: 'down-right' | 'down-left';
  className?: string;
}) {
  const name = STUDY_PAL_META[pal].name;

  return (
    <div className={`pal-landing-peek ${className}`}>
      <span className="pal-landing-peek-label" aria-hidden="true">
        {arrowDirection === 'down-left' && (
          <svg className="pal-landing-peek-arrow" viewBox="0 0 38 26" fill="none">
            <path
              d="M34 5 C22 4, 13 10, 9 21"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M5 16 L9 22 L15 18"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
        <span>{name}</span>
        {arrowDirection === 'down-right' && (
          <svg className="pal-landing-peek-arrow" viewBox="0 0 38 26" fill="none">
            <path
              d="M4 5 C16 4, 25 10, 29 21"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M23 18 L29 22 L33 16"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      <StudyPal
        pal={pal}
        pose={pose}
        size={size}
        variant="svg"
        eyeTracking
        interactive
        decorative={false}
        ariaLabel={`${name} study pal, click to wave`}
      />
    </div>
  );
}

/**
 * Side-by-side Study Pal picker for Settings > Personalization (and Onboarding).
 * Equal card weight, crisp SVG previews, instant waving confirmation, persists zeno.studyPal.
 */
export function StudyPalPicker({
  lang,
}: {
  lang: StudyPalLang;
}) {
  const { pal, setPal, calmMode, setCalmMode } = useStudyPal();
  const [wavingId, setWavingId] = useState<StudyPalId | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleSelect = (next: StudyPalId) => {
    setPal(next);
    setWavingId(next);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setWavingId(null);
      timerRef.current = null;
    }, 1200);
  };

  return (
    <div>
      <div
        className="pal-picker-grid"
        role="radiogroup"
        aria-label={lang === 'de' ? 'Lernbegleiter wählen' : 'Choose your study pal'}
      >
        {(['milo', 'sora'] as StudyPalId[]).map((id) => {
          const meta = STUDY_PAL_META[id];
          const isSelected = pal === id;
          const pose: StudyPalPose = wavingId === id ? 'waving' : isSelected ? 'waving' : 'peeking';
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-testid={`study-pal-option-${id}`}
              className={`pal-picker-card${isSelected ? ' active' : ''}`}
              onClick={() => handleSelect(id)}
            >
              <div className="pal-picker-stage">
                <StudyPal
                  pal={id}
                  pose={pose}
                  size={84}
                  variant="svg"
                  eyeTracking={isSelected}
                  decorative={false}
                  ariaLabel={`${meta.name}, ${meta.accessoryLabel[lang]}`}
                />
              </div>
              <div className="pal-picker-name-row">
                <span>{meta.name}</span>
                {isSelected && (
                  <span className="pal-picker-badge">
                    {lang === 'de' ? 'Aktiv' : 'Active'}
                  </span>
                )}
              </div>
              <span className="pal-picker-trait">{meta.trait[lang]}</span>
              <p className="pal-picker-desc">{meta.summary[lang]}</p>
              <span className="pal-picker-line">"{getStudyPalLine(id, lang, 'greeting')}"</span>
            </button>
          );
        })}
      </div>

      <label className="pal-calm-toggle" data-testid="study-pal-calm-toggle-label">
        <span className="pal-calm-toggle-text">
          <span className="pal-calm-toggle-title">
            {lang === 'de'
              ? 'Ruhemodus: Begleiter in Quizzen & Tests ausblenden'
              : 'Calm mode: hide pal during quizzes & tests'}
          </span>
          <span className="pal-calm-toggle-desc">
            {lang === 'de'
              ? 'Blendet Milo und Sora während Quizzen und Probe-LEKs komplett aus.'
              : 'Keeps quiz and Probe-LEK screens completely distraction-free.'}
          </span>
        </span>
        <input
          type="checkbox"
          data-testid="study-pal-calm-toggle"
          checked={calmMode}
          onChange={(e) => setCalmMode(e.target.checked)}
        />
      </label>
    </div>
  );
}

/**
 * Visible floating bottom-right character + pointed speech bubble dock.
 * Respects Calm Mode on quizzes/tests and stays still in reading/focus screens.
 */
export function StudyPalFloatingDock({
  lang,
  view,
}: {
  lang: StudyPalLang;
  view: string;
}) {
  const { pal, calmMode } = useStudyPal();
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [tipIndex, setTipIndex] = useState(0);
  const [waving, setWaving] = useState(false);

  const isTestView = view === 'quiz' || view === 'probelek';
  if (calmMode && isTestView) return null;

  const basePose: StudyPalPose =
    view === 'whiteboard'
      ? 'whiteboard'
      : view === 'quiz'
        ? 'thinking'
        : view === 'probelek'
          ? 'grading'
          : view === 'notes' || view === 'focus'
            ? 'reading'
            : 'waving';

  const activePose: StudyPalPose = waving && basePose !== 'reading' ? 'waving' : basePose;

  const lines = [
    view === 'whiteboard'
      ? getStudyPalLine(pal, lang, 'whiteboard')
      : view === 'notes' || view === 'focus'
        ? getStudyPalLine(pal, lang, 'reading')
        : view === 'probelek'
          ? getStudyPalLine(pal, lang, 'gradeDeveloping')
          : view === 'plan'
            ? getStudyPalLine(pal, lang, 'emptyState')
            : getStudyPalLine(pal, lang, 'greeting'),
    getStudyPalLine(pal, lang, 'encouragement'),
    getStudyPalLine(pal, lang, 'hint'),
    getStudyPalLine(pal, lang, 'break'),
  ];

  const currentLine = lines[tipIndex % lines.length]!;
  const name = STUDY_PAL_META[pal].name;

  const handleCharClick = () => {
    setBubbleOpen(true);
    setTipIndex((i) => (i + 1) % lines.length);
    if (basePose !== 'reading') {
      setWaving(true);
      window.setTimeout(() => setWaving(false), 1100);
    }
  };

  return (
    <div className="pal-floating-dock" data-testid="study-pal-floating-dock">
      {bubbleOpen && (
        <div className="pal-speech-bubble" role="status" aria-live="polite" data-testid="study-pal-speech-bubble">
          <span className="pal-speech-name">{name}</span>
          <p className="pal-speech-text">{currentLine}</p>
          <button
            type="button"
            className="pal-speech-close"
            aria-label={lang === 'de' ? 'Sprechblase schließen' : 'Close speech bubble'}
            onClick={() => setBubbleOpen(false)}
          >
            ×
          </button>
        </div>
      )}
      <button
        type="button"
        className="pal-floating-char-btn"
        onClick={handleCharClick}
        aria-label={
          lang === 'de'
            ? `${name}: Tipp anzeigen oder winken`
            : `${name}: show nudge or wave`
        }
      >
        <StudyPal
          pal={pal}
          pose={activePose}
          size={88}
          variant="svg"
          eyeTracking={basePose !== 'reading'}
          decorative
        />
      </button>
    </div>
  );
}
