import { ORIGIN_LABEL, type SourceOrigin } from "../../types/sources";
import type { LangMode } from "../../types/subjects";

export function SourceBadge({ origin, lang }: { origin: SourceOrigin; lang: LangMode }) {
  const label = lang === "DE" ? ORIGIN_LABEL[origin].de : ORIGIN_LABEL[origin].en;
  const weight =
    origin === "teacher" ? "1.0" : origin === "classmate" ? "0.6" : origin === "student_note" ? "0.4" : "0.35";
  return (
    <span
      className="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] tracking-wide"
      style={{
        borderColor: "var(--hairline)",
        color: origin === "teacher" ? "var(--ink)" : "var(--ink-secondary)",
      }}
    >
      {label} · {weight}
    </span>
  );
}
