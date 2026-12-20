import type { ChatMessage, ChatThread, ShareSnapshot } from '../types/chat';

const GRADE_RE = /\b(?:note|grade|punkte|points|lek)\s*[:=]?\s*\d+(?:[.,]\d+)?\b/gi;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PLACEHOLDER_RE = /<(?:student|friend|school|class)>/gi;
const ROOM_RE = /\bR\.\s*\d+\b/g;
const TEACHER_RE = /\bT-[A-Z]{2,4}\b/g;
const DNA_RE = /\bteacher dna\b/gi;

export interface RedactionOptions {
  cutoffMessageId: string;
  hideRooms?: boolean;
  hideTeachers?: boolean;
}

export interface RedactionResult {
  messages: ChatMessage[];
  redactedFields: string[];
  previewText: string;
}

function scrubText(input: string, options: RedactionOptions, fields: Set<string>): string {
  let text = input;
  if (EMAIL_RE.test(text)) {
    fields.add('email');
    text = text.replace(EMAIL_RE, '[redacted email]');
  }
  EMAIL_RE.lastIndex = 0;
  if (GRADE_RE.test(text)) {
    fields.add('grades');
    text = text.replace(GRADE_RE, '[redacted grade]');
  }
  GRADE_RE.lastIndex = 0;
  if (PLACEHOLDER_RE.test(text) || /student name|school name/i.test(text)) {
    fields.add('personal identifiers');
    text = text.replace(PLACEHOLDER_RE, '[redacted]');
  }
  PLACEHOLDER_RE.lastIndex = 0;
  if (DNA_RE.test(text)) {
    fields.add('Teacher DNA');
    text = text.replace(DNA_RE, '[redacted profile]');
  }
  DNA_RE.lastIndex = 0;
  if (options.hideRooms !== false && ROOM_RE.test(text)) {
    fields.add('room codes');
    text = text.replace(ROOM_RE, 'R. —');
  }
  ROOM_RE.lastIndex = 0;
  if (options.hideTeachers && TEACHER_RE.test(text)) {
    fields.add('teacher codes');
    text = text.replace(TEACHER_RE, 'T-—');
  }
  TEACHER_RE.lastIndex = 0;
  return text;
}

export function redactThread(thread: ChatThread, options: RedactionOptions): RedactionResult {
  const fields = new Set<string>();
  const cutoffIndex = thread.messages.findIndex((message) => message.id === options.cutoffMessageId);
  const kept = cutoffIndex >= 0 ? thread.messages.slice(0, cutoffIndex + 1) : thread.messages;
  if (kept.length < thread.messages.length) fields.add('later messages');

  const messages = kept.map((message) => ({
    ...message,
    rawText: scrubText(message.rawText, options, fields),
    beats: message.beats?.map((beat) => {
      if (beat.type === 'intro' || beat.type === 'wrap_up') {
        return { ...beat, text: scrubText(beat.text, options, fields) };
      }
      if (beat.type === 'definition_card') {
        return {
          ...beat,
          title: scrubText(beat.title, options, fields),
          body: scrubText(beat.body, options, fields),
          copyText: scrubText(beat.copyText, options, fields),
        };
      }
      return beat;
    }),
  }));

  const previewText = messages
    .map((message) => `${message.role === 'user' ? '<student>' : 'Tutor'}: ${message.rawText}`)
    .join('\n');

  return { messages, redactedFields: [...fields], previewText };
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 0;
  for (const byte of bytes) hash = (hash * 31 + byte) >>> 0;
  return hash.toString(16).padStart(8, '0');
}

export async function buildShareSnapshot(thread: ChatThread, cutoffMessageId: string): Promise<ShareSnapshot> {
  const redacted = redactThread(thread, { cutoffMessageId, hideRooms: true, hideTeachers: true });
  const createdAt = new Date().toISOString();
  const expires = new Date(Date.now() + 30 * 86400000).toISOString();
  const sha256 = await sha256Hex(redacted.previewText);
  return {
    snapshotId: `share-${sha256.slice(0, 12)}`,
    threadTitle: thread.title.replace(GRADE_RE, '[redacted grade]'),
    createdAt,
    expiresAt: expires,
    messageCutoffId: cutoffMessageId,
    redactedFields: redacted.redactedFields,
    sha256,
    previewText: redacted.previewText,
  };
}
