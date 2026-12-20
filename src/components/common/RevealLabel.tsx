import React, { useState } from 'react';

interface RevealLabelProps {
  text: string;
  className?: string;
  clampLines?: 1 | 2;
}

export const RevealLabel: React.FC<RevealLabelProps> = ({
  text,
  className = '',
  clampLines = 1,
}) => {
  const [expanded, setExpanded] = useState(false);

  const collapsedClass =
    clampLines === 2 ? 'line-clamp-2 break-words' : 'truncate';

  return (
    <button
      type="button"
      title={text}
      aria-label={text}
      aria-expanded={expanded}
      onClick={(e) => {
        e.stopPropagation();
        setExpanded((v) => !v);
      }}
      className={`text-left max-w-full cursor-pointer transition-colors hover:text-[#1C1B19] dark:hover:text-[#F0EDE6] focus:outline-none focus-visible:underline ${
        expanded ? 'whitespace-normal break-words' : collapsedClass
      } ${className}`}
    >
      {text}
    </button>
  );
};
