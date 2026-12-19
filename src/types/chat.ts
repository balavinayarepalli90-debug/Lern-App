import type { SourceOrigin } from "./sources";

export type SpanKind = "plain" | "must_know" | "mistake" | "key_term" | "correct";

export type TutorMode = "guide_me" | "quick_answer" | "teachers_way";

export interface ChatSpan {
  text: string;
  kind: SpanKind;
  reason?: string;
  citationId?: string;
}

export interface ChatMessage {
  id: string;
  role: "student" | "tutor" | "echo";
  rawText: string;
  spans: ChatSpan[];
  citation?: string;
  sourceOrigin?: SourceOrigin;
  step?: { current: number; total: number };
  echoOfMessageId?: string;
  isDemo?: boolean;
  fallbackPlain?: boolean;
  createdAt: string;
}

export interface UnderlineDeckDraft {
  id: string;
  front: string;
  back: string;
  kind: Exclude<SpanKind, "plain" | "correct">;
  citation?: string;
  origin: SourceOrigin;
  keep: boolean;
}

export interface TutorTurnJson {
  visibleText: string;
  spans: ChatSpan[];
  citation?: string;
  sourceOrigin?: SourceOrigin;
  step?: { current: number; total: number };
  echoSpans?: ChatSpan[];
}
