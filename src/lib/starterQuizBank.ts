/** Starter quiz bank so Test Prep Plan Start always opens a playable quiz. */

export type StarterLang = 'en' | 'de';

export interface StarterQuizQ {
  id: string;
  subj: string;
  q: Record<StarterLang, string>;
  opts: Record<StarterLang, string[]>;
  correct: number;
  hint: Record<StarterLang, string>;
  explain: Record<StarterLang, string>;
  source: 'starter';
}

export const STARTER_QUIZ_BANK: StarterQuizQ[] = [
  {
    id: 'starter-phys-ohm',
    subj: 'PHYS',
    q: {
      en: 'Ohm’s Law: which formula is correct?',
      de: 'Ohmsches Gesetz: Welche Formel stimmt?',
    },
    opts: {
      en: ['V = I × R', 'V = I / R', 'V = I + R', 'V = R / I'],
      de: ['U = R × I', 'U = I / R', 'U = I + R', 'U = R / I'],
    },
    correct: 0,
    hint: {
      en: 'Voltage equals current times resistance.',
      de: 'Spannung ist Strom mal Widerstand.',
    },
    explain: {
      en: 'V = I × R. Convert mA to A before dividing when solving for R.',
      de: 'U = R × I. Milliampere vor dem Teilen in Ampere umrechnen.',
    },
    source: 'starter',
  },
  {
    id: 'starter-bio-photo',
    subj: 'BIO',
    q: {
      en: 'Where do the light reactions of photosynthesis happen?',
      de: 'Wo finden die Lichtreaktionen der Photosynthese statt?',
    },
    opts: {
      en: ['Thylakoid membrane', 'Cell nucleus', 'Mitochondrial matrix', 'Cell wall'],
      de: ['Thylakoidmembran', 'Zellkern', 'Mitochondrien-Matrix', 'Zellwand'],
    },
    correct: 0,
    hint: {
      en: 'Think chloroplast inner membranes.',
      de: 'Denk an die inneren Membranen der Chloroplasten.',
    },
    explain: {
      en: 'Light reactions run on the thylakoid membrane; the Calvin cycle is in the stroma.',
      de: 'Lichtreaktionen laufen an der Thylakoidmembran; der Calvin-Zyklus im Stroma.',
    },
    source: 'starter',
  },
  {
    id: 'starter-math-linear',
    subj: 'MATH',
    q: {
      en: 'Solve for x: 2x + 6 = 14',
      de: 'Löse nach x: 2x + 6 = 14',
    },
    opts: {
      en: ['x = 4', 'x = 8', 'x = 10', 'x = 3'],
      de: ['x = 4', 'x = 8', 'x = 10', 'x = 3'],
    },
    correct: 0,
    hint: {
      en: 'Subtract 6, then divide by 2.',
      de: 'Zuerst 6 abziehen, dann durch 2 teilen.',
    },
    explain: {
      en: '2x + 6 = 14 → 2x = 8 → x = 4.',
      de: '2x + 6 = 14 → 2x = 8 → x = 4.',
    },
    source: 'starter',
  },
  {
    id: 'starter-deu-operator',
    subj: 'DEU',
    q: {
      en: 'In German exams, what does “Erörtere” ask you to do?',
      de: 'Was verlangt der Operator „Erörtere“?',
    },
    opts: {
      en: ['Discuss pros and cons with a reasoned conclusion', 'List facts only', 'Copy a definition', 'Draw a diagram'],
      de: ['Für und Wider abwägen und begründet schließen', 'Nur Fakten auflisten', 'Eine Definition abschreiben', 'Eine Skizze zeichnen'],
    },
    correct: 0,
    hint: {
      en: 'It is an argumentation operator.',
      de: 'Das ist ein Argumentations-Operator.',
    },
    explain: {
      en: 'Erörtern means weigh arguments and reach a justified conclusion.',
      de: 'Erörtern heißt Argumente abwägen und zu einem begründeten Schluss kommen.',
    },
    source: 'starter',
  },
];

/** Build quiz items from note titles/bodies when available. */
export function quizzesFromNotes(
  notes: Array<{ id?: string; title?: string; detail?: string; subject?: string }>,
  langHint: StarterLang = 'en'
): StarterQuizQ[] {
  const out: StarterQuizQ[] = [];
  for (const n of notes.slice(0, 8)) {
    const body = (n.detail || n.title || '').trim();
    if (body.length < 12) continue;
    const subj = (n.subject || 'GEN').slice(0, 6).toUpperCase();
    const snippet = body.slice(0, 120);
    const id = `note-q-${n.id || out.length}`;
    out.push({
      id,
      subj,
      q: {
        en: `From your notes: what is the key idea in “${(n.title || 'Note').slice(0, 40)}”?`,
        de: `Aus deinen Notizen: Was ist die Kernaussage von „${(n.title || 'Notiz').slice(0, 40)}“?`,
      },
      opts: {
        en: [snippet.slice(0, 80), 'It is unrelated to the topic', 'Only a date was recorded', 'No key idea is present'],
        de: [snippet.slice(0, 80), 'Es hat nichts mit dem Thema zu tun', 'Nur ein Datum wurde notiert', 'Es gibt keine Kernaussage'],
      },
      correct: 0,
      hint: {
        en: 'Look at the first sentence of your note.',
        de: 'Schau dir den ersten Satz deiner Notiz an.',
      },
      explain: {
        en: `Your note says: ${snippet}`,
        de: `Deine Notiz sagt: ${snippet}`,
      },
      source: 'starter',
    });
    void langHint;
  }
  return out;
}
