import { useState } from 'react';

export function RevealLabel({
  text,
  className = '',
  lines = 1,
}: {
  text: string;
  className?: string;
  lines?: 1 | 2;
}) {
  const [expanded, setExpanded] = useState(false);
  const clamp = lines === 2 ? 'line-clamp-2' : 'truncate';

  return (
    <button
      type="button"
      title={text}
      aria-label={text}
      aria-expanded={expanded}
      onClick={() => setExpanded((value) => !value)}
      className={`min-w-0 text-left ${expanded ? 'whitespace-normal break-words' : clamp} ${className}`}
    >
      {text}
    </button>
  );
}
