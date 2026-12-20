import type { ToolId } from '../types';

export function HomeView({
  onGo,
  gapPending,
  onOpenSources,
}: {
  onGo: (tool: ToolId) => void;
  gapPending: boolean;
  onOpenSources: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">Lernheft</p>
      {gapPending ? (
        <button
          type="button"
          className="w-full rounded border border-[#E6E3DC] bg-white p-4 text-left dark:border-[#33302A] dark:bg-[#1F1E1B]"
          onClick={onOpenSources}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-[#C62828]">Source gap · Biology</p>
          <p className="mt-1 text-lg">Zellatmung missing against Grade 8 map</p>
          <p className="mt-2 text-sm text-[#57534C]">Open sources</p>
        </button>
      ) : (
        <div className="rounded border border-[#E6E3DC] bg-white p-4 dark:border-[#33302A] dark:bg-[#1F1E1B]">
          <p>Continue with the next quiet study step.</p>
        </div>
      )}
      <div className="grid gap-3">
        <button type="button" className="min-h-[72px] rounded border border-[#E6E3DC] bg-white px-4 text-left text-lg dark:border-[#33302A] dark:bg-[#1F1E1B]" onClick={() => onGo('flow')}>
          Drop school notes
        </button>
        <button type="button" className="min-h-[72px] rounded border border-[#E6E3DC] bg-white px-4 text-left text-lg dark:border-[#33302A] dark:bg-[#1F1E1B]" onClick={() => onGo('workspace')}>
          Practice today
        </button>
        <button type="button" className="min-h-[72px] rounded border border-[#E6E3DC] bg-white px-4 text-left text-lg dark:border-[#33302A] dark:bg-[#1F1E1B]" onClick={() => onGo('probe')}>
          Check my test
        </button>
      </div>
      <p className="text-sm text-[#57534C]">Scan · Practice · Quiz · Exam prep · Spickzettel</p>
    </div>
  );
}
