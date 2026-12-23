import React from 'react';

export type ZenoAvatarState = 'idle' | 'thinking' | 'happy' | 'error' | 'hint';

export interface ZenoAvatarProps {
  size?: number;
  state?: ZenoAvatarState;
  className?: string;
}

const POSE_SRC: Record<ZenoAvatarState, string> = {
  idle: '/assets/zeno/zeno-pose-idle.webp',
  thinking: '/assets/zeno/zeno-pose-thinking.webp',
  happy: '/assets/zeno/zeno-pose-nailed.webp',
  hint: '/assets/zeno/zeno-pose-hint.webp',
  error: '/assets/zeno/zeno-pose-thinking.webp',
};

const SQUIRCLE_SRC = '/assets/zeno/zeno-squircle-avatar.webp';

const TILT_BY_STATE: Record<ZenoAvatarState, number> = {
  idle: -5,
  thinking: -8,
  happy: -2,
  hint: -3,
  error: 4,
};

/**
 * Zeno avatar from owner brand assets.
 * Prefers the tilted squircle app icon for compact UI; pose sheets for expressive states.
 */
export const ZenoAvatar: React.FC<ZenoAvatarProps> = ({
  size = 28,
  state = 'idle',
  className = '',
}) => {
  const tilt = TILT_BY_STATE[state];
  const usePose = state !== 'idle';
  const src = usePose ? POSE_SRC[state] : SQUIRCLE_SRC;

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      data-zeno-avatar-state={state}
      draggable={false}
      className={`shrink-0 block zeno-avatar ${className}`.trim()}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        transform: `rotate(${tilt}deg)`,
        transformOrigin: '50% 55%',
      }}
    />
  );
};
