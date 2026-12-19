import type { MasteryState, SubjectMeta } from "../../types/subjects";
import { masteryLabel } from "../../lib/mastery";

export interface UnitPathItem {
  id: string;
  title: string;
  mastery: MasteryState;
  current?: boolean;
}

export function UnitPathList({
  subject,
  items,
  onContinue,
}: {
  subject: SubjectMeta;
  items: UnitPathItem[];
  onContinue: (id: string) => void;
}) {
  const current = items.find((i) => i.current) ?? items[0];
  return (
    <section>
      <h2 className="world-a-heading text-xl">Unit path</h2>
      <ul className="mt-3 space-y-1">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between border-l-2 px-3 py-2"
            style={{
              borderColor: item.current ? subject.accent : "transparent",
              background: item.current ? "var(--card)" : "transparent",
            }}
          >
            <span>{item.title}</span>
            <span className="muted text-[12px] uppercase tracking-wide">
              {masteryLabel(item.mastery)}
              {item.current ? " · current" : ""}
            </span>
          </li>
        ))}
      </ul>
      {current ? (
        <button
          type="button"
          className="tap mt-4 rounded-md border px-3"
          style={{ borderColor: "var(--ink)" }}
          onClick={() => onContinue(current.id)}
        >
          Continue → {current.title}
        </button>
      ) : null}
    </section>
  );
}
