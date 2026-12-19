export function UnderlineLegend({ compact }: { compact?: boolean }) {
  return (
    <p className={`muted ${compact ? "text-[11px]" : "text-[12px]"} mt-2`}>
      <span className="underline-must_know">Must-know</span>
      {" · "}
      <span className="underline-mistake">Common mistake</span>
      {" · "}
      <span className="underline-key_term">Key term</span>
      {" · "}
      <span className="underline-correct">You got this</span>
    </p>
  );
}
