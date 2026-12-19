import type { LangMode } from "../../types/subjects";
import { t } from "../../data/copy";

export function CleanShareSheet({
  title,
  body,
  lang,
  onClose,
}: {
  title: string;
  body: string;
  lang: LangMode;
  onClose: () => void;
}) {
  const date = new Date().toLocaleDateString("de-DE");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="paper-card w-full max-w-lg p-4">
        <h3 className="world-a-heading">{title}</h3>
        <p className="muted text-[12px]">{date}</p>
        <p className="mt-3 text-sm leading-6">{body}</p>
        <p className="mt-3 border-t pt-3 text-sm" style={{ borderColor: "var(--hairline)" }}>
          {t("sharePrivacy", lang)}
        </p>
        <button type="button" className="tap mt-4 rounded-md border px-3" style={{ borderColor: "var(--hairline)" }} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
