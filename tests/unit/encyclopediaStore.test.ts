import { describe, expect, it } from 'vitest';
import {
  encyclopediaHitsToSources,
  loadEncyclopediaIndex,
  searchEncyclopediaPages,
} from '@/lib/encyclopediaStore';
import { runLocalEncyclopediaCrossCheck } from '@/lib/encyclopediaCrossCheck';

describe('Encyclopedia RAG store', () => {
  it('loads the 11 school encyclopedias and the 4 original AI volumes', () => {
    const subjects = loadEncyclopediaIndex().map((entry) => entry.subjectId).sort();
    expect(subjects).toEqual([
      'ai_ethics',
      'ai_foundations',
      'ai_generative',
      'ai_learning',
      'biology',
      'english',
      'french',
      'geography',
      'german',
      'history',
      'ler',
      'math',
      'physics',
      'politische_bildung',
      'wat',
    ]);
  });

  it('searches the original AI encyclopedias without leaking school subjects', () => {
    const hits = searchEncyclopediaPages({
      subjectId: 'ki',
      query: 'Was ist eine Halluzination bei einem Sprachmodell?',
      limit: 4,
    });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((hit) => hit.subjectId.startsWith('ai_'))).toBe(true);
    expect(hits.some((hit) => hit.cardIds.includes('AI-03-03-01'))).toBe(true);
    expect(JSON.stringify(hits)).not.toContain('Biologie-Enzyklopädie');

    const bioHits = searchEncyclopediaPages({
      subjectId: 'biology',
      query: 'Halluzination Sprachmodell RAG',
      limit: 4,
    });
    expect(bioHits.every((hit) => hit.subjectId === 'biology')).toBe(true);
    expect(JSON.stringify(bioHits)).not.toContain('KI-Enzyklopädie');
  });

  it('maps companion subject codes without leaving the subject book', () => {
    const hits = searchEncyclopediaPages({
      subjectId: 'BIO',
      query: 'Fotosynthese Chloroplast',
      limit: 3,
    });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((hit) => hit.subjectId === 'biology')).toBe(true);
  });

  it('finds Fotosynthese pages in Biology and never returns Math pages', () => {
    const bioHits = searchEncyclopediaPages({
      subjectId: 'biology',
      query: 'Explain photosynthesis and chloroplasts',
      limit: 4,
    });
    expect(bioHits.length).toBeGreaterThan(0);
    expect(bioHits.every((hit) => hit.subjectId === 'biology')).toBe(true);
    expect(bioHits.some((hit) => hit.page === 41 || /fotosynthese/i.test(hit.excerpt))).toBe(true);
    expect(bioHits[0]?.cardIds.some((id) => id.split('-').length >= 4)).toBe(true);
    expect(bioHits[0]?.page).not.toBe(13);

    const asked = searchEncyclopediaPages({
      subjectId: 'biology',
      query: 'Was ist Fotosynthese?',
      limit: 3,
    });
    expect(asked[0]?.page).not.toBe(13);
    expect(/fotosynthese|chloroplast|photosynthese/i.test(`${asked[0]?.excerpt || ''} ${asked[0]?.page || ''}`) || asked[0]?.page === 16 || asked[0]?.page === 41).toBe(true);

    const leaked = searchEncyclopediaPages({
      subjectId: 'biology',
      query: 'lineare Funktion Ableitung',
      limit: 4,
    });
    expect(leaked.every((hit) => hit.subjectId === 'biology')).toBe(true);
    expect(JSON.stringify(leaked)).not.toContain('Mathematik-Enzyklopädie');

    const mathHits = searchEncyclopediaPages({
      subjectId: 'math',
      query: 'lineare Funktion',
      limit: 3,
    });
    expect(mathHits[0]?.page).toBe(33);
  });

  it('cites encyclopedia page numbers in the notes cross-check', () => {
    const hits = searchEncyclopediaPages({
      subjectId: 'biology',
      query: 'Fotosynthese Chloroplast Glucose',
      limit: 3,
    });
    expect(hits.some((hit) => hit.page === 41)).toBe(true);
    const sources = encyclopediaHitsToSources(hits, 'de_only');
    const report = runLocalEncyclopediaCrossCheck({
      subjectId: 'biology',
      subjectName: 'Biologie',
      unitName: 'Fotosynthese',
      question: 'Wo findet die Fotosynthese statt?',
      languageMode: 'de_only',
      notes: [
        {
          citation: 'Bioheft S. 4',
          fileName: 'Bioheft.pdf',
          text: 'Fotosynthese findet im Chloroplast statt und bildet Glucose.',
          formulas: [],
          terms: ['Fotosynthese', 'Chloroplast'],
        },
      ],
      liveEncyclopediaEntries: sources,
      engine: 'encyclopedia-live',
    });

    expect(report.engine).toBe('encyclopedia-live');
    expect(report.encyclopediaSources[0]?.title).toMatch(/Biologie-Enzyklopädie S\. \d+/);
    expect(JSON.stringify(report)).not.toContain('Duden Basiswissen Mathematik');
    expect(JSON.stringify(report)).not.toContain('Wikipedia (DE)');
  });
});
