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

  const eyeYShift = isReading ? 2.6 : eyeOffset.y;
  const eyeXShift = isReading ? 0 : eyeOffset.x;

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
        {/* Ground shadow (softens below torso edge) */}
        {!isPeeking && (
          <ellipse cx="60" cy="109" rx="28" ry="4.5" fill="var(--pal-shadow)" />
        )}

        {/* Celebrating Warm Spark & Sage subtle ring (zero purple/neon) */}
        {isCelebrating && (
          <g className="study-pal-spark-ring">
            <circle
              cx="60"
              cy="60"
              r="49"
              stroke="var(--pal-spark)"
              strokeWidth="2"
              strokeDasharray="6 7"
              strokeLinecap="round"
            />
            <circle cx="19" cy="36" r="3.2" fill="var(--pal-spark)" />
            <circle cx="101" cy="34" r="2.8" fill="var(--pal-sage)" />
            <circle cx="98" cy="78" r="2.4" fill="var(--pal-coral)" />
          </g>
        )}

        {/* Thinking calm dots */}
        {isThinking && (
          <g>
            <circle cx="94" cy="34" r="2.4" fill="var(--pal-spark)" />
            <circle cx="101" cy="27" r="3.2" fill="var(--pal-coral)" opacity="0.85" />
            <circle cx="108" cy="21" r="2.2" fill="var(--pal-spark)" opacity="0.7" />
          </g>
        )}

        {/* Torso (83% of head width, grounded silhouette) */}
        {isPeeking ? (
          <>
            <path
              d="M36 96 C36 82, 84 82, 84 96 L84 106 L36 106 Z"
              fill="var(--pal-body)"
            />
            {/* Quiet peeking hands resting on lower ledge */}
            <ellipse cx="42" cy="104" rx="7.5" ry="4.5" fill="var(--pal-body)" />
            <ellipse cx="78" cy="104" rx="7.5" ry="4.5" fill="var(--pal-body)" />
            <line
              x1="22"
              y1="108"
              x2="98"
              y2="108"
              stroke="var(--pal-hairline)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d="M36 88 C36 74, 84 74, 84 88 L84 102 C84 106, 80 108, 75 108 L45 108 C40 108, 36 106, 36 102 Z"
            fill="var(--pal-body)"
          />
        )}

        {/* Waving raised arm + subtle motion lines */}
        {isWaving && (
          <g className="study-pal-wave-arm">
            <path
              d="M84 86 C93 81, 98 71, 96 62 C95 57, 89 57, 87 62 C85 68, 82 75, 78 80"
              fill="var(--pal-body)"
            />
            <path
              d="M102 58 C105 62, 105 67, 102 71"
              stroke="var(--pal-coral)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M106 60 C108.5 63, 108.5 66, 106 69"
              stroke="var(--pal-spark)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Thinking arm near chin */}
        {isThinking && (
          <path
            d="M80 86 C86 83, 86 76, 78 74 C74 73, 71 76, 73 80"
            fill="var(--pal-body)"
          />
        )}

        {/* Whiteboard pencil/stylus held cleanly */}
        {isWhiteboard && (
          <g>
            <path
              d="M82 88 C91 86, 97 80, 98 73"
              stroke="var(--pal-body)"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <line
              x1="93"
              y1="78"
              x2="108"
              y2="63"
              stroke="var(--pal-coral)"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <polygon points="107,61 112,59 110,64" fill="var(--pal-spark)" />
          </g>
        )}

        {/* Grading calm checklist badge */}
        {isGrading && (
          <g>
            <rect
              x="81"
              y="73"
              width="24"
              height="29"
              rx="5"
              fill="var(--pal-card)"
              stroke="var(--pal-hairline)"
              strokeWidth="1.6"
            />
            <path
              d="M87 84 L91 88 L99 80"
              stroke="var(--pal-sage)"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="87" y1="94" x2="99" y2="94" stroke="var(--pal-hairline)" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {/* Head ellipse (1.11 : 1 wide, calm, grounded) */}
        <ellipse
          cx="60"
          cy={isPeeking ? '65' : '61'}
          rx="30"
          ry="27"
          fill="var(--pal-body)"
        />

        {/* Signature Folded-Paper Accessory */}
        {pal === 'milo' ? (
          /* Milo: -11 deg tilted Sunlit Coral folded-paper beanie + Warm Spark pin dot */
          <g transform={`translate(60, ${isPeeking ? 39 : 35}) rotate(-11)`}>
            {/* Back crown fold */}
            <polygon
              points="-24,6 -16,-14 14,-15 24,6"
              fill="var(--pal-coral)"
              stroke="var(--pal-body)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Origami crease triangle */}
            <polygon points="-16,-14 2,-2 14,-15" fill="var(--pal-crease)" opacity="0.55" />
            <line
              x1="-15"
              y1="-13"
              x2="2"
              y2="-2"
              stroke="var(--pal-crease)"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <line
              x1="13"
              y1="-14"
              x2="2"
              y2="-2"
              stroke="var(--pal-crease)"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            {/* Rounded cuff brim */}
            <rect
              x="-26"
              y="2"
              width="52"
              height="10"
              rx="5"
              fill="var(--pal-coral)"
              stroke="var(--pal-body)"
              strokeWidth="1.5"
            />
            <line
              x1="-18"
              y1="7"
              x2="14"
              y2="7"
              stroke="var(--pal-crease)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Warm Spark pin dot */}
            <circle cx="15" cy="7" r="2.2" fill="var(--pal-spark)" />
          </g>
        ) : (
          /* Sora: +9 deg tilted Sunlit Coral folded-ribbon bow */
          <g transform={`translate(65, ${isPeeking ? 38 : 34}) rotate(9)`}>
            {/* Left ribbon wing */}
            <polygon
              points="-2,0 -20,-10 -18,8"
              fill="var(--pal-coral)"
              stroke="var(--pal-body)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Right ribbon wing */}
            <polygon
              points="2,0 20,-10 18,8"
              fill="var(--pal-coral)"
              stroke="var(--pal-body)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Internal fold lines */}
            <line x1="-15" y1="-2" x2="-4" y2="0" stroke="var(--pal-crease)" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="15" y1="-2" x2="4" y2="0" stroke="var(--pal-crease)" strokeWidth="1.2" strokeLinecap="round" />
            {/* Central knot dot */}
            <circle
              cx="0"
              cy="0"
              r="4.2"
              fill="var(--pal-coral)"
              stroke="var(--pal-body)"
              strokeWidth="1.4"
            />
            <circle cx="0" cy="0" r="1.5" fill="var(--pal-spark)" />
          </g>
        )}

        {/* Eyes & Expression */}
        <g
          className="study-pal-eyes"
          style={{ transform: `translate3d(${eyeXShift}px, ${eyeYShift}px, 0)` }}
        >
          {/* Left eye pill */}
          <g className="study-pal-eye-lid">
            <rect
              x="44.5"
              y={isPeeking ? '57' : '53'}
              width="9.5"
              height="15.5"
              rx="4.75"
              fill="var(--pal-eye)"
            />
            {/* Coral glint speck */}
            <circle cx="50.5" cy={isPeeking ? '61.5' : '57.5'} r="1.6" fill="var(--pal-coral)" />
          </g>

          {/* Right eye pill */}
          <g className="study-pal-eye-lid">
            <rect
              x="66"
              y={isPeeking ? '57' : '53'}
              width="9.5"
              height="15.5"
              rx="4.75"
              fill="var(--pal-eye)"
            />
            {/* Coral glint speck */}
            <circle cx="72" cy={isPeeking ? '61.5' : '57.5'} r="1.6" fill="var(--pal-coral)" />
          </g>

          {/* Sora's subtle outer eyelashes (2 short strokes per outer eye, 2px rounded caps) */}
          {pal === 'sora' && (
            <g stroke="var(--pal-lashes)" strokeWidth="2" strokeLinecap="round">
              <line x1="43" y1={isPeeking ? '58.5' : '54.5'} x2="39.5" y2={isPeeking ? '56' : '52'} />
              <line x1="42.5" y1={isPeeking ? '62.5' : '58.5'} x2="39" y2={isPeeking ? '61.5' : '57.5'} />
              <line x1="77" y1={isPeeking ? '58.5' : '54.5'} x2="80.5" y2={isPeeking ? '56' : '52'} />
              <line x1="77.5" y1={isPeeking ? '62.5' : '58.5'} x2="81" y2={isPeeking ? '61.5' : '57.5'} />
            </g>
          )}
        </g>

        {/* Quiet warm cheeks (subtle Sunlit Coral) */}
        <ellipse cx="41" cy={isPeeking ? '72' : '68'} rx="3.4" ry="2" fill="var(--pal-coral)" opacity="0.32" />
        <ellipse cx="79" cy={isPeeking ? '72' : '68'} rx="3.4" ry="2" fill="var(--pal-coral)" opacity="0.32" />

        {/* Mouth: quiet upward arc; opens slightly only on Celebrating */}
        {isCelebrating ? (
          <path
            d={`M54 ${isPeeking ? 74 : 70} Q60 ${isPeeking ? 81 : 77} 66 ${isPeeking ? 74 : 70} Z`}
            fill="var(--pal-eye)"
          />
        ) : (
          <path
            d={`M55 ${isPeeking ? 74 : 70} Q60 ${isPeeking ? 78 : 74} 65 ${isPeeking ? 74 : 70}`}
            stroke="var(--pal-eye)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}

        {/* Reading open notebook (calm, zero loud motion) */}
        {isReading && (
          <g>
            <path
              d="M34 86 L60 91 L86 86 L84 106 L60 110 L36 106 Z"
              fill="var(--pal-card)"
              stroke="var(--pal-hairline)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <line x1="60" y1="91" x2="60" y2="110" stroke="var(--pal-hairline)" strokeWidth="1.5" />
            <line x1="41" y1="94" x2="54" y2="96" stroke="var(--pal-coral)" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
            <line x1="66" y1="96" x2="79" y2="94" stroke="var(--pal-sage)" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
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
