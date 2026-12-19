import type { CoverageState } from "../../types/sources";

const LABEL: Record<CoverageState, string> = {
  missing: "Missing",
  mentioned: "Mentioned",
  explained: "Explained",
  practiced: "Practiced",
};

export function CoverageChip({ state }: { state: CoverageState }) {
  return (
    <span className="inline-flex items-center gap-1 text-[12px] muted">
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{
          background:
            state === "missing"
              ? "var(--red-pen)"
              : state === "mentioned"
                ? "var(--mistake-amber)"
                : "var(--correct-green)",
        }}
      />
      {LABEL[state]}
    </span>
  );
}
