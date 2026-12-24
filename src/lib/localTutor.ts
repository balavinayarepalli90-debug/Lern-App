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

type TopicHit = {
  id: string;
  test: (p: string) => boolean;
  reply: (lang: LocalTutorLang, mode: LocalTutorMode, scope: string, noteBits: string) => string;
};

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
  if (tokens.length === 0) return [];
  const scored = notes
    .map((n) => {
      const hay = `${n.title ?? ''} ${n.body} ${n.subject ?? ''}`.toLowerCase();
      const score = tokens.reduce((s, t) => (hay.includes(t) ? s + 1 : s), 0);
      return { n, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.map((x) => x.n);
}

function ohmReply(lang: LocalTutorLang, mode: LocalTutorMode, scope: string, noteBits: string): string {
  if (lang === 'de') {
    if (mode === 'Quick') {
      return `Ohmsches Gesetz: U = R × I (Spannung = Widerstand × Strom). Milliampere zuerst in Ampere umrechnen (1 mA = 0.001 A).${scope}${noteBits}`;
    }
    return (
      [
        'Ohmsches Gesetz, Schritt für Schritt:',
        '1. Schreib die Formel: U = R × I. Gesucht ist oft R = U / I oder I = U / R.',
        '2. Einheit prüfen: Strom in Ampere (A), nicht mA. 250 mA = 0.25 A.',
        '3. Einsetzen und rechnen. Beispiel: U = 12 V, I = 0.25 A → R = 12 / 0.25 = 48 Ω.',
        '4. Antwortsatz: Der Widerstand beträgt 48 Ohm.',
        'Tipp: Wenn die Zahl „komisch“ groß oder winzig wirkt, hast du meist mA und A vertauscht.',
      ].join('\n') +
      scope +
      noteBits
    );
  }
  if (mode === 'Quick') {
    return `Ohm's Law: V = I × R (or U = R × I). Convert mA to A before dividing (1 mA = 0.001 A).${scope}${noteBits}`;
  }
  return (
    [
      "Ohm's Law, worked steps:",
      '1. Write the formula: V = I × R. Rearrange to R = V / I or I = V / R as needed.',
      '2. Check units: current must be in amperes. 250 mA = 0.25 A.',
      '3. Substitute. Example: V = 12 V, I = 0.25 A → R = 12 / 0.25 = 48 Ω.',
      '4. Answer sentence: The resistance is 48 ohms.',
      'Tip: Wildly large or tiny results usually mean you mixed mA and A.',
    ].join('\n') +
    scope +
    noteBits
  );
}

function photoReply(lang: LocalTutorLang, mode: LocalTutorMode, scope: string, noteBits: string): string {
  if (lang === 'de') {
    if (mode === 'Quick') {
      return `Photosynthese: 6 CO₂ + 6 H₂O + Licht → C₆H₁₂O₆ + 6 O₂. Ort: Chloroplasten (Thylakoidmembran / Stroma).${scope}${noteBits}`;
    }
    return (
      [
        'Photosynthese, Schritt für Schritt:',
        '1. Ort: Chloroplasten der Pflanzenzelle.',
        '2. Lichtreaktion (Thylakoide): Licht spaltet Wasser, O₂ entsteht, ATP und NADPH werden geladen.',
        '3. Dunkelreaktion / Calvin-Zyklus (Stroma): CO₂ wird mit ATP/NADPH zu Zucker (Glucose) aufgebaut.',
        '4. Bilanzgleichung: 6 CO₂ + 6 H₂O + Lichtenergie → C₆H₁₂O₆ + 6 O₂.',
        '5. Merksatz: Licht liefert Energie, Zucker speichert sie; Sauerstoff ist ein Nebenprodukt.',
      ].join('\n') +
      scope +
      noteBits
    );
  }
  if (mode === 'Quick') {
    return `Photosynthesis: 6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂. Site: chloroplasts (thylakoids / stroma).${scope}${noteBits}`;
  }
  return (
    [
      'Photosynthesis, worked steps:',
      '1. Site: chloroplasts inside plant cells.',
      '2. Light reactions (thylakoids): light splits water, O₂ is released, ATP and NADPH are charged.',
      '3. Calvin cycle (stroma): CO₂ is fixed into sugar using ATP and NADPH.',
      '4. Overall: 6 CO₂ + 6 H₂O + light energy → C₆H₁₂O₆ + 6 O₂.',
      '5. Memory hook: light powers the cell; sugar stores the energy; oxygen is the by-product.',
    ].join('\n') +
    scope +
    noteBits
  );
}

function pepsinReply(lang: LocalTutorLang, mode: LocalTutorMode, scope: string, noteBits: string): string {
  if (lang === 'de') {
    if (mode === 'Quick') {
      return `Pepsin wirkt im Magen. Es spaltet Proteine (Eiweiße) in kürzere Peptide. Optimal im sauren Milieu (Magensäure, etwa pH 1–3).${scope}${noteBits}`;
    }
    return (
      [
        'Antwort: Pepsin wirkt im Magen.',
        '1. Ort: Magenschleimhaut bildet Pepsinogen; im Magenlumen wird daraus aktives Pepsin.',
        '2. Aufgabe: Pepsin ist eine Proteinase. Es spaltet Eiweiße in kürzere Peptide.',
        '3. Bedingung: Es braucht saures Milieu (Salzsäure, ungefähr pH 1–3). Im neutralen Dünndarm ist Pepsin kaum aktiv.',
        '4. Antwortsatz: Pepsin wirkt im Magen und spaltet dort Proteine.',
        'Abgrenzung: Im Dünndarm wirken später Trypsin und andere Enzyme weiter.',
      ].join('\n') +
      scope +
      noteBits
    );
  }
  if (mode === 'Quick') {
    return `Pepsin acts in the stomach. It breaks proteins into shorter peptides and needs acidic conditions (about pH 1–3).${scope}${noteBits}`;
  }
  return (
    [
      'Answer: Pepsin works in the stomach.',
      '1. Site: chief cells release pepsinogen; acid in the stomach lumen activates it to pepsin.',
      '2. Job: pepsin is a protease. It cleaves proteins into shorter peptides.',
      '3. Condition: it needs an acidic milieu (roughly pH 1–3). It is barely active in the neutral small intestine.',
      '4. Answer sentence: Pepsin acts in the stomach and digests proteins there.',
      'Contrast: later enzymes such as trypsin continue digestion in the small intestine.',
    ].join('\n') +
    scope +
    noteBits
  );
}

function mitosisReply(lang: LocalTutorLang, mode: LocalTutorMode, scope: string, noteBits: string): string {
  if (lang === 'de') {
    if (mode === 'Quick') {
      return `Mitose: Kernteilung in zwei genetisch gleiche Tochterkerne (Prophase, Metaphase, Anaphase, Telophase), danach oft Zytokinese.${scope}${noteBits}`;
    }
    return (
      [
        'Mitose, kurz und prüfungstauglich:',
        '1. Ziel: zwei Tochterzellen mit dem gleichen Chromosomensatz.',
        '2. Phasen: Prophase → Metaphase → Anaphase → Telophase.',
        '3. Danach: Zytokinese teilt das Zytoplasma.',
        '4. Antwortsatz: Bei der Mitose entstehen zwei genetisch gleiche Tochterkerne.',
      ].join('\n') +
      scope +
      noteBits
    );
  }
  if (mode === 'Quick') {
    return `Mitosis: nuclear division into two genetically identical daughter nuclei (PMAT), usually followed by cytokinesis.${scope}${noteBits}`;
  }
  return (
    [
      'Mitosis, exam-ready:',
      '1. Goal: two daughter cells with the same chromosome set.',
      '2. Phases: prophase → metaphase → anaphase → telophase.',
      '3. Then: cytokinesis splits the cytoplasm.',
      '4. Answer sentence: Mitosis produces two genetically identical daughter nuclei.',
    ].join('\n') +
    scope +
    noteBits
  );
}

function pythagorasReply(lang: LocalTutorLang, mode: LocalTutorMode, scope: string, noteBits: string): string {
  if (lang === 'de') {
    if (mode === 'Quick') {
      return `Satz des Pythagoras (rechtwinkliges Dreieck): a² + b² = c², wobei c die Hypotenuse ist.${scope}${noteBits}`;
    }
    return (
      [
        'Satz des Pythagoras, Schritt für Schritt:',
        '1. Nur im rechtwinkligen Dreieck. c ist die Hypotenuse (längste Seite gegenüber dem rechten Winkel).',
        '2. Formel: a² + b² = c².',
        '3. Beispiel: a = 3, b = 4 → c² = 9 + 16 = 25 → c = 5.',
        '4. Antwortsatz: Nach Pythagoras gilt a² + b² = c².',
      ].join('\n') +
      scope +
      noteBits
    );
  }
  if (mode === 'Quick') {
    return `Pythagorean theorem (right triangle): a² + b² = c², where c is the hypotenuse.${scope}${noteBits}`;
  }
  return (
    [
      'Pythagorean theorem, worked steps:',
      '1. Only for right triangles. c is the hypotenuse (longest side opposite the right angle).',
      '2. Formula: a² + b² = c².',
      '3. Example: a = 3, b = 4 → c² = 9 + 16 = 25 → c = 5.',
      '4. Answer sentence: By Pythagoras, a² + b² = c².',
    ].join('\n') +
    scope +
    noteBits
  );
}

function quizMeReply(lang: LocalTutorLang, topic: string, scope: string): string {
  if (lang === 'de') {
    return (
      [
        `Kurzes Quiz zu „${topic}“:`,
        'Frage 1: Nenne die Kernformel oder Definition in einem Satz.',
        'Frage 2: Welcher typische Fehler passiert bei Einheiten oder Begriffen?',
        'Frage 3: Löse eine Mini-Aufgabe und schreib den Antwortsatz.',
        'Antworte Nummer für Nummer. Ich prüfe dann jeden Schritt.',
      ].join('\n') + scope
    );
  }
  return (
    [
      `Quick quiz on "${topic}":`,
      'Q1: State the key formula or definition in one sentence.',
      'Q2: What is a common unit or wording mistake?',
      'Q3: Solve a mini problem and write the answer sentence.',
      'Reply numbered. I will check each step next.',
    ].join('\n') + scope
  );
}

function examPrepReply(lang: LocalTutorLang, topic: string, scope: string, noteBits: string): string {
  if (lang === 'de') {
    return (
      [
        `Prüfungsplan zu „${topic}“:`,
        '1. Heute: Definition + Formel auswendig (5 Min).',
        '2. Danach: eine Rechen- oder Erkläraufgabe ohne Spickzettel (10 Min).',
        '3. Fehler notieren und morgen zuerst wiederholen.',
        '4. Vor der Probe: ein Blatt mit nur Formeln und Antwortsatz-Muster.',
        'Wenn du willst, starte ich jetzt mit Aufgabe 1.',
      ].join('\n') +
      scope +
      noteBits
    );
  }
  return (
    [
      `Exam prep plan for "${topic}":`,
      '1. Today: memorize definition + formula (5 min).',
      '2. Then: one calculation or explain-task without notes (10 min).',
      '3. Log mistakes and review them first tomorrow.',
      '4. Before the test: one sheet with formulas and answer-sentence patterns only.',
      'Say the word and I will start with task 1.',
    ].join('\n') +
    scope +
    noteBits
  );
}

function honestDecline(prompt: string, lang: LocalTutorLang, scope: string): string {
  const topic = prompt.trim().slice(0, 80);
  if (lang === 'de') {
    return [
      `Dazu habe ich als Gast-Tutor gerade keine sichere Fachantwort parat („${topic}“).`,
      'Was du tun kannst:',
      '1. Eine kurze Notiz oder PDF dazu hochladen, dann erkläre ich daraus Schritt für Schritt.',
      '2. Dich anmelden, wenn du die Live-KI mit deinen Quellen nutzen willst.',
      '3. Die Frage enger stellen (Ort, Formel, Definition), falls es ein Standard-Schulthema ist.',
    ].join('\n') + scope;
  }
  return [
    `As a guest tutor I do not have a reliable answer for “${topic}” right now.`,
    'What you can do:',
    '1. Upload a short note or PDF on the topic, and I will explain from that step by step.',
    '2. Sign in if you want live AI grounded in your sources.',
    '3. Narrow the question (place, formula, definition) if it is a standard school topic.',
  ].join('\n') + scope;
}

const TOPIC_BANK: TopicHit[] = [
  {
    id: 'ohm',
    test: (p) =>
      p.includes('ohm') ||
      p.includes('ohmsch') ||
      ((p.includes('strom') || p.includes('widerstand') || p.includes('ampere')) &&
        (p.includes('spann') || p.includes('gesetz') || p.includes('u =') || p.includes('v ='))),
    reply: ohmReply,
  },
  {
    id: 'photo',
    test: (p) => p.includes('photosynth') || p.includes('photosynthese') || p.includes('chloroplast'),
    reply: photoReply,
  },
  {
    id: 'pepsin',
    test: (p) =>
      p.includes('pepsin') ||
      (p.includes('magen') && (p.includes('enzym') || p.includes('eiweiß') || p.includes('protein') || p.includes('wirkt'))),
    reply: pepsinReply,
  },
  {
    id: 'mitosis',
    test: (p) => p.includes('mitose') || p.includes('mitosis') || p.includes('zellteilung'),
    reply: mitosisReply,
  },
  {
    id: 'pythagoras',
    test: (p) => p.includes('pythagoras') || p.includes('hypotenuse') || (p.includes('a²') && p.includes('b²')),
    reply: pythagorasReply,
  },
];

/**
 * Build a local tutor reply. Prefer note-grounded content; never call the network.
 * Unknown topics get an honest decline instead of a fake template.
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

  for (const topic of TOPIC_BANK) {
    if (topic.test(p)) return topic.reply(lang, mode, scope, noteBits);
  }

  if (
    p.includes('quiz me') ||
    p.includes('abfragen') ||
    p.includes('teste mich') ||
    p.startsWith('quiz ') ||
    (mode === 'Quick' && (p.includes('quiz') || p.includes('test')))
  ) {
    const topic =
      prompt.replace(/^(quiz me on|teste mich zu|abfragen:)\s*/i, '').slice(0, 60) || prompt.slice(0, 60);
    return quizMeReply(lang, topic, scope);
  }
  if (p.includes('plan my') || p.includes('prüfungsplan') || p.includes('exam prep') || p.includes('woche planen')) {
    return examPrepReply(lang, prompt.slice(0, 60), scope, noteBits);
  }

  if (matched.length > 0 && matched[0]!.body.length > 40) {
    const n = matched[0]!;
    if (lang === 'de') {
      return (
        [
          `Aus deiner Notiz${n.title ? ` „${n.title}“` : ''}:`,
          n.body.slice(0, 420),
          '',
          mode === 'Quick'
            ? 'Kurz: Formuliere daraus Definition + ein Beispiel in zwei Sätzen.'
            : 'Schritt weiter: 1) Kernaussage in einem Satz. 2) Ein Beispiel. 3) Typischer Fehler.',
        ].join('\n') + scope
      );
    }
    return (
      [
        `From your note${n.title ? ` "${n.title}"` : ''}:`,
        n.body.slice(0, 420),
        '',
        mode === 'Quick'
          ? 'Quick ask: turn that into a definition plus one example in two sentences.'
          : 'Next steps: 1) One-sentence core idea. 2) One example. 3) A common mistake.',
      ].join('\n') + scope
    );
  }

  return honestDecline(prompt, lang, scope);
}
