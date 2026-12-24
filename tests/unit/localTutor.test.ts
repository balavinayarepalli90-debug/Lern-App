import { describe, expect, it } from 'vitest';
import { buildLocalTutorReply } from '@/lib/localTutor';

describe('local guest tutor (BUG-07)', () => {
  it('returns worked Ohm steps in EN and DE without network', () => {
    const en = buildLocalTutorReply({
      prompt: "Explain Ohm's Law",
      mode: 'Step-by-Step',
      lang: 'en',
    });
    expect(en.toLowerCase()).toContain('ohm');
    expect(en).toMatch(/step|V =|formula/i);
    expect(en).not.toContain('—');

    const de = buildLocalTutorReply({
      prompt: 'Erkläre das Ohmsche Gesetz',
      mode: 'Step-by-Step',
      lang: 'de',
    });
    expect(de.toLowerCase()).toContain('ohm');
    expect(de).toMatch(/Schritt|Formel|U =/i);
    expect(de).not.toContain('—');
  });

  it('grounds answers in saved notes', () => {
    const reply = buildLocalTutorReply({
      prompt: 'What did I write about chloroplasts?',
      mode: 'Auto',
      lang: 'en',
      notes: [{ title: 'Bio', body: 'Chloroplasts run the light reactions on thylakoid membranes.' }],
    });
    expect(reply.toLowerCase()).toContain('chloroplast');
    expect(reply.toLowerCase()).toContain('thylakoid');
  });
});
