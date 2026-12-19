import { useState } from "react";
import type { GapSuggestion } from "../../types/sources";
import type { LangMode, SubjectId } from "../../types/subjects";
import { subjectById } from "../../types/subjects";
import { t } from "../../data/copy";
import { SourcePreviewSheet } from "./SourcePreviewSheet";

export function GapApprovalCard({
  gap,
  index,
  total,
  lang,
  onPreview,
  onAdd,
  onSkip,
}: {
  gap: GapSuggestion;
  index: number;
  total: number;
  lang: LangMode;
  onPreview?: () => void;
  onAdd: () => void;
  onSkip: () => void;
}) {
  const [preview, setPreview] = useState(false);
  const subject = subjectById(gap.subject as SubjectId);

  return (
    <article className="paper-card mb-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12px] uppercase tracking-wide" style={{ color: "var(--red-pen)" }}>
          Source gap · {subject.name} · {gap.missingSubtopic}
        </p>
        <p className="text-[12px] muted">
          {index} of {total}
        </p>
      </div>
      <h3 className="world-a-heading mt-2 text-lg">{gap.title}</h3>
      <p className="muted mt-1 text-[12px]">
        AI-ADDED · TIER {gap.trustTier} · {gap.providerName}
      </p>
      <p className="mt-3 text-sm leading-6">
        Why it helps your grade: {gap.whyItHelpsGrade}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="tap rounded-md border px-3"
          style={{ borderColor: "var(--hairline)" }}
          onClick={() => {
            onPreview?.();
            setPreview(true);
          }}
        >
          {t("preview", lang)}
        </button>
        <button
          type="button"
          className="tap rounded-md border px-3"
          style={{ borderColor: "var(--ink)", background: "var(--ink)", color: "var(--card)" }}
          onClick={onAdd}
        >
          {t("add", lang)}
        </button>
        <button
          type="button"
          className="tap rounded-md border px-3"
          style={{ borderColor: "var(--hairline)" }}
          onClick={onSkip}
        >
          {t("skip", lang)}
        </button>
      </div>
      <p className="muted mt-3 text-[12px]">Zero silent adds · Undo available immediately after Add</p>
      {preview ? <SourcePreviewSheet gap={gap} lang={lang} onClose={() => setPreview(false)} /> : null}
    </article>
  );
}
