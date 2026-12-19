import type { ChatSpan, SpanKind } from "../types/chat";

const VALID_KINDS = new Set<SpanKind>(["plain", "must_know", "mistake", "key_term", "correct"]);

export const DEFAULT_REASONS: Record<Exclude<SpanKind, "plain">, string> = {
  must_know: "Required for full points",
  mistake: "Common test trap",
  key_term: "Fachbegriff from the lesson",
  correct: "This part is right",
};

export const MAX_MARKED_SPANS = 6;

export interface SpanValidationResult {
  spans: ChatSpan[];
  fallbackPlain: boolean;
  trimmedCount: number;
}

function isSpanKind(value: unknown): value is SpanKind {
  return typeof value === "string" && VALID_KINDS.has(value as SpanKind);
}

export function validateMessageSpans(rawText: string, candidate: unknown): SpanValidationResult {
  if (!Array.isArray(candidate) || candidate.length === 0) {
    return { spans: [{ text: rawText, kind: "plain" }], fallbackPlain: true, trimmedCount: 0 };
  }

  const normalized: ChatSpan[] = [];
  let markedSeen = 0;
  let trimmedCount = 0;

  for (const item of candidate) {
    if (!item || typeof item !== "object" || typeof (item as { text?: unknown }).text !== "string") {
      return { spans: [{ text: rawText, kind: "plain" }], fallbackPlain: true, trimmedCount: 0 };
    }
    const text = (item as { text: string }).text;
    const rawKind = (item as { kind?: unknown }).kind;
    if (!isSpanKind(rawKind)) {
      return { spans: [{ text: rawText, kind: "plain" }], fallbackPlain: true, trimmedCount: 0 };
    }
    if (rawKind !== "plain" && text.trim().length === 0) continue;
    if (rawKind !== "plain") {
      if (markedSeen >= MAX_MARKED_SPANS) {
        normalized.push({ text, kind: "plain" });
        trimmedCount += 1;
      } else {
        markedSeen += 1;
        const reasonRaw = (item as { reason?: unknown }).reason;
        const reason =
          typeof reasonRaw === "string" && reasonRaw.trim()
            ? reasonRaw.trim()
            : DEFAULT_REASONS[rawKind];
        const citationRaw = (item as { citationId?: unknown }).citationId;
        normalized.push({
          text,
          kind: rawKind,
          reason,
          citationId: typeof citationRaw === "string" ? citationRaw : undefined,
        });
      }
    } else {
      normalized.push({ text, kind: "plain" });
    }
  }

  const joined = normalized.map((s) => s.text).join("");
  if (joined.trim() !== rawText.trim()) {
    return { spans: [{ text: rawText, kind: "plain" }], fallbackPlain: true, trimmedCount: 0 };
  }

  return { spans: normalized, fallbackPlain: false, trimmedCount };
}

export function parseTutorJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}
