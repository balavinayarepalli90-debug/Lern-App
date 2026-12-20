import type { ChatMessage, ChatSpan, SpanKind, SpanValidationResult, ValidatedSpan } from '../types/chat';

const KINDS = new Set<SpanKind>(['plain', 'must_know', 'mistake', 'key_term', 'correct']);
const MARKED = new Set<SpanKind>(['must_know', 'mistake', 'key_term', 'correct']);
const MAX_MARKED = 6;

export const DEFAULT_REASONS: Record<Exclude<SpanKind, 'plain'>, string> = {
  must_know: 'Required for full points',
  mistake: 'Common test trap',
  key_term: 'Fachbegriff',
  correct: 'You got this',
};

function isSpanKind(value: string): value is SpanKind {
  return KINDS.has(value as SpanKind);
}

function joinText(spans: Array<{ text: string }>): string {
  return spans.map((span) => span.text).join('');
}

export function validateSpans(rawText: string, spans: ChatSpan[] | null | undefined): SpanValidationResult {
  const safeRaw = rawText ?? '';
  if (!Array.isArray(spans)) {
    return {
      rawText: safeRaw,
      spans: [{ text: safeRaw, kind: 'plain' }],
      fallbackPlain: true,
      marksUnavailable: true,
      trimmed: false,
      retryMarks: true,
    };
  }

  const normalized: ValidatedSpan[] = [];
  for (const span of spans) {
    const text = typeof span?.text === 'string' ? span.text : '';
    const kindRaw = typeof span?.kind === 'string' ? span.kind : 'plain';
    const kind: SpanKind = isSpanKind(kindRaw) ? kindRaw : 'plain';
    if (MARKED.has(kind) && text.length === 0) continue;
    const next: ValidatedSpan = { text, kind };
    if (MARKED.has(kind)) {
      next.reason = span.reason && span.reason.trim() ? span.reason : DEFAULT_REASONS[kind as Exclude<SpanKind, 'plain'>];
    }
    normalized.push(next);
  }

  if (joinText(normalized) !== safeRaw) {
    return {
      rawText: safeRaw,
      spans: [{ text: safeRaw, kind: 'plain' }],
      fallbackPlain: true,
      marksUnavailable: false,
      trimmed: false,
      retryMarks: false,
    };
  }

  let marked = 0;
  let trimmed = false;
  const capped = normalized.map((span) => {
    if (!MARKED.has(span.kind)) return span;
    marked += 1;
    if (marked > MAX_MARKED) {
      trimmed = true;
      return { text: span.text, kind: 'plain' as const };
    }
    return span;
  });

  return {
    rawText: safeRaw,
    spans: capped,
    fallbackPlain: false,
    marksUnavailable: false,
    trimmed,
    retryMarks: false,
  };
}

export function parseTutorPayload(payload: string, fallbackText: string): SpanValidationResult {
  try {
    const parsed = JSON.parse(payload) as { rawText?: string; spans?: ChatSpan[] };
    const rawText = typeof parsed.rawText === 'string' ? parsed.rawText : fallbackText;
    return validateSpans(rawText, parsed.spans);
  } catch {
    return {
      rawText: fallbackText,
      spans: [{ text: fallbackText, kind: 'plain' }],
      fallbackPlain: true,
      marksUnavailable: true,
      trimmed: false,
      retryMarks: true,
    };
  }
}

export function preserveStudentRawText(message: ChatMessage, echoSpans: ChatSpan[]): ChatMessage {
  const snapshot = message.rawText;
  validateSpans(snapshot, echoSpans);
  return { ...message, rawText: snapshot };
}

export function extractMustKnow(spans: ValidatedSpan[]): string[] {
  return spans.filter((span) => span.kind === 'must_know').map((span) => span.text);
}

export function demoModeAvailable(apiKey: string | null | undefined): boolean {
  return !apiKey;
}
