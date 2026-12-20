import type { SourceOrigin } from "./sources";

export type SpanKind = "plain" | "must_know" | "mistake" | "key_term" | "correct";

export type TutorMode = "guide_me" | "quick_answer" | "teachers_way";

export interface ChatSpan {
  text: string;
  kind: SpanKind;
  reason?: string;
  citationId?: string;
}

export interface SpanChatMessage {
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

export type SubjectCode =
  | "Ph"
  | "Ma"
  | "Deu"
  | "Eng"
  | "Ges"
  | "Bio"
  | "Sp"
  | "FRZ"
  | "PB"
  | "Geo"
  | "LER"
  | "Rel";

export type UnderlineKind = "key_term" | "must_know" | "mistake" | "correct";

export type SourceKind = "teacher_source" | "ai_added_source";

export type StreamState = "idle" | "streaming" | "stopped" | "error";

export type ThemeMode = "light" | "dark" | "print";

export type LanguageMode = "DE" | "EN" | "BILINGUAL";

export interface SourceCitation {
  sourceId: string;
  label: string;
  kind: SourceKind;
  page?: number;
  verified: boolean;
}

export interface UnderlineSpan {
  id: string;
  target: "tutor" | "student";
  beatId: string;
  start: number;
  end: number;
  text: string;
  kind: UnderlineKind;
  reason: string;
  citation?: SourceCitation;
  flashcardReady?: boolean;
  echoNote?: string;
}

export type MessageBeat =
  | { id: string; type: "intro"; text: string }
  | { id: string; type: "definition_card"; title: string; body: string; copyText: string }
  | { id: string; type: "equation_block"; wordEquation?: string; latex: string }
  | { id: string; type: "wrap_up"; text: string };

export interface DefinitionCard {
  id: string;
  title: string;
  body: string;
  copyText: string;
  citation?: SourceCitation;
}

export interface FormulaBlock {
  id: string;
  wordEquation?: string;
  latex: string;
}

export interface StudentEcho {
  quotedExcerpt: string;
  correctCount: number;
  mistakeCount: number;
  missingNote?: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  role: "user" | "tutor";
  createdAt: string;
  rawText: string;
  beats?: MessageBeat[];
  spans: UnderlineSpan[];
  echo?: StudentEcho;
  citations: SourceCitation[];
  suggestSpickzettel: boolean;
  status: "streaming" | "complete" | "aborted" | "error";
  feedback?: "up" | "down" | null;
}

export interface ChatThread {
  id: string;
  title: string;
  subject: SubjectCode;
  unitId?: string;
  updatedAt: string;
  messages: ChatMessage[];
  languageMode: LanguageMode;
}

export interface ShareSnapshot {
  snapshotId: string;
  threadTitle: string;
  createdAt: string;
  expiresAt: string;
  messageCutoffId: string;
  redactedFields: string[];
  sha256: string;
  previewText: string;
}

export interface FlashcardNote {
  id: string;
  front: string;
  back: string;
  subject: SubjectCode;
  sourceSpanId?: string;
  createdAt: string;
}

export interface TutorBeat {
  intro: string;
  definition: DefinitionCard;
  formula?: FormulaBlock;
  wrapUp: string;
  citation: SourceCitation;
}
