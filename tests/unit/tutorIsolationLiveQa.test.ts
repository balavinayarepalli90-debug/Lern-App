import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialAppState } from '@/data/seedData';
import { saveDsgvoConsent } from '@/lib/consentGate';
import { askGroundedTutor } from '@/services/geminiService';
import { formatStructuredTutorReply } from '@/lib/tutorReplyFormatter';
import {
  clarifyReply,
  isGibberishQuestion,
  shouldRenderPhotosynthesisCard,
} from '@/lib/tutorGuards';

describe('Tutor isolation & live-QA guards (RL-W4-001 / RL-W4-002)', () => {
  const seed = createInitialAppState();
  const bio = seed.subjects.find((s) => s.id === 'biology')!;
  const physics = seed.subjects.find((s) => s.id === 'physics')!;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    saveDsgvoConsent({
      mode: 'guest_local',
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: false,
      allowCloudAi: false,
    });
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('does not render Photosynthesis cards for Physics', () => {
    expect(shouldRenderPhotosynthesisCard('Explain photosynthesis', 'physics', 'Physik')).toBe(
      false
    );
    expect(shouldRenderPhotosynthesisCard('Explain photosynthesis', 'biology', 'Biologie')).toBe(
      true
    );

    const formatted = formatStructuredTutorReply({
      question: 'Explain photosynthesis',
      rawReply: 'Hooke law remnant',
      subject: physics,
      citations: ['[Physics]'],
      engine: 'local',
      languageMode: 'en_de',
    });
    const blob = `${formatted.intro} ${formatted.keyDefinition.body}`.toLowerCase();
    expect(blob).not.toContain('chloroplast');
    expect(formatted.wordEquation?.text ?? '').not.toMatch(/glucose/i);
  });

  it('clarifies gibberish instead of dumping a lab protocol', async () => {
    expect(isGibberishQuestion('asdf qwerty')).toBe(true);
    const res = await askGroundedTutor({
      subject: bio,
      question: 'asdf qwerty',
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    expect(res.data.reply).toBe(clarifyReply(false));
    expect(res.data.reply).not.toMatch(/Protokoll\s*1/i);
    expect(res.notice ?? '').not.toMatch(/GEMINI_API_KEY/i);
  });

  it('answers Newton on biology subject without photosynthesis dump', async () => {
    const res = await askGroundedTutor({
      subject: bio,
      question: "Explain Newton's first law",
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    const lower = res.data.reply.toLowerCase();
    expect(lower).toMatch(/newton|inertia/);
    expect(lower).not.toContain('photosynthesis');
    expect(lower).not.toContain('chloroplast');
    expect(res.data.reply).not.toMatch(/Protokoll\s*1/i);
  });

  it("answers Hooke's law without Newton's first law text", async () => {
    const res = await askGroundedTutor({
      subject: physics,
      question: "Explain Hooke's law",
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    const lower = res.data.reply.toLowerCase();
    expect(lower).toMatch(/hooke|spring|feder/);
    expect(lower).not.toMatch(/newton's first|inertia|trägheit/);
  });

  it('cross-check prompt does not open with a raw Protokoll dump', async () => {
    const res = await askGroundedTutor({
      subject: bio,
      question: 'Cross-check my notes',
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    expect(res.data.reply).not.toMatch(/^Protokoll\s*\d/i);
    expect(res.data.reply.toLowerCase()).toMatch(/checking|encyclopedia|notes/);
  });
});
