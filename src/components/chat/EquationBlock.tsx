export function EquationBlock({ wordEquation, latex }: { wordEquation?: string; latex: string }) {
  return (
    <div className="my-2 rounded-[8px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#161513] px-3.5 py-2.5 space-y-1">
      {wordEquation && (
        <div className="text-xs text-[#57534C] dark:text-[#A39E93]">{wordEquation}</div>
      )}
      <code className="block font-mono text-sm font-medium text-[#1C1B19] dark:text-[#F0EDE6] overflow-x-auto">
        {latex}
      </code>
    </div>
  );
}
