import React from 'react';

export interface ZenoLogoProps {
  variant?: 'icon' | 'wordmark';
  size?: number;
  className?: string;
}

/**
 * Minimalist 3-plane continuous folded-ribbon "Z" mark for Zeno.
 * Top and bottom planes follow theme ink (--text-primary: #292524 / #FFF8F0),
 * middle diagonal plane uses Sunlit Coral (--accent-primary: #F06449).
 */
export const ZenoLogo: React.FC<ZenoLogoProps> = ({
  variant = 'icon',
  size = 28,
  className = '',
}) => {
  const icon = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 block"
    >
      {/* Top horizontal plane with right fold curve */}
      <path
        d="M10 11 H45 C50 11 53.5 14.5 53.5 19.2 C53.5 22.8 51.3 25.4 48 26.8 L40.5 23.5 H10 V11 Z"
        fill="var(--text-primary, #292524)"
      />
      {/* Bottom horizontal plane with left fold curve */}
      <path
        d="M54 53 H19 C14 53 10.5 49.5 10.5 44.8 C10.5 41.2 12.7 38.6 16 37.2 L23.5 40.5 H54 V53 Z"
        fill="var(--text-primary, #292524)"
      />
      {/* Subtle fold creases where coral ribbon meets top/bottom planes */}
      <path
        d="M44.5 11.2 C49.4 11.6 52.8 15 53.2 19.6 L44.2 24.4 C46.8 21.8 47.4 15.8 44.5 11.2 Z"
        fill="#D64B32"
        opacity="0.35"
      />
      <path
        d="M19.5 52.8 C14.6 52.4 11.2 49 10.8 44.4 L19.8 39.6 C17.2 42.2 16.6 48.2 19.5 52.8 Z"
        fill="#D64B32"
        opacity="0.35"
      />
      {/* Front continuous diagonal Sunlit Coral ribbon */}
      <path
        d="M49.8 14.6 C54.5 17.5 55.6 24.1 51.2 27.6 L19.2 44.6 C16.3 46.2 14.9 48.8 15.6 51.6 C11.7 49.8 9.6 45.2 11.1 40.7 C11.9 38.4 13.7 36.6 16 35.4 L44.8 20.1 C47.7 18.6 49.1 16.7 49.8 14.6 Z"
        fill="var(--accent-primary, #F06449)"
      />
    </svg>
  );

  if (variant === 'icon') {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${className}`.trim()}>
        {icon}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 shrink-0 ${className}`.trim()}>
      {icon}
      <span
        className="font-serif font-bold tracking-[-0.02em] leading-none"
        style={{
          color: 'var(--text-primary, #292524)',
          fontSize: `${Math.max(16, Math.round(size * 0.68))}px`,
        }}
      >
        Zeno
      </span>
    </span>
  );
};
