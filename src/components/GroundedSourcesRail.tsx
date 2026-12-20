import { useState } from 'react';
import type { SubjectHub } from '../types';
import { safeArray } from '../lib/safeArray';

export function GroundedSourcesRail({
  hub,
  compact = false,
}: {
  hub: SubjectHub;
  compact?: boolean;
}) {
  const sources = safeArray(hub.sources);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(sources[0]?.id ?? '');
  const active = sources.find((source) => source.id === preview) ?? sources[0];

  const copyPrompt = async () => {
    const lines = [
      `Lernheft grounded prompt · ${hub.name} · ${hub.unitTitle}`,
      'Use only these uploaded sources:',
      ...sources.map((source) => `- ${source.filename}: ${source.excerpt}`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside
      className={`flex h-full flex-col gap-3 ${compact ? '' : 'border-l p-3'}`}
      style={{ borderColor: 'var(--hairline)', background: compact ? 'transparent' : 'var(--card)' }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
          Grounded Sources ({sources.length})
        </p>
        <span className="text-[11px]" style={{ color: 'var(--secondary)' }}>
          {sources.length} uploaded
        </span>
      </div>

      <div className="rounded border p-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
        <p className="text-xs font-semibold">Source-Diff Check</p>
        <p className="mt-1 text-xs" style={{ color: 'var(--secondary)' }}>
          {hub.unitTitle}: covered topics stay tied to the uploaded sheets.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded border px-3 text-sm" style={{ borderColor: 'var(--hairline)' }}>
          Scan Board / Upload PDF
          <input type="file" accept="image/*,.pdf" className="sr-only" />
        </label>
      </div>

      <ul className="space-y-2">
        {sources.map((source) => (
          <li key={source.id}>
            <button
              type="button"
              className="w-full rounded border px-3 py-2 text-left text-sm"
              style={{
                borderColor: active?.id === source.id ? 'var(--ink)' : 'var(--hairline)',
                background: 'var(--bg)',
              }}
              onClick={() => setPreview(source.id)}
            >
              <span className="block font-medium">{source.filename}</span>
              <span className="block text-xs" style={{ color: 'var(--secondary)' }}>
                {source.citation} · {source.pages} page{source.pages === 1 ? '' : 's'}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {active && (
        <div className="rounded border p-3 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--bg)' }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
            Preview
          </p>
          <p className="mt-1 font-medium">{active.title}</p>
          <p className="mt-2 text-xs" style={{ color: 'var(--secondary)' }}>
            {active.excerpt}
          </p>
        </div>
      )}

      <button
        type="button"
        className="mt-auto min-h-11 rounded px-3 text-sm text-white"
        style={{ background: 'var(--ink)' }}
        onClick={() => void copyPrompt()}
      >
        {copied ? 'Copied NotebookLM prompt' : 'Copy NotebookLM Prompt'}
      </button>
    </aside>
  );
}
