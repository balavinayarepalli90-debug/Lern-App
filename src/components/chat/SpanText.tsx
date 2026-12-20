import { useState } from "react";
import type { ChatSpan } from "../../types/chat";
import type { AdaptiveMode } from "../../types/subjects";
import { SpanReasonPopover } from "./SpanReasonPopover";

function visibleKind(span: ChatSpan, adaptive: AdaptiveMode, mustKnowUsed: { n: number }): ChatSpan["kind"] {
  if (adaptive !== "explorer" || span.kind === "plain") return span.kind;
  if (span.kind === "key_term") return "key_term";
  if (span.kind === "must_know" && mustKnowUsed.n === 0) {
    mustKnowUsed.n += 1;
    return "must_know";
  }
  return "plain";
}

export function SpanText({
  spans,
  adaptive,
  onCite,
}: {
  spans: ChatSpan[];
  adaptive: AdaptiveMode;
  onCite?: (citationId: string) => void;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const mustKnowUsed = { n: 0 };

  return (
    <span className="chat-body">
      {spans.map((span, index) => {
        const kind = visibleKind(span, adaptive, mustKnowUsed);
        if (kind === "plain") return <span key={`${span.text}-${index}`}>{span.text}</span>;
        return (
          <span key={`${span.text}-${index}`} className="relative inline">
            <button
              type="button"
              className={`underline-${kind} bg-transparent p-0`}
              aria-label={`${kind.replace("_", " ")}, ${span.reason ?? ""}`}
              onClick={() => setOpen(open === index ? null : index)}
              onMouseEnter={() => setOpen(index)}
            >
              {span.text}
            </button>
            {open === index ? (
              <SpanReasonPopover
                reason={span.reason ?? ""}
                citationId={span.citationId}
                onCite={onCite}
                onClose={() => setOpen(null)}
              />
            ) : null}
          </span>
        );
      })}
    </span>
  );
}
