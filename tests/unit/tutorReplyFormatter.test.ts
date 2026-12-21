import { describe, expect, it } from 'vitest';
import { formatStructuredTutorReply } from '@/lib/tutorReplyFormatter';
import { createInitialAppState } from '@/data/seedData';

describe('formatStructuredTutorReply', () => {
  const seed = createInitialAppState();
  const bio = seed.subjects.find((s) => s.id === 'biology')!;
  const physics = seed.subjects.find((s) => s.id === 'physics')!;

  it('returns the structured Photosynthesis showcase for local fallback queries', () => {
    const reply = formatStructuredTutorReply({
      question: 'Explain Photosynthesis',
      rawReply: 'Plants convert sunlight, water, and carbon dioxide into glucose and oxygen.',
      subject: bio,
      citations: ['[Bio Heft S. 12]'],
      engine: 'local',
    });

    expect(reply.keyDefinition.title).toBe('Key Definition');
    expect(reply.keyDefinition.body.toLowerCase()).toContain('glucose');
    expect(reply.wordEquation?.text).toContain('glucose + oxygen');
    expect(reply.formulaLine?.text).toContain('6CO₂');
    expect(reply.wavyTerms.map((t) => t.term.toLowerCase())).toContain('chloroplasts');
    expect(reply.wavyTerms.map((t) => t.term.toLowerCase())).toContain('chlorophyll');
    expect(reply.sourceLabel).toBe('Biology Notes');
  });

  it('formats live Gemini and non-Photosynthesis subject replies cleanly', () => {
    const reply = formatStructuredTutorReply({
      question: 'What is Hooke law and Federkonstante?',
      rawReply:
        'Hooke law describes linear springs.\nF = D · s links force to extension.\nConvert cm to m before dividing.\nAlways end with an Antwortsatz including units.',
      subject: physics,
      citations: ['[Physik Blatt S. 4]'],
      engine: 'gemini',
    });

    expect(reply.intro).toContain('Hooke law');
    expect(reply.keyDefinition.title).toBe('Key Definition');
    expect(reply.keyDefinition.body).toContain('F = D · s');
    expect(reply.followUp).toContain('Antwortsatz');
    expect(reply.sourceLabel).toBe('Physik Blatt S. 4');
    expect(reply.wavyTerms.length).toBeGreaterThan(0);
    expect(reply.wavyTerms.map((t) => t.term.toLowerCase())).toContain('antwortsatz');
  });
});
