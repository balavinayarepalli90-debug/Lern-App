import { Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { SourceCitation } from '../../types/chat';

export function DefinitionCard({
  title,
  body,
  copyText,
  citation,
  accent,
  children,
}: {
  title: string;
  body: string;
  copyText: string;
  citation?: SourceCitation;
  accent: string;
  children?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <article className="def-card" style={{ ['--subject-accent' as string]: accent }}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[15px] font-semibold leading-6">{title}</h3>
        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded"
          aria-label="Copy definition"
          onClick={async () => {
            await navigator.clipboard.writeText(copyText);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          }}
        >
          <Copy size={16} />
          <span className="sr-only">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <div className="mt-2 text-[14.5px] leading-[1.55]">{children ?? body}</div>
      {citation && (
        <p className="mt-3 text-xs" style={{ color: 'var(--secondary)' }}>
          Source: {citation.label} · {citation.kind === 'teacher_source' ? 'Teacher Source' : 'AI-Added Source'}
        </p>
      )}
    </article>
  );
}
