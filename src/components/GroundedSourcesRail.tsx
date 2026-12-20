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
  const missing = safeArray(hub.weakSpots).filter((spot) => spot.open).length;

  const copyPrompt = async () => {
    const lines = [
      hub.notebooklmPrompt,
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
      style={{ borderColor: 'var(--hairline)', background: compact ? 'transparent' : 'var(--bg)' }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--secondary)' }}>
        Grounded Sources ({sources.length})
      </p>

      <ul className="space-y-2">
        {sources.map((source) => (
          <li key={source.id}>
            <button
              type="button"
              className="w-full rounded-md border px-3 py-2 text-left text-sm"
              style={{
                borderColor: active?.id === source.id ? 'var(--ink)' : 'var(--hairline)',
                background: 'var(--card)',
              }}
              onClick={() => setPreview(source.id)}
            >
              <span className="block font-medium">{source.filename}</span>
              <span className="block text-xs" style={{ color: 'var(--secondary)' }}>
                {source.citation} · Cited in 2 cards
              </span>
            </button>
          </li>
        ))}
      </ul>

      <label
        className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-dashed px-3 text-sm"
        style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}
      >
        + Scan Board / Upload PDF
        <input type="file" accept="image/*,.pdf" className="sr-only" />
      </label>

      <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
        <span>Source-Diff Check</span>
        <span className="text-xs" style={{ color: missing > 0 ? 'var(--red-pen-text)' : 'var(--secondary)' }}>
          {missing} missing
        </span>
      </div>

      {active && compact && (
        <div className="rounded border p-3 text-sm" style={{ borderColor: 'var(--hairline)', background: 'var(--card)' }}>
          <p className="font-medium">{active.title}</p>
          <p className="mt-2 text-xs" style={{ color: 'var(--secondary)' }}>
            {active.excerpt}
          </p>
        </div>
      )}

      <button
        type="button"
        className="mt-auto rounded-md px-3 py-3 text-left text-sm text-white"
        style={{ background: '#1C1B19' }}
        onClick={() => void copyPrompt()}
      >
        <span className="block font-semibold">{copied ? 'Copied Plain-Text Prompt' : 'Copy NotebookLM Prompt'}</span>
        <span className="mt-1 block text-[11px] text-[#E6E3DC]/80">
          Single continuous plain-text block locked to {hub.name} ({sources.length} source{sources.length === 1 ? '' : 's'})
        </span>
      </button>
    </aside>
  );
}
