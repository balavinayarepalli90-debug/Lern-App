import { useMemo, useState } from "react";
import type { SearchHit } from "../../lib/search";

export function QuickJumpModal({
  open,
  hitsFor,
  jumpBack,
  onClose,
  onPick,
}: {
  open: boolean;
  hitsFor: (query: string) => SearchHit[];
  jumpBack?: string;
  onClose: () => void;
  onPick: (hit: SearchHit) => void;
}) {
  const [query, setQuery] = useState("");
  const hits = useMemo(() => hitsFor(query), [hitsFor, query]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/20" aria-label="Close search" onClick={onClose} />
      <div className="paper-card relative z-10 w-full max-w-lg p-4">
        <input
          autoFocus
          className="w-full rounded-md border px-3 py-2"
          style={{ borderColor: "var(--hairline)", background: "var(--card)" }}
          placeholder="Search sources, Fachbegriffe, tests"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {jumpBack ? <p className="muted mt-3 text-sm">Jump back in · {jumpBack}</p> : null}
        <ul className="mt-3 max-h-72 space-y-1 overflow-auto">
          {hits.map((hit) => (
            <li key={`${hit.kind}-${hit.id}`}>
              <button type="button" className="w-full rounded-md px-2 py-2 text-left hover:underline" onClick={() => onPick(hit)}>
                <span className="text-sm">{hit.title}</span>
                <span className="muted ml-2 text-[12px]">
                  {hit.kind} · {hit.detail}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
