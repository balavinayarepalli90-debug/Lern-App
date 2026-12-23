import type { SubjectHub } from '../types/study';
import type { QuizQuestionItem } from './mistakeReplay';

/** Deterministic string hash → 32-bit unsigned */
export function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Fisher-Yates shuffle with a mulberry32 PRNG seeded by `seed`. */
export function shuffleDeterministic<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let t = seed >>> 0;
  const rand = () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

const TOPIC_DISTRACTORS = [
  'Nur die Einheit weglassen reicht für volle Punkte.',
  'Alltagswort statt Fachbegriff ist immer voll richtig.',
  'Skizze ohne Beschriftung gibt volle Punkte.',
  'Rechenweg und Antwortsatz kann man weglassen.',
  'Eine Zahl ohne Einheit genügt in der Klausur.',
  'Der Operator der Aufgabe darf ignoriert werden.',
];

export function buildPlausibleDistractors(correct: string, subject: SubjectHub, cardIdx: number): [string, string] {
  const pool = TOPIC_DISTRACTORS.filter((d) => d !== correct && !correct.startsWith(d.slice(0, 20)));
  // Prefer hint2 from neighbouring cards only as soft topic colour, never their correct backs
  const hintPool = subject.flashcards
    .map((c) => c.hint2De)
    .filter((h): h is string => Boolean(h) && h !== correct && h.length > 12 && h !== subject.flashcards[cardIdx]?.backDe);
  const combined = [...hintPool.slice(0, 2), ...pool];
  const a = combined[cardIdx % combined.length] || pool[0];
  const b = combined[(cardIdx + 1) % combined.length] || pool[1];
  return [a, b === a ? pool[2] || 'Fachbegriff und Begründung weglassen ist ok.' : b];
}

export function shuffleOptionsWithCorrectIndex(
  options: string[],
  correctIndex: number,
  seedKey: string
): { options: string[]; correctIndex: number } {
  const tagged = options.map((text, idx) => ({ text, idx }));
  const shuffled = shuffleDeterministic(tagged, hashSeed(seedKey));
  return {
    options: shuffled.map((s) => s.text),
    correctIndex: shuffled.findIndex((s) => s.idx === correctIndex),
  };
}

export function buildQuestionsFromSubject(subject: SubjectHub): QuizQuestionItem[] {
  const cards = subject.flashcards.slice(0, 5);
  if (cards.length === 0) {
    const base = {
      id: `q-${subject.id}-0`,
      promptDe: `Welcher Grundsatz gilt im Thema "${subject.unitName}"?`,
      promptEn: `Which core rule applies in "${subject.unitName}"?`,
      options: [
        'Fachbegriff + Gesetz + Einheit im Antwortsatz angeben',
        'Nur eine Zahl ohne Einheit notieren',
        'Alltagssprache ohne Begründung verwenden',
      ],
      correctIndex: 0,
      hintDe: 'Denke an die typische Bewertungsregel im Gymnasium.',
      hintEn: 'Think of the standard German Gymnasium rubric.',
      explanationDe: 'Volle Punkte verlangen Fachbegriff, Rechenweg/Gesetz und vollständigen Antwortsatz.',
      explanationEn: 'Full marks require exact Fachbegriffe, method/law, and a complete sentence.',
      sourceCitation: subject.sources[0]?.shortCitation || 'Heft S. 1',
      teacherDnaNote: subject.teacherDna.recurringPatterns[0],
    };
    const shuffled = shuffleOptionsWithCorrectIndex(base.options, 0, base.id);
    return [{ ...base, ...shuffled }];
  }

  return cards.map((card, idx) => {
    const [d1, d2] = buildPlausibleDistractors(card.backDe, subject, idx);
    const rawOptions = [card.backDe, d1, d2];
    const shuffled = shuffleOptionsWithCorrectIndex(rawOptions, 0, card.id);
    return {
      id: card.id,
      promptDe: card.frontDe,
      promptEn: card.frontEn,
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
      hintDe: card.hint1De,
      hintEn: card.hint1En,
      explanationDe: card.backDe,
      explanationEn: card.backEn,
      sourceCitation: card.sourceCitation,
      teacherDnaNote: subject.teacherDna.recurringPatterns[0],
    };
  });
}
