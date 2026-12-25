import React from 'react';
import { StudyPal } from '../study-pal/StudyPal';
import type { StudyPalPose } from '../../lib/studyPal';

export type ZenoAvatarState = 'idle' | 'thinking' | 'happy' | 'error' | 'hint';

export interface ZenoAvatarProps {
  size?: number;
  state?: ZenoAvatarState;
  className?: string;
}

const STATE_TO_POSE: Record<ZenoAvatarState, StudyPalPose> = {
  idle: 'peeking',
  thinking: 'thinking',
  happy: 'celebrating',
  hint: 'reading',
  error: 'thinking',
};

/**
 * Legacy ZenoAvatar bridge: delegates directly to the active watermark-free
 * StudyPal inline SVG (Milo or Sora) so zero old generic mascot assets remain.
 */
export const ZenoAvatar: React.FC<ZenoAvatarProps> = ({
  size = 28,
  state = 'idle',
  className = '',
}) => {
  return (
    <span data-zeno-avatar-state={state} className={`inline-flex shrink-0 zeno-avatar ${className}`.trim()}>
      <StudyPal
        pose={STATE_TO_POSE[state]}
        size={size}
        variant="svg"
        decorative
      />
    </span>
  );
};
