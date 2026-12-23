import React from 'react';

export interface ZenoLogoProps {
  variant?: 'icon' | 'wordmark';
  size?: number;
  className?: string;
  /** When true, show dark-theme mark (cream planes). Auto-follows [data-theme=dark] via CSS if omitted. */
  dark?: boolean;
}

const LIGHT_SRC = '/assets/zeno/zeno-logo-light.webp';
const DARK_SRC = '/assets/zeno/zeno-logo-dark.webp';

/**
 * Folded-ribbon Z mark from owner brand assets.
 * Auto-swaps light/dark via CSS when `dark` prop is omitted.
 */
export const ZenoLogo: React.FC<ZenoLogoProps> = ({
  variant = 'icon',
  size = 28,
  className = '',
  dark,
}) => {
  const forced = typeof dark === 'boolean';
  const icon = (
    <span
      className="zeno-logo-mark relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      {forced ? (
        <img
          src={dark ? DARK_SRC : LIGHT_SRC}
          alt=""
          width={size}
          height={size}
          className="block h-full w-full object-contain"
          draggable={false}
        />
      ) : (
        <>
          <img
            src={LIGHT_SRC}
            alt=""
            width={size}
            height={size}
            className="zeno-logo-light block h-full w-full object-contain"
            draggable={false}
          />
          <img
            src={DARK_SRC}
            alt=""
            width={size}
            height={size}
            className="zeno-logo-dark absolute inset-0 hidden h-full w-full object-contain"
            draggable={false}
          />
        </>
      )}
    </span>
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
          color: 'var(--ink, var(--text-primary, #292524))',
          fontSize: `${Math.max(16, Math.round(size * 0.68))}px`,
        }}
      >
        Zeno
      </span>
    </span>
  );
};
