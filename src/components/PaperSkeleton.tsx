export function PaperSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-4" aria-busy="true" aria-label="Loading study view">
      <div className="h-4 w-40 rounded bg-[#E6E3DC] dark:bg-[#33302A]" />
      <div className="h-40 rounded border border-[#E6E3DC] bg-white dark:border-[#33302A] dark:bg-[#1F1E1B]" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-24 rounded border border-[#E6E3DC] bg-white dark:border-[#33302A] dark:bg-[#1F1E1B]" />
        <div className="h-24 rounded border border-[#E6E3DC] bg-white dark:border-[#33302A] dark:bg-[#1F1E1B]" />
      </div>
    </div>
  );
}
