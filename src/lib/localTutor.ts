/**
 * Local guest tutor: worked answers from notes / topic banks. No network.
 * Live Gemini stays behind signed-in /api/gemini.
 */

export type LocalTutorMode = 'Auto' | 'Step-by-Step' | 'Quick';
export type LocalTutorLang = 'en' | 'de';

export interface LocalNoteSnippet {
  title?: string;
  body: string;
  subject?: string;
}

function notesContext(notes: LocalNoteSnippet[], lang: LocalTutorLang, limit = 3): string {
  const usable = notes.map((n) => ({ ...n, body: n.body.trim() })).filter((n) => n.body.length > 0);
  if (usable.length === 0) return '';
  const picked = usable.slice(0, limit);
  if (lang === 'de') {
    return (
      '\n\nAus deinen Notizen:\n' +
      picked.map((n, i) => `${i + 1}. ${n.title ? `${n.title}: ` : ''}${n.body.slice(0, 280)}`).join('\n')
    );
  }
  return (
    '\n\nFrom your notes:\n' +
    picked.map((n, i) => `${i + 1}. ${n.title ? `${n.title}: ` : ''}${n.body.slice(0, 280)}`).join('\n')
  );
}

function matchNotes(prompt: string, notes: LocalNoteSnippet[]): LocalNoteSnippet[] {
  const tokens = prompt
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/i)
    .filter((t) => t.length > 3);
  if (tokens.length === 0) return notes.slice(0, 2);
  const scored = notes
    .map((n) => {
      const hay = `${n.title ?? ''} ${n.body} ${n.subject ?? ''}`.toLowerCase();
      const score = tokens.reduce((s, t) => (hay.includes(t) ? s + 1 : s), 0);
      return { n, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.length > 0 ? scored.map((x) => x.n) : notes.slice(0, 2);
}

function ohmReply(lang: LocalTutorLang, mode: LocalTutorMode, scope: string, noteBits: string): string {
  if (lang === 'de') {
    if (mode === 'Quick') {
      return `Ohmsches Gesetz: U = R × I (Spannung = Widerstand × Strom). Milliampere zuerst in Ampere umrechnen (1 mA = 0.001 A).${scope}${noteBits}`;
    }
    return [
      'Ohmsches Gesetz, Schritt für Schritt:',
      '1. Schreib die Formel: U = R × I. Gesucht ist oft R = U / I oder I = U / R.',
      '2. Einheit prüfen: Strom in Ampere (A), nicht mA. 250 mA = 0.25 A.',
      '3. Einsetzen und rechnen. Beispiel: U = 12 V, I = 0.25 A → R = 12 / 0.25 = 48 Ω.',
      '4. Antwortsatz: Der Widerstand beträgt 48 Ohm.',
      'Tipp: Wenn die Zahl „komisch“ groß oder winzig wirkt, hast du meist mA und A vertauscht.',
    ].join('\n') + scope + noteBits;
  }
  if (mode === 'Quick') {
    return `Ohm's Law: V = I × R (or U = R × I). Convert mA to A before dividing (1 mA = 0.001 A).${scope}${noteBits}`;
  }
  return [
    "Ohm's Law, worked steps:",
    '1. Write the formula: V = I × R. Rearrange to R = V / I or I = V / R as needed.',
    '2. Check units: current must be in amperes. 250 mA = 0.25 A.',
    '3. Substitute. Example: V = 12 V, I = 0.25 A → R = 12 / 0.25 = 48 Ω.',
    '4. Answer sentence: The resistance is 48 ohms.',
    'Tip: Wildly large or tiny results usually mean you mixed mA and A.',
  ].join('\n') + scope + noteBits;
}

function photoReply(lang: LocalTutorLang, mode: LocalTutorMode, scope: string, noteBits: string): string {
  if (lang === 'de') {
    if (mode === 'Quick') {
      return `Photosynthese: 6 CO₂ + 6 H₂O + Licht → C₆H₁₂O₆ + 6 O₂. Ort: Chloroplasten (Thylakoidmembran / Stroma).${scope}${noteBits}`;
    }
    return [
      'Photosynthese, Schritt für Schritt:',
      '1. Ort: Chloroplasten der Pflanzenzelle.',
      '2. Lichtreaktion (Thylakoide): Licht spaltet Wasser, O₂ entsteht, ATP und NADPH werden geladen.',
      '3. Dunkelreaktion / Calvin-Zyklus (Stroma): CO₂ wird mit ATP/NADPH zu Zucker (Glucose) aufgebaut.',
      '4. Bilanzgleichung: 6 CO₂ + 6 H₂O + Lichtenergie → C₆H₁₂O₆ + 6 O₂.',
      '5. Merksatz: Licht liefert Energie, Zucker speichert sie; Sauerstoff ist ein Nebenprodukt.',
    ].join('\n') + scope + noteBits;
  }
  if (mode === 'Quick') {
    return `Photosynthesis: 6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂. Site: chloroplasts (thylakoids / stroma).${scope}${noteBits}`;
  }
  return [
    'Photosynthesis, worked steps:',
    '1. Site: chloroplasts inside plant cells.',
    '2. Light reactions (thylakoids): light splits water, O₂ is released, ATP and NADPH are charged.',
    '3. Calvin cycle (stroma): CO₂ is fixed into sugar using ATP and NADPH.',
    '4. Overall: 6 CO₂ + 6 H₂O + light energy → C₆H₁₂O₆ + 6 O₂.',
    '5. Memory hook: light powers the cell; sugar stores the energy; oxygen is the by-product.',
  ].join('\n') + scope + noteBits;
}

function quizMeReply(lang: LocalTutorLang, topic: string, scope: string): string {
  if (lang === 'de') {
    return [
      `Kurzes Quiz zu „${topic}“:`,
      'Frage 1: Nenne die Kernformel oder Definition in einem Satz.',
      'Frage 2: Welcher typische Fehler passiert bei Einheiten oder Begriffen?',
      'Frage 3: Löse eine Mini-Aufgabe und schreib den Antwortsatz.',
      'Antworte Nummer für Nummer. Ich prüfe dann jeden Schritt.',
    ].join('\n') + scope;
  }
  return [
    `Quick quiz on "${topic}":`,
    'Q1: State the key formula or definition in one sentence.',
    'Q2: What is a common unit or wording mistake?',
    'Q3: Solve a mini problem and write the answer sentence.',
    'Reply numbered. I will check each step next.',
  ].join('\n') + scope;
}

function examPrepReply(lang: LocalTutorLang, topic: string, scope: string, noteBits: string): string {
  if (lang === 'de') {
    return [
      `Prüfungsplan zu „${topic}“:`,
      '1. Heute: Definition + Formel auswendig (5 Min).',
      '2. Danach: eine Rechen- oder Erkläraufgabe ohne Spickzettel (10 Min).',
      '3. Fehler notieren und morgen zuerst wiederholen.',
      '4. Vor der Probe: ein Blatt mit nur Formeln und Antwortsatz-Muster.',
      'Wenn du willst, starte ich jetzt mit Aufgabe 1.',
    ].join('\n') + scope + noteBits;
  }
  return [
    `Exam prep plan for "${topic}":`,
    '1. Today: memorize definition + formula (5 min).',
    '2. Then: one calculation or explain-task without notes (10 min).',
    '3. Log mistakes and review them first tomorrow.',
    '4. Before the test: one sheet with formulas and answer-sentence patterns only.',
    'Say the word and I will start with task 1.',
  ].join('\n') + scope + noteBits;
}

function genericWorked(
  prompt: string,
  mode: LocalTutorMode,
  lang: LocalTutorLang,
  scope: string,
  noteBits: string
): string {
  const topic = prompt.trim().slice(0, 80) || (lang === 'de' ? 'dein Thema' : 'your topic');
  if (mode === 'Quick') {
    return lang === 'de'
      ? `Kurzfassung zu „${topic}“: Zerlege die Frage in Definition, Formel/Regel und ein Mini-Beispiel. Schreib dann einen Antwortsatz.${scope}${noteBits}`
      : `Quick take on "${topic}": break it into definition, rule/formula, and one mini example. Finish with an answer sentence.${scope}${noteBits}`;
  }
  if (mode === 'Step-by-Step' || mode === 'Auto') {
    if (lang === 'de') {
      return [
        `Schritt-für-Schritt zu „${topic}“:`,
        '1. Ziel klären: Was genau wird gefragt (Definition, Rechnung, Vergleich)?',
        '2. Bekanntes sammeln: Größen, Formeln, Fachbegriffe aus deinen Notizen.',
        '3. Weg wählen: Formel umstellen oder Argument in 3 Sätzen gliedern.',
        '4. Ausführen und Einheiten / Fachwörter prüfen.',
        '5. Antwortsatz schreiben, der die Frage direkt beantwortet.',
        'Schreib Schritt 1 in einem Satz, dann gehen wir weiter.',
      ].join('\n') + scope + noteBits;
    }
    return [
      `Step-by-step on "${topic}":`,
      '1. Clarify the goal: definition, calculation, or comparison?',
      '2. Gather what you know: quantities, formulas, terms from your notes.',
      '3. Pick a path: rearrange a formula or outline a 3-sentence argument.',
      '4. Execute and check units / key terms.',
      '5. Write an answer sentence that directly answers the question.',
      'Write step 1 in one sentence and we continue.',
    ].join('\n') + scope + noteBits;
  }
  return (lang === 'de' ? `Ich habe „${topic}“ aufgenommen.` : `I have "${topic}".`) + scope + noteBits;
}

/**
 * Build a local tutor reply. Prefer note-grounded content; never call the network.
 */
export function buildLocalTutorReply(params: {
  prompt: string;
  mode: LocalTutorMode;
  lang: LocalTutorLang;
  subject?: string;
  notes?: LocalNoteSnippet[];
}): string {
  const prompt = params.prompt.trim();
  const lang = params.lang;
  const mode = params.mode;
  const subject = params.subject && params.subject !== 'ALL' ? params.subject : '';
  const scope =
    subject.length > 0
      ? lang === 'de'
        ? `\nFachfilter: ${subject}.`
        : `\nSubject filter: ${subject}.`
      : '';
  const notes = params.notes ?? [];
  const matched = matchNotes(prompt, notes);
  const noteBits = notesContext(matched, lang);

  const p = prompt.toLowerCase();
  if (p.includes('ohm') || p.includes('strom') || p.includes('widerstand') || p.includes('ampere')) {
    return ohmReply(lang, mode, scope, noteBits);
  }
  if (p.includes('photosynth') || p.includes('photosynthese') || p.includes('chloroplast')) {
    return photoReply(lang, mode, scope, noteBits);
  }
  if (
    p.includes('quiz me') ||
    p.includes('abfragen') ||
    p.includes('teste mich') ||
    p.startsWith('quiz ') ||
    (mode === 'Quick' && (p.includes('quiz') || p.includes('test')))
  ) {
    const topic = prompt.replace(/^(quiz me on|teste mich zu|abfragen:)\s*/i, '').slice(0, 60) || prompt.slice(0, 60);
    return quizMeReply(lang, topic, scope);
  }
  if (p.includes('plan my') || p.includes('prüfungsplan') || p.includes('exam prep') || p.includes('woche planen')) {
    return examPrepReply(lang, prompt.slice(0, 60), scope, noteBits);
  }
  if (matched.length > 0 && matched[0]!.body.length > 40) {
    const n = matched[0]!;
    if (lang === 'de') {
      return [
        `Aus deiner Notiz${n.title ? ` „${n.title}“` : ''}:`,
        n.body.slice(0, 420),
        '',
        mode === 'Quick'
          ? 'Kurz: Formuliere daraus Definition + ein Beispiel in zwei Sätzen.'
          : 'Schritt weiter: 1) Kernaussage in einem Satz. 2) Ein Beispiel. 3) Typischer Fehler.',
      ].join('\n') + scope;
    }
    return [
      `From your note${n.title ? ` "${n.title}"` : ''}:`,
      n.body.slice(0, 420),
      '',
      mode === 'Quick'
        ? 'Quick ask: turn that into a definition plus one example in two sentences.'
        : 'Next steps: 1) One-sentence core idea. 2) One example. 3) A common mistake.',
    ].join('\n') + scope;
  }
  return genericWorked(prompt, mode, lang, scope, noteBits);
}
