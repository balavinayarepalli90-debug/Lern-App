import { describe, expect, it } from 'vitest';
import { liveAiSignInPromptMessage } from '@/lib/liveAiAuth';

describe('liveAiSignInPromptMessage', () => {
  it('returns English and German sign-in prompts without em-dashes', () => {
    const en = liveAiSignInPromptMessage(false);
    const de = liveAiSignInPromptMessage(true);
    expect(en).toBe('Please sign in to use live AI.');
    expect(de).toBe('Bitte melde dich an, um Live-KI zu nutzen.');
    expect(en).not.toMatch(/\u2014|\u2013/);
    expect(de).not.toMatch(/\u2014|\u2013/);
  });
});
