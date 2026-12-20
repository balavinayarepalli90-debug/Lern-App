import { describe, expect, it } from 'vitest';
import { buildCleanShare, sharePayloadHasSensitiveFields, SHARE_PRIVACY_NOTICE } from '@/lib/cleanShare';

describe('Clean Study Share redaction', () => {
  it('strips grades, red-pen scores, Teacher DNA, and later chat messages', () => {
    const payload = buildCleanShare({
      id: 't1',
      title: 'Hooke step',
      date: '2026-12-19',
      answer: 'Convert cm to m.',
      laterMessages: ['secret later turn'],
      points: 19,
      note: 2,
      redPen: ['Einheit!'],
      teacherDna: ['Missing Unit'],
      studentName: '<student>',
      school: '<school>',
      drivePath: '/Lernheft_Backups/<class>/',
    });
    expect(payload).toEqual({
      title: 'Hooke step',
      date: '2026-12-19',
      answer: 'Convert cm to m.',
      privacyNotice: SHARE_PRIVACY_NOTICE,
    });
    expect(sharePayloadHasSensitiveFields(payload as unknown as Record<string, unknown>)).toBe(false);
    expect(payload).not.toHaveProperty('points');
    expect(payload).not.toHaveProperty('note');
    expect(payload).not.toHaveProperty('laterMessages');
    expect(JSON.stringify(payload)).not.toMatch(/Einheit|Missing Unit|later private/i);
  });
});
