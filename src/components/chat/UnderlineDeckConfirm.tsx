import type { UnderlineDeckDraft } from "../../types/chat";

export function UnderlineDeckConfirm({
  cards,
  onToggle,
  onSave,
  onClose,
}: {
  cards: UnderlineDeckDraft[];
  onToggle: (id: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="paper-card w-full max-w-lg p-4">
        <h3 className="world-a-heading">Underlines to flashcards</h3>
        <p className="muted mt-1 text-sm">{cards.filter((c) => c.keep).length} cards · saved as New</p>
        <ul className="mt-3 space-y-2">
          {cards.map((card) => (
            <li key={card.id} className="flex items-start justify-between gap-2 border-b pb-2" style={{ borderColor: "var(--hairline)" }}>
              <div>
                <p className="text-sm">{card.front}</p>
                <p className="muted text-[12px]">
                  {card.origin === "ai_added" ? "AI-added" : "Teacher"} {card.citation ?? ""}
                </p>
              </div>
              <button type="button" className="text-sm underline" onClick={() => onToggle(card.id)}>
                {card.keep ? "Drop" : "Keep"}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2">
          <button type="button" className="tap rounded-md border px-3" style={{ borderColor: "var(--ink)" }} onClick={onSave}>
            Save cards
          </button>
          <button type="button" className="tap rounded-md border px-3" style={{ borderColor: "var(--hairline)" }} onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
