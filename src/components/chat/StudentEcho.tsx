import type { SpanChatMessage } from "../../types/chat";
import type { AdaptiveMode, LangMode } from "../../types/subjects";
import { t } from "../../data/copy";
import { SpanText } from "./SpanText";
import { StepDots } from "./StepDots";
import { UnderlineLegend } from "./UnderlineLegend";

export function StudentEcho({
  message,
  lang,
  adaptive,
  showLegend,
  onCite,
}: {
  message: SpanChatMessage;
  lang: LangMode;
  adaptive: AdaptiveMode;
  showLegend?: boolean;
  onCite?: (citationId: string) => void;
}) {
  return (
    <article className="paper-card ml-auto max-w-[92%] p-3">
      <p className="text-[12px] muted">{t("yourStep", lang)}</p>
      {message.step ? <StepDots current={message.step.current} total={message.step.total} /> : null}
      <p className="sr-only">{message.rawText}</p>
      <SpanText spans={message.spans} adaptive={adaptive} onCite={onCite} />
      {showLegend ? <UnderlineLegend compact={adaptive === "focus"} /> : null}
      <p className="muted mt-2 text-[12px]">Tap any line to see why{message.citation ? ` · ${message.citation}` : ""}</p>
      <button type="button" className="tap mt-2 text-sm underline">
        Fix this step
      </button>
    </article>
  );
}
