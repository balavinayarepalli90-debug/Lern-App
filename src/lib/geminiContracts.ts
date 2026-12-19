import type { TutorMode } from "../types/chat";
import type { Source } from "../types/sources";
import { sortSourcesByWeight } from "./sourceRank";

export const F101_CONTRACT = `You propose at most 3 Grade 8 source-gap fill-ins as JSON.
Never invent topics outside the provided concept map or locked Lernzettel.
Never pick a provider that is not on the allowlist.
Never output scores, percentages, or Teacher DNA changes.
Never file a source.`;

export const F102_CONTRACT = `You return JSON only: { visibleText, spans, citation, sourceOrigin, step, echoSpans }.
Keep replies to 2-3 sentences unless mode is quick_answer.
spans must concatenate exactly to visibleText.
Max 6 marked spans. Never compute a grade, points, or Note.
In guide_me, never reveal the final numeric answer on the first hint.
If sources do not cover the question, say so and never mark a guess as must_know.`;

export function buildF102Prompt(input: {
  mode: TutorMode;
  langMode: "EN+DE" | "DE";
  studentMessage: string;
  sources: Source[];
}): string {
  const excerpts = sortSourcesByWeight(input.sources)
    .map((s) => `[${s.origin} ${s.citationLabel}] ${s.extractedText.slice(0, 400)}`)
    .join("\n");
  return `${F102_CONTRACT}\nMode: ${input.mode}\nLang: ${input.langMode}\nSources:\n${excerpts}\nStudent: ${input.studentMessage}`;
}

export async function requestGeminiJson(apiKey: string, prompt: string): Promise<unknown> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    },
  );
  if (!response.ok) throw new Error("Live tutor request failed");
  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty live tutor response");
  return JSON.parse(text) as unknown;
}
