import type {
  ChatSpan,
  ChatSpanValidationResult,
  F102ChatMessage,
  SpanKind,
  UnderlineKind,
  UnderlineSpan,
  ValidatedSpan,
} from '../types/chat';

const PRIORITY: Record<UnderlineKind, number> = {
  mistake: 4,
  must_know: 3,
  correct: 2,
  key_term: 1,
};

export interface SpanValidationResult {
  spans: UnderlineSpan[];
  dropped: number;
  reanchored: number;
}

function nfc(value: string): string {
  return value.normalize('NFC');
}

function findNearest(haystack: string, needle: string, around: number, window = 25): number {
  const from = Math.max(0, around - window);
  const to = Math.min(haystack.length, around + needle.length + window);
  const slice = haystack.slice(from, to);
  const local = slice.indexOf(needle);
  if (local >= 0) return from + local;
  return haystack.indexOf(needle);
}

export function validateSpans(text: string, spans: UnderlineSpan[]): SpanValidationResult {
  const source = nfc(text);
  let dropped = 0;
  let reanchored = 0;
  const accepted: UnderlineSpan[] = [];

  for (const raw of spans) {
    const spanText = nfc(raw.text);
    if (raw.start < 0 || raw.end > source.length || raw.end <= raw.start || !spanText) {
      dropped += 1;
      continue;
    }

    let start = raw.start;
    let end = raw.end;
    const sliced = source.slice(start, end);
    if (sliced !== spanText) {
      const found = findNearest(source, spanText, raw.start);
      if (found < 0) {
        dropped += 1;
        continue;
      }
      start = found;
      end = found + spanText.length;
      reanchored += 1;
    }

    if (start < 0 || end > source.length || end <= start) {
      dropped += 1;
      continue;
    }

    accepted.push({ ...raw, start, end, text: spanText });
  }

  accepted.sort((a, b) => a.start - b.start || PRIORITY[b.kind] - PRIORITY[a.kind]);

  const resolved: UnderlineSpan[] = [];
  for (const span of accepted) {
    const conflict = resolved.find((other) => span.start < other.end && span.end > other.start);
    if (!conflict) {
      resolved.push(span);
      continue;
    }
    if (PRIORITY[span.kind] > PRIORITY[conflict.kind]) {
      const index = resolved.indexOf(conflict);
      resolved.splice(index, 1, span);
    }
    dropped += 1;
  }

  resolved.sort((a, b) => a.start - b.start);
  return { spans: resolved, dropped, reanchored };
}

export interface TextToken {
  type: 'text' | 'span';
  text: string;
  span?: UnderlineSpan;
}

export function splitTextWithSpans(text: string, spans: UnderlineSpan[]): TextToken[] {
  const source = nfc(text);
  const { spans: safe } = validateSpans(source, spans);
  const tokens: TextToken[] = [];
  let cursor = 0;
  for (const span of safe) {
    if (span.start > cursor) {
      tokens.push({ type: 'text', text: source.slice(cursor, span.start) });
    }
    tokens.push({ type: 'span', text: source.slice(span.start, span.end), span });
    cursor = span.end;
  }
  if (cursor < source.length) {
    tokens.push({ type: 'text', text: source.slice(cursor) });
  }
  return tokens;
}

export function beatPlainText(beat: { type: string; text?: string; body?: string; title?: string; wordEquation?: string; latex?: string }): string {
  if (beat.type === 'definition_card') return `${beat.title ?? ''} ${beat.body ?? ''}`.trim();
  if (beat.type === 'equation_block') return `${beat.wordEquation ?? ''} ${beat.latex ?? ''}`.trim();
  return beat.text ?? '';
}

const CHAT_KINDS = new Set<SpanKind>(['plain', 'must_know', 'mistake', 'key_term', 'correct']);
const CHAT_MARKED = new Set<SpanKind>(['must_know', 'mistake', 'key_term', 'correct']);
const MAX_MARKED = 6;

export const DEFAULT_REASONS: Record<Exclude<SpanKind, 'plain'>, string> = {
  must_know: 'Required for full points',
  mistake: 'Common test trap',
  key_term: 'Fachbegriff',
  correct: 'You got this',
};

function isSpanKind(value: string): value is SpanKind {
  return CHAT_KINDS.has(value as SpanKind);
}

function joinText(spans: Array<{ text: string }>): string {
  return spans.map((span) => span.text).join('');
}

export function validateChatSpans(rawText: string, spans: ChatSpan[] | null | undefined): ChatSpanValidationResult {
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
    if (CHAT_MARKED.has(kind) && text.length === 0) continue;
    const next: ValidatedSpan = { text, kind };
    if (CHAT_MARKED.has(kind)) {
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
    if (!CHAT_MARKED.has(span.kind)) return span;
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

export function parseTutorPayload(payload: string, fallbackText: string): ChatSpanValidationResult {
  try {
    const parsed = JSON.parse(payload) as { rawText?: string; spans?: ChatSpan[] };
    const rawText = typeof parsed.rawText === 'string' ? parsed.rawText : fallbackText;
    return validateChatSpans(rawText, parsed.spans);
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

export function preserveStudentRawText(message: F102ChatMessage, echoSpans: ChatSpan[]): F102ChatMessage {
  const snapshot = message.rawText;
  validateChatSpans(snapshot, echoSpans);
  return { ...message, rawText: snapshot };
}

export function extractMustKnow(spans: ValidatedSpan[]): string[] {
  return spans.filter((span) => span.kind === 'must_know').map((span) => span.text);
}

export function demoModeAvailable(apiKey: string | null | undefined): boolean {
  return !apiKey;
}
