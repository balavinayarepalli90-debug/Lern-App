import type { SpanChatMessage, TutorMode } from "../types/chat";
import type { SubjectId } from "../types/subjects";
import { DEMO_CHATS } from "../data/demoSeeds/chats";
import { validateMessageSpans } from "./spanValidator";

function stamp(
  partial: Omit<SpanChatMessage, "createdAt" | "spans" | "fallbackPlain"> & { spans: SpanChatMessage["spans"] },
): SpanChatMessage {
  const checked = validateMessageSpans(partial.rawText, partial.spans);
  return {
    ...partial,
    spans: checked.spans,
    fallbackPlain: checked.fallbackPlain,
    createdAt: new Date().toISOString(),
  };
}

export function demoTurn(subject: SubjectId, studentText: string, mode: TutorMode): SpanChatMessage[] {
  const seeded = DEMO_CHATS[subject] ?? [];
  const studentSeed = seeded.find((m) => m.role === "student");
  if (studentSeed && studentText.trim() === studentSeed.rawText.trim()) {
    return seeded.filter((m) => m.role !== "student").map((m) => ({ ...m, id: `${m.id}-${Date.now()}` }));
  }

  const rawText =
    mode === "guide_me"
      ? "Start with the lesson rule, then the missing last part. I will not give the final number yet."
      : mode === "teachers_way"
        ? "Use the teacher sheet wording first. Name the Fachbegriff and finish with the required last part."
        : "Name the Fachbegriff, keep the working line, and finish the last required part.";

  return [
    stamp({
      id: `tutor-${Date.now()}`,
      role: "tutor",
      rawText,
      spans: [{ text: rawText, kind: "plain" }],
      isDemo: true,
    }),
  ];
}

export function studentMessage(text: string): SpanChatMessage {
  return stamp({
    id: `student-${Date.now()}`,
    role: "student",
    rawText: text,
    spans: [{ text, kind: "plain" }],
  });
}
