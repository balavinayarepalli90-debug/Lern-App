import { describe, expect, it } from 'vitest';
import { DEMO_THREADS } from '../data/demoFixtures';
import { redactThread } from './shareRedactor';
import type { ChatThread } from '../types/chat';

describe('shareRedactor', () => {
  it('strips grades, placeholders, and later messages', () => {
    const base = DEMO_THREADS.Bio!;
    const thread: ChatThread = {
      ...base,
      messages: [
        ...base.messages,
        {
          id: 'later',
          threadId: base.id,
          role: 'user',
          createdAt: '2026-12-19T10:00:00.000Z',
          rawText: 'My grade: 2 and <school> notes from <student>',
          spans: [],
          citations: [],
          suggestSpickzettel: false,
          status: 'complete',
        },
        {
          id: 'after',
          threadId: base.id,
          role: 'user',
          createdAt: '2026-12-19T11:00:00.000Z',
          rawText: 'secret later turn',
          spans: [],
          citations: [],
          suggestSpickzettel: false,
          status: 'complete',
        },
      ],
    };
    const result = redactThread(thread, { cutoffMessageId: 'later', hideRooms: true, hideTeachers: true });
    expect(result.messages.some((message) => message.rawText.includes('secret later turn'))).toBe(false);
    expect(result.previewText).not.toMatch(/grade:\s*2/i);
    expect(result.previewText).not.toContain('<school>');
    expect(result.redactedFields).toEqual(expect.arrayContaining(['later messages', 'grades', 'personal identifiers']));
  });
});
