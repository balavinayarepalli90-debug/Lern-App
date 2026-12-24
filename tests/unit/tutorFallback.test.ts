import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialAppState } from '@/data/seedData';
import { saveDsgvoConsent } from '@/lib/consentGate';
import { askGroundedTutor } from '@/services/geminiService';
import { formatStructuredTutorReply } from '@/lib/tutorReplyFormatter';

vi.mock('@/services/cloudSync', () => ({
  getFirebaseIdToken: vi.fn(async () => 'test-id-token'),
}));

describe('Consented cloud fallback for Explain Photosynthesis (RL-R3-P1-04)', () => {
  const seed = createInitialAppState();
  const bio = seed.subjects.find((s) => s.id === 'biology')!;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('returns an on-topic Photosynthesis reply in 16+ consented mode when server falls back to local engine (EN & DE)', async () => {
    saveDsgvoConsent({
      mode: 'age_16_plus',
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: false,
      allowCloudAi: true,
    });

    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        ok: true,
        engine: 'local',
        data: {
          reply:
            'Photosynthesis is how plants turn sunlight into stored energy inside chloroplasts. Equation: 6 CO₂ + 6 H₂O + sunlight → C₆H₁₂O₆ + 6 O₂.',
          citations: ['[Biology Notes]'],
          diagramHint: 'Biology: Photosynthesis',
        },
      }),
    })) as unknown as typeof fetch;

    const enRes = await askGroundedTutor({
      subject: bio,
      question: 'Explain Photosynthesis simply from my notes',
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });

    expect(enRes.engine).toBe('local');
    const enFormatted = formatStructuredTutorReply({
      question: 'Explain Photosynthesis simply from my notes',
      rawReply: enRes.data.reply,
      subject: bio,
      citations: enRes.data.citations,
      engine: enRes.engine,
      languageMode: 'en_de',
    });

    const enCombined = `${enFormatted.intro} ${enFormatted.keyDefinition.body} ${enFormatted.formulaLine?.text ?? ''}`;
    expect(enCombined.toLowerCase()).toContain('photosynthesis');
    expect(enCombined.toLowerCase()).toContain('chloroplast');
    expect(enCombined).not.toContain('Protokoll 1');
    expect(enCombined.toLowerCase()).not.toContain('gemini_api_key');

    const deFormatted = formatStructuredTutorReply({
      question: 'Erkläre Photosynthese einfach anhand meiner Notizen',
      rawReply: enRes.data.reply,
      subject: bio,
      citations: enRes.data.citations,
      engine: enRes.engine,
      languageMode: 'de_only',
    });

    const deCombined = `${deFormatted.intro} ${deFormatted.keyDefinition.body} ${deFormatted.formulaLine?.text ?? ''}`;
    expect(deCombined.toLowerCase()).toContain('photosynthese');
    expect(deCombined.toLowerCase()).toContain('chloroplasten');
    expect(deCombined).not.toContain('Protokoll 1');
  });

  it('keeps local-only guest and under-16 modes on-topic for Photosynthesis with zero network calls', async () => {
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    for (const mode of ['guest_local', 'under_16_blocked'] as const) {
      saveDsgvoConsent({
        mode,
        decidedAt: new Date().toISOString(),
        parentalConsentConfirmed: false,
        allowCloudAi: false,
      });

      const res = await askGroundedTutor({
        subject: bio,
        question: 'Explain Photosynthesis simply from my notes',
        mode: 'quick_answer',
        adaptiveMode: 'builder',
        complexityOverride: 'my_grade',
        languageMode: 'en_de',
      });

      expect(res.engine).toBe('local');
      const formatted = formatStructuredTutorReply({
        question: 'Explain Photosynthesis simply from my notes',
        rawReply: res.data.reply,
        subject: bio,
        citations: res.data.citations,
        engine: res.engine,
        languageMode: 'en_de',
      });
      expect(formatted.intro.toLowerCase()).toContain('photosynthesis');
      expect(formatted.intro).not.toContain('Protokoll 1');
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
