export type SpanKind = 'plain' | 'must_know' | 'mistake' | 'key_term' | 'correct';

export interface ChatSpan {
  text: string;
  kind: SpanKind | string;
  reason?: string;
}

export interface ValidatedSpan {
  text: string;
  kind: SpanKind;
  reason?: string;
}

export interface SpanValidationResult {
  rawText: string;
  spans: ValidatedSpan[];
  fallbackPlain: boolean;
  marksUnavailable: boolean;
  trimmed: boolean;
  retryMarks: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'student' | 'tutor';
  rawText: string;
  spans: ChatSpan[];
}
