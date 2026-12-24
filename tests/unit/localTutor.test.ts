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

  it('answers German Pepsin school question with a real location', () => {
    const de = buildLocalTutorReply({
      prompt: 'Wo wirkt Pepsin?',
      mode: 'Step-by-Step',
      lang: 'de',
    });
    expect(de.toLowerCase()).toContain('magen');
    expect(de.toLowerCase()).toContain('pepsin');
    expect(de).not.toMatch(/Schritt-für-Schritt/);
    expect(de).not.toMatch(/Ziel klären/);
  });

  it('honestly declines unknown topics instead of a fake template', () => {
    const de = buildLocalTutorReply({
      prompt: 'Was ist die Halbwertszeit von Technetium-99m im Schulversuch XY?',
      mode: 'Auto',
      lang: 'de',
    });
    expect(de).toMatch(/keine sichere Fachantwort|anmelden|Notiz|PDF/i);
    expect(de).not.toMatch(/Schritt-für-Schritt/);
    expect(de).not.toMatch(/Ziel klären: Was genau wird gefragt/);

    const en = buildLocalTutorReply({
      prompt: 'Derive the closed-form solution for obscure topic ZQ-17',
      mode: 'Auto',
      lang: 'en',
    });
    expect(en).toMatch(/do not have a reliable answer|sign in|upload/i);
    expect(en).not.toMatch(/Step-by-step for/i);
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
