import type { ToolId } from '../types';

export function HomeView({ onGo }: { onGo: (tool: ToolId) => void }) {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#57534C]">Lernheft</p>
      <h1 className="text-3xl font-semibold">What do you want to do?</h1>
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
    </div>
  );
}
