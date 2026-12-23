import { describe, expect, it } from 'vitest';
import { createInitialAppState } from '@/data/seedData';
import { extractNoteSnippets, runLocalEncyclopediaCrossCheck } from '@/lib/encyclopediaCrossCheck';

describe('Notes × Encyclopedia subject isolation', () => {
  const seed = createInitialAppState();
  const bio = seed.subjects.find((s) => s.id === 'biology')!;
  const math = seed.subjects.find((s) => s.id === 'math')!;

  it('never cites Math (Duden Basiswissen Mathematik) on Biology queries or notes', () => {
    const bioNotes = extractNoteSnippets(bio.sources);
    const reportEn = runLocalEncyclopediaCrossCheck({
      subjectId: bio.id,
      subjectName: bio.name,
      unitName: bio.unitName,
      question: 'Explain Photosynthesis and Struktur-Funktions-Prinzip and Oberfläche',
      languageMode: 'en_de',
      notes: bioNotes,
    });

    expect(reportEn.encyclopediaSources.length).toBeGreaterThan(0);
    const combined = JSON.stringify(reportEn);
    expect(combined).toContain('Spektrum Lexikon der Biologie');
    expect(combined).not.toContain('Duden Basiswissen Mathematik');
    expect(combined).not.toContain('Lineare Funktionen');

    const reportDe = runLocalEncyclopediaCrossCheck({
      subjectId: bio.id,
      subjectName: bio.germanName,
      unitName: bio.unitName,
      question: 'Erkläre Photosynthese einfach anhand meiner Notizen',
      languageMode: 'de_only',
      notes: bioNotes,
    });
    expect(JSON.stringify(reportDe)).not.toContain('Duden Basiswissen Mathematik');
  });

  it('returns Math references for Math notes', () => {
    const mathNotes = extractNoteSnippets(math.sources);
    const report = runLocalEncyclopediaCrossCheck({
      subjectId: math.id,
      subjectName: math.name,
      unitName: math.unitName,
      question: 'Explain linear functions',
      languageMode: 'en_de',
      notes: mathNotes,
    });
    const combined = JSON.stringify(report);
    expect(combined).toContain('Duden Basiswissen Mathematik');
    expect(combined).not.toContain('Spektrum Lexikon der Biologie');
  });
});
