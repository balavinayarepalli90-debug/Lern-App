import { useEffect } from "react";

export function SpanReasonPopover({
  reason,
  citationId,
  onCite,
  onClose,
}: {
  reason: string;
  citationId?: string;
  onCite?: (citationId: string) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <span
      className="absolute left-0 top-full z-20 mt-1 block w-56 rounded-md border p-2 text-left text-[12px] shadow-none"
      style={{ background: "var(--card)", borderColor: "var(--hairline)", color: "var(--ink)" }}
    >
      {reason}
      {citationId ? (
        <button
          type="button"
          className="mt-1 block underline"
          onClick={() => onCite?.(citationId)}
        >
          Open source
        </button>
      ) : null}
    </span>
  );
}
