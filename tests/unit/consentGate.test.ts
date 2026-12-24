import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONSENT_STORAGE_KEY,
  ensureCloudAiConsent,
  isCloudAiPermitted,
  readDsgvoConsent,
  registerConsentRequester,
  saveDsgvoConsent,
} from '@/lib/consentGate';
import { askGroundedTutor, crossCheckNotesWithEncyclopedia } from '@/services/geminiService';
import { createInitialAppState } from '@/data/seedData';

vi.mock('@/services/cloudSync', () => ({
  getFirebaseIdToken: vi.fn(async () => 'test-id-token'),
}));

describe('Art. 8 DSGVO consent gate', () => {
  const seed = createInitialAppState();
  const bio = seed.subjects.find((s) => s.id === 'biology')!;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true, data: { reply: 'mock', citations: [] } }),
    })) as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('fails closed on a clean session with zero /api/gemini/* requests', async () => {
    expect(readDsgvoConsent()).toBeNull();
    expect(isCloudAiPermitted()).toBe(false);
    expect(await ensureCloudAiConsent()).toBe(false);

    const tutorRes = await askGroundedTutor({
      subject: bio,
      question: 'Explain Photosynthesis',
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    const ccRes = await crossCheckNotesWithEncyclopedia({
      subject: bio,
      question: 'Explain Photosynthesis',
      languageMode: 'en_de',
    });

    expect(tutorRes.engine).toBe('local');
    expect(ccRes.engine).toBe('local');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('blocks /api/gemini/* for guest_local and under_16_blocked modes', async () => {
    saveDsgvoConsent({
      mode: 'guest_local',
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: false,
      allowCloudAi: false,
    });
    expect(isCloudAiPermitted()).toBe(false);

    await askGroundedTutor({
      subject: bio,
      question: 'Photosynthesis',
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    await crossCheckNotesWithEncyclopedia({
      subject: bio,
      question: 'Photosynthesis',
      languageMode: 'en_de',
    });
    expect(globalThis.fetch).not.toHaveBeenCalled();

    saveDsgvoConsent({
      mode: 'under_16_blocked',
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: false,
      allowCloudAi: true, // normalized back to false
    });
    expect(readDsgvoConsent()?.allowCloudAi).toBe(false);
    expect(isCloudAiPermitted()).toBe(false);

    await askGroundedTutor({
      subject: bio,
      question: 'Photosynthesis',
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('locks under_16 (including legacy under_16_parent_consented) strictly to local-only (Option A)', () => {
    saveDsgvoConsent({
      mode: 'under_16_parent_consented',
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: true,
      allowCloudAi: true,
    });
    expect(readDsgvoConsent()?.mode).toBe('under_16_blocked');
    expect(readDsgvoConsent()?.allowCloudAi).toBe(false);
    expect(isCloudAiPermitted()).toBe(false);
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toContain('under_16_blocked');
  });

  it('allows /api/gemini/* calls when age_16_plus is confirmed and attaches consent + auth headers', async () => {
    saveDsgvoConsent({
      mode: 'age_16_plus',
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: false,
      allowCloudAi: true,
    });
    expect(isCloudAiPermitted()).toBe(true);

    await askGroundedTutor({
      subject: bio,
      question: 'Explain Photosynthesis',
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(url).toBe('/api/gemini/tutor');
    expect((init as RequestInit).headers).toMatchObject({
      'X-Lernheft-AI-Consent': 'granted',
      Authorization: 'Bearer test-id-token',
    });
  });

  it('does not call /api/gemini/* when consented but signed out', async () => {
    const { getFirebaseIdToken } = await import('@/services/cloudSync');
    vi.mocked(getFirebaseIdToken).mockResolvedValueOnce(null);

    saveDsgvoConsent({
      mode: 'age_16_plus',
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: false,
      allowCloudAi: true,
    });

    const tutorRes = await askGroundedTutor({
      subject: bio,
      question: 'Explain Photosynthesis',
      mode: 'quick_answer',
      adaptiveMode: 'builder',
      complexityOverride: 'my_grade',
      languageMode: 'en_de',
    });
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(tutorRes.engine).toBe('local');
    expect(tutorRes.notice).toMatch(/sign in|melde dich an/i);
  });

  it('dedupes concurrent requester prompts on clean session', async () => {
    const promptFn = vi.fn(async () => ({
      mode: 'guest_local' as const,
      decidedAt: new Date().toISOString(),
      parentalConsentConfirmed: false,
      allowCloudAi: false,
    }));
    const unregister = registerConsentRequester(promptFn);
    try {
      const [a, b] = await Promise.all([ensureCloudAiConsent(), ensureCloudAiConsent()]);
      expect(a).toBe(false);
      expect(b).toBe(false);
      expect(promptFn).toHaveBeenCalledTimes(1);
    } finally {
      unregister();
    }
  });
});
