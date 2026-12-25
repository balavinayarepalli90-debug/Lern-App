import { describe, expect, it } from 'vitest';
import encyclopediaClient from '../../companion/encyclopedia-client.js';
import biology from '../../data/encyclopedias/biology.json';
import math from '../../data/encyclopedias/math.json';

describe('Companion encyclopedia client', () => {
  it('maps companion subject codes onto one book', () => {
    expect(encyclopediaClient.resolveSubject('BIO', 'Biology', 'Was ist Fotosynthese?')).toBe('biology');
    expect(encyclopediaClient.resolveSubject('PHYS', 'Physics', 'Ohmsches Gesetz')).toBe('physics');
    expect(encyclopediaClient.resolveSubject('PB', 'Politics', 'Grundgesetz')).toBe('politische_bildung');
    expect(encyclopediaClient.resolveSubject('GENERAL', 'All subjects', 'Was ist eine Halluzination beim Sprachmodell?')).toBe('ai');
    expect(encyclopediaClient.resolveSubject('BIO', 'Biology', 'Was ist eine Halluzination beim Sprachmodell?')).toBe('ai');
    expect(encyclopediaClient.resolveSubject('MATH', 'Mathematics', 'Was ist eine lineare Funktion?')).toBe('math');
  });

  it('finds Fotosynthese in Biology and does not search Math pages', () => {
    const bioHits = encyclopediaClient.searchBooks([biology], 'Fotosynthese Chloroplast', 3);
    expect(bioHits.length).toBeGreaterThan(0);
    expect(bioHits.every((hit: { subjectId: string }) => hit.subjectId === 'biology')).toBe(true);
    expect(bioHits.some((hit: { excerpt: string; page: number }) => /fotosynthese/i.test(hit.excerpt) || hit.page === 41)).toBe(true);
    const asked = encyclopediaClient.searchBooks([biology], 'Was ist Fotosynthese?', 3);
    expect(asked[0]?.page).not.toBe(13);
    expect(/fotosynthese|chloroplast/i.test(asked[0]?.excerpt || '') || asked[0]?.page === 16 || asked[0]?.page === 41).toBe(true);

    const mathHits = encyclopediaClient.searchBooks([math], 'lineare Funktion', 2);
    expect(mathHits[0]?.page).toBe(33);
    expect(JSON.stringify(bioHits)).not.toContain('Mathematik-Enzyklopädie');
  });

  it('checks notes against encyclopedia excerpts', () => {
    const hits = encyclopediaClient.searchBooks([biology], 'Fotosynthese Chloroplast Glucose', 2);
    const report = encyclopediaClient.crossCheckNotes(
      [{ text: 'Fotosynthese findet im Chloroplast statt und bildet Glucose.' }],
      hits,
      'de_only'
    );
    expect(report.summary).toMatch(/Enzyklopädie|Notizen/);
    expect(encyclopediaClient.isNotesCheck('Prüfe meine Notizen gegen die Enzyklopädie')).toBe(true);
  });
});
