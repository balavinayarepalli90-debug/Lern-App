import type { GapSuggestion } from "../../types/sources";
import type { LangMode } from "../../types/subjects";
import { t } from "../../data/copy";

export function SourcePreviewSheet({
  gap,
  lang,
  onClose,
}: {
  gap: GapSuggestion;
  lang: LangMode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/20 p-4 md:items-center">
      <div className="paper-card w-full max-w-lg p-4" role="dialog" aria-modal="true">
        <p className="text-[12px] muted">
          {gap.providerName} · Grade {gap.gradeBand} · Tier {gap.trustTier}
        </p>
        <h3 className="world-a-heading mt-1 text-lg">{gap.title}</h3>
        <p className="mt-3 text-sm leading-6">{gap.previewExcerpt}</p>
        <p className="mt-3 border-t pt-3 text-sm" style={{ borderColor: "var(--hairline)", color: "var(--red-pen)" }}>
          {t("previewWarning", lang)}
        </p>
        {gap.trustTier === 4 ? (
          <p className="muted mt-2 text-sm">Summary, not teacher sheet.</p>
        ) : null}
        <button type="button" className="tap mt-4 rounded-md border px-3" style={{ borderColor: "var(--hairline)" }} onClick={onClose}>
          Close preview
        </button>
      </div>
    </div>
  );
}
