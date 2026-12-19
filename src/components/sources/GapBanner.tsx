import type { LangMode } from "../../types/subjects";
import { t } from "../../data/copy";

export function GapBanner({
  hidden,
  lang,
  text,
  onOpen,
}: {
  hidden: boolean;
  lang: LangMode;
  text?: string;
  onOpen: () => void;
}) {
  if (hidden) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="tap mb-3 w-full rounded-md border px-3 py-2 text-left text-sm"
      style={{ borderColor: "var(--hairline)", color: "var(--red-pen)" }}
    >
      {text ?? t("gapBanner", lang)}
    </button>
  );
}
