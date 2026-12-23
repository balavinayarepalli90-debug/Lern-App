import React from 'react';

export type ZenoAvatarState = 'idle' | 'thinking' | 'happy' | 'error';

export interface ZenoAvatarProps {
  size?: number;
  state?: ZenoAvatarState;
  className?: string;
}

const TILT_BY_STATE: Record<ZenoAvatarState, number> = {
  idle: -5,
  thinking: -8,
  happy: -2,
  error: 4,
};

/**
 * Zeno head-only squircle avatar (4-shape geometric mark):
 * warm-charcoal squircle (#292524), two Butter Cream (#FFF8F0) eyes,
 * and a folded Sunlit Coral (#F06449) corner ribbon.
 * Maps NAILED IT emotion sheet eyes to `happy`.
 */
export const ZenoAvatar: React.FC<ZenoAvatarProps> = ({
  size = 28,
  state = 'idle',
  className = '',
}) => {
  const tilt = TILT_BY_STATE[state];
  const ribbonFront = state === 'error' ? '#C62828' : '#F06449';
  const ribbonFold = state === 'error' ? '#991B1B' : '#D64B32';
  const isThinking = state === 'thinking';
  const isHappy = state === 'happy';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      data-zeno-avatar-state={state}
      className={`shrink-0 block zeno-avatar ${className}`.trim()}
    >
      <g
        className="zeno-avatar-head"
        style={{
          transformOrigin: '32px 34px',
          transform: `rotate(${tilt}deg)`,
        }}
      >
        {/* Back wrap of the folded corner ribbon */}
        <path
          d="M27 11.5 C31.5 9.5 39 9.5 44 12 L52.5 21.5 C54.8 25.5 55.2 31.5 52.8 35.5 L48.5 33.5 L48 16 Z"
          fill={ribbonFold}
          className={isThinking ? 'zeno-ribbon-pulse' : undefined}
        />

        {/* Shape 1: Warm-charcoal squircle head (hairline keeps silhouette crisp in dark mode) */}
        <rect
          x="10"
          y="13"
          width="42"
          height="41"
          rx="13.5"
          fill="#292524"
          stroke="rgba(255, 248, 240, 0.22)"
          strokeWidth="1.2"
        />

        {/* Shapes 2 & 3: Butter Cream eyes (pill in idle/thinking/error, curved NAILED IT arcs in happy) */}
        {isHappy ? (
          <g className="zeno-avatar-eyes" style={{ transform: 'translateY(-1.5px)' }}>
            <path
              d="M17.5 35 C18.5 29.8 26.5 29.8 27.5 35 C25 33.6 20 33.6 17.5 35 Z"
              fill="#FFF8F0"
            />
            <path
              d="M34.5 35 C35.5 29.8 43.5 29.8 44.5 35 C42 33.6 37 33.6 34.5 35 Z"
              fill="#FFF8F0"
            />
          </g>
        ) : (
          <g
            className="zeno-avatar-eyes"
            style={{
              transformOrigin: '31px 33.5px',
              transform: isThinking ? 'scaleY(0.62)' : 'scaleY(1)',
            }}
          >
            <rect x="17.5" y="29.5" width="10.5" height="7" rx="3.5" fill="#FFF8F0" />
            <rect x="34" y="29.5" width="10.5" height="7" rx="3.5" fill="#FFF8F0" />
          </g>
        )}

        {/* Shape 4: Folded Sunlit Coral corner ribbon across top-right */}
        <path
          d="M27.5 11.4 C31.2 10.6 35.6 10.4 39.2 11.2 L53.4 25.4 C54.5 28.6 54.4 32.2 53.2 35.4 L32.2 14.4 C30.6 12.8 29 11.9 27.5 11.4 Z"
          fill={ribbonFront}
          className={isThinking ? 'zeno-ribbon-pulse' : undefined}
        />
      </g>
    </svg>
  );
};
