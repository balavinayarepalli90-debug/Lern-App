const REPLIES = ["Give me a hint", "Show an example", "Quiz me", "Explain simpler"] as const;

export function QuickReplyRow({
  hidden,
  onPick,
}: {
  hidden: boolean;
  onPick: (text: string) => void;
}) {
  if (hidden) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {REPLIES.map((reply) => (
        <button
          key={reply}
          type="button"
          className="tap rounded-full border px-3 text-sm"
          style={{ borderColor: "var(--hairline)" }}
          onClick={() => onPick(reply)}
        >
          {reply}
        </button>
      ))}
    </div>
  );
}
