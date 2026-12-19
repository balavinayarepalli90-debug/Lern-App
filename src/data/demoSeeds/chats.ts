import type { ChatMessage } from "../../types/chat";
import type { SubjectId } from "../../types/subjects";
import { validateMessageSpans } from "../../lib/spanValidator";

function msg(
  partial: Omit<ChatMessage, "spans" | "createdAt"> & { spans: ChatMessage["spans"] },
): ChatMessage {
  const checked = validateMessageSpans(partial.rawText, partial.spans);
  return {
    ...partial,
    spans: checked.spans,
    fallbackPlain: checked.fallbackPlain,
    createdAt: "2026-12-18T16:00:00.000Z",
  };
}

export const DEMO_CHATS: Record<SubjectId, ChatMessage[]> = {
  physics: [
    msg({
      id: "phys-student-1",
      role: "student",
      rawText: "F = 25 * 4 = 100",
      spans: [{ text: "F = 25 * 4 = 100", kind: "plain" }],
      isDemo: true,
    }),
    msg({
      id: "phys-echo-1",
      role: "echo",
      echoOfMessageId: "phys-student-1",
      rawText: "F = 25 * 4 = 100",
      spans: [
        { text: "F = 25 * ", kind: "plain" },
        {
          text: "4",
          kind: "mistake",
          reason: "cm not converted to m",
          citationId: "src-phys-1",
        },
        { text: " = ", kind: "plain" },
        {
          text: "100",
          kind: "must_know",
          reason: "Always write unit N.",
          citationId: "src-phys-1",
        },
      ],
      citation: "[AB S. 2]",
      sourceOrigin: "teacher",
      step: { current: 2, total: 3 },
      isDemo: true,
    }),
    msg({
      id: "phys-tutor-1",
      role: "tutor",
      rawText:
        "Nice setup with F = D · s. Watch the missing cm to m conversion. Always convert cm to m and attach unit N.",
      spans: [
        { text: "Nice setup with ", kind: "plain" },
        { text: "F = D · s", kind: "correct", reason: "This part is right" },
        { text: ". Watch the missing ", kind: "plain" },
        { text: "cm to m conversion", kind: "mistake", reason: "cm not converted" },
        { text: ". Always convert cm to m and attach ", kind: "plain" },
        { text: "unit N", kind: "must_know", reason: "Required for full points" },
        { text: ".", kind: "plain" },
      ],
      citation: "[AB S. 2]",
      sourceOrigin: "teacher",
      step: { current: 2, total: 3 },
      isDemo: true,
    }),
  ],
  biology: [
    msg({
      id: "bio-student-1",
      role: "student",
      rawText: "The plant takes in stuff and makes food, then uses it.",
      spans: [{ text: "The plant takes in stuff and makes food, then uses it.", kind: "plain" }],
      isDemo: true,
    }),
    msg({
      id: "bio-echo-1",
      role: "echo",
      echoOfMessageId: "bio-student-1",
      rawText: "The plant takes in stuff and makes food, then uses it.",
      spans: [
        { text: "The plant takes in ", kind: "plain" },
        { text: "stuff", kind: "mistake", reason: "Use the exact Fachbegriff" },
        { text: " and makes food, then uses it.", kind: "plain" },
      ],
      isDemo: true,
    }),
    msg({
      id: "bio-tutor-1",
      role: "tutor",
      rawText:
        "Separate Beobachtung and Deutung into distinct lines. Name Chloroplast for Photosynthese. Zellatmung is still missing from your notes.",
      spans: [
        { text: "Separate ", kind: "plain" },
        { text: "Beobachtung", kind: "key_term" },
        { text: " and ", kind: "plain" },
        { text: "Deutung", kind: "key_term" },
        { text: " into distinct lines. Name ", kind: "plain" },
        { text: "Chloroplast", kind: "key_term" },
        { text: " for Photosynthese. Zellatmung is still missing from your notes.", kind: "plain" },
      ],
      citation: "[AB S. 1]",
      sourceOrigin: "teacher",
      isDemo: true,
    }),
  ],
  math: [
    msg({
      id: "math-student-1",
      role: "student",
      rawText: "9150",
      spans: [{ text: "9150", kind: "plain" }],
      isDemo: true,
    }),
    msg({
      id: "math-echo-1",
      role: "echo",
      echoOfMessageId: "math-student-1",
      rawText: "9150",
      spans: [{ text: "9150", kind: "mistake", reason: "Bare number without Rechenweg" }],
      isDemo: true,
    }),
    msg({
      id: "math-tutor-1",
      role: "tutor",
      rawText:
        "Bare number only. Write the full Rechenweg and check the sign of m. Height is falling, so Steigung is negative.",
      spans: [
        { text: "Bare number only. Write the full ", kind: "plain" },
        { text: "Rechenweg", kind: "must_know", reason: "The last part of the task is missing" },
        { text: " and check the sign of m. Height is falling, so ", kind: "plain" },
        { text: "Steigung", kind: "key_term" },
        { text: " is negative.", kind: "plain" },
      ],
      isDemo: true,
    }),
  ],
  german: [
    msg({
      id: "de-student-1",
      role: "student",
      rawText: "Ich finde das gut, weil ich das selbst erlebt habe.",
      spans: [{ text: "Ich finde das gut, weil ich das selbst erlebt habe.", kind: "plain" }],
      isDemo: true,
    }),
    msg({
      id: "de-echo-1",
      role: "echo",
      echoOfMessageId: "de-student-1",
      rawText: "Ich finde das gut, weil ich das selbst erlebt habe.",
      spans: [
        { text: "Ich finde", kind: "mistake", reason: "Repeated opener; language till" },
        { text: " das gut, weil ich das selbst erlebt habe.", kind: "plain" },
      ],
      isDemo: true,
    }),
    msg({
      id: "de-tutor-1",
      role: "tutor",
      rawText:
        "Clear stance, so Inhalt can stand. Name material M1 explicitly. Vary the opener after Ich finde.",
      spans: [
        { text: "Clear stance, so Inhalt can stand. Name material ", kind: "plain" },
        { text: "M1", kind: "must_know", reason: "Required for full points" },
        { text: " explicitly. Vary the opener after ", kind: "plain" },
        { text: "Ich finde", kind: "mistake", reason: "Language till: repeated opener" },
        { text: ".", kind: "plain" },
      ],
      citation: "[M1]",
      sourceOrigin: "teacher",
      isDemo: true,
    }),
  ],
  english: [
    msg({
      id: "en-student-1",
      role: "student",
      rawText: "I have lived here since 40 years.",
      spans: [{ text: "I have lived here since 40 years.", kind: "plain" }],
      isDemo: true,
    }),
    msg({
      id: "en-echo-1",
      role: "echo",
      echoOfMessageId: "en-student-1",
      rawText: "I have lived here since 40 years.",
      spans: [
        { text: "I ", kind: "plain" },
        { text: "have lived", kind: "correct", reason: "This part is right" },
        { text: " here ", kind: "plain" },
        { text: "since", kind: "mistake", reason: "since needs a start point" },
        { text: " 40 years.", kind: "plain" },
      ],
      isDemo: true,
    }),
    msg({
      id: "en-tutor-1",
      role: "tutor",
      rawText:
        "Verb have lived is fine. Watch since only. Use for with a duration and since with a start point.",
      spans: [
        { text: "Verb ", kind: "plain" },
        { text: "have lived", kind: "correct" },
        { text: " is fine. Watch ", kind: "plain" },
        { text: "since", kind: "mistake", reason: "Common test trap" },
        { text: " only. Use ", kind: "plain" },
        { text: "for", kind: "key_term" },
        { text: " with a duration and since with a start point.", kind: "plain" },
      ],
      isDemo: true,
    }),
  ],
  history: [
    msg({
      id: "hist-student-1",
      role: "student",
      rawText: "Children worked in factories and life was hard.",
      spans: [{ text: "Children worked in factories and life was hard.", kind: "plain" }],
      isDemo: true,
    }),
    msg({
      id: "hist-echo-1",
      role: "echo",
      echoOfMessageId: "hist-student-1",
      rawText: "Children worked in factories and life was hard.",
      spans: [
        { text: "Children worked in factories and life was hard.", kind: "mistake", reason: "The last part of the task is missing" },
      ],
      isDemo: true,
    }),
    msg({
      id: "hist-tutor-1",
      role: "tutor",
      rawText:
        "Good context for Kinderarbeit. Cite source author and year from M1 and name both required Folgen. Never leave the answer blank.",
      spans: [
        { text: "Good context for ", kind: "plain" },
        { text: "Kinderarbeit", kind: "key_term" },
        { text: ". Cite source author and year from ", kind: "plain" },
        { text: "M1", kind: "must_know", reason: "Required for full points" },
        { text: " and name both required ", kind: "plain" },
        { text: "Folgen", kind: "must_know", reason: "The last part of the task is missing" },
        { text: ". Never leave the answer blank.", kind: "plain" },
      ],
      isDemo: true,
    }),
  ],
  politische_bildung: [
    msg({
      id: "pb-student-1",
      role: "student",
      rawText: "The Bundestag does everything alone.",
      spans: [{ text: "The Bundestag does everything alone.", kind: "plain" }],
      isDemo: true,
    }),
    msg({
      id: "pb-echo-1",
      role: "echo",
      echoOfMessageId: "pb-student-1",
      rawText: "The Bundestag does everything alone.",
      spans: [
        { text: "The Bundestag does ", kind: "plain" },
        { text: "everything alone", kind: "mistake", reason: "Zustimmung laws need the Bundesrat" },
        { text: ".", kind: "plain" },
      ],
      isDemo: true,
    }),
    msg({
      id: "pb-tutor-1",
      role: "tutor",
      rawText:
        "Watch everything alone. On Zustimmungsgesetze, name both Bundestag and Bundesrat plus a concrete criterion.",
      spans: [
        { text: "Watch ", kind: "plain" },
        { text: "everything alone", kind: "mistake" },
        { text: ". On ", kind: "plain" },
        { text: "Zustimmungsgesetze", kind: "key_term" },
        { text: ", name both Bundestag and ", kind: "plain" },
        { text: "Bundesrat", kind: "must_know", reason: "Required for full points" },
        { text: " plus a concrete criterion.", kind: "plain" },
      ],
      isDemo: true,
    }),
  ],
  wat: [
    msg({
      id: "wat-student-1",
      role: "student",
      rawText: "The result is 84.50, so the price is 84.50 USD.",
      spans: [{ text: "The result is 84.50, so the price is 84.50 USD.", kind: "plain" }],
      isDemo: true,
    }),
    msg({
      id: "wat-echo-1",
      role: "echo",
      echoOfMessageId: "wat-student-1",
      rawText: "The result is 84.50, so the price is 84.50 USD.",
      spans: [
        { text: "The result is 84.50, so the price is 84.50 ", kind: "plain" },
        { text: "USD", kind: "mistake", reason: "Antwortsatz unit does not match the question" },
        { text: ".", kind: "plain" },
      ],
      isDemo: true,
    }),
    msg({
      id: "wat-tutor-1",
      role: "tutor",
      rawText:
        "Calculation and rate setup are correct. The closing sentence swaps EUR and USD. Match the Antwortsatz unit to the question asked.",
      spans: [
        { text: "Calculation and rate setup are ", kind: "plain" },
        { text: "correct", kind: "correct" },
        { text: ". The closing sentence swaps EUR and USD. Match the ", kind: "plain" },
        { text: "Antwortsatz", kind: "must_know", reason: "The last part of the task is missing" },
        { text: " unit to the question asked.", kind: "plain" },
      ],
      isDemo: true,
    }),
  ],
};

export const MUST_KNOW_SEED: Record<SubjectId, string[]> = {
  physics: [
    "Convert cm to m before calculating F = D · s.",
    "Always attach the unit N (Newton).",
    "Gewichtskraft: 60 kg × 10 N/kg = 600 N.",
  ],
  biology: [
    "Photosynthese: Kohlenstoffdioxid + Wasser → Glucose + Sauerstoff.",
    "Name Chloroplast and the role of light.",
  ],
  math: ["Write the full Rechenweg.", "A falling graph has negative Steigung."],
  german: ["Begründe with claim + weil + M1.", "Close a formal letter with Bitte and Grußformel."],
  english: ["Use for with a duration.", "Use since with a start point."],
  history: ["Cite M1 author and year.", "Name both required Folgen."],
  politische_bildung: ["On Zustimmungsgesetze name Bundestag and Bundesrat."],
  wat: ["Use the lesson definition of Währung.", "Match the Antwortsatz currency to the question."],
};
