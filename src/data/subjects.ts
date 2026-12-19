import type { SubjectId } from '@/lib/gradingEngine';
import type { MasteryLevel } from '@/lib/mastery';

export type SubjectCategory = 'stem' | 'language' | 'humanities' | 'science';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hints: string[];
  mastery: MasteryLevel;
}

export interface DrillCard {
  id: string;
  title: string;
  body: string;
  category: SubjectCategory;
}

export interface PenaltyRule {
  id: string;
  label: string;
}

export interface SubjectHub {
  id: SubjectId;
  name: string;
  category: SubjectCategory;
  unit: string;
  gradingMode: 'numeric' | 'qualitative';
  cards: Flashcard[];
  sources: Array<{ id: string; title: string; origin: 'teacher' }>;
  drills: DrillCard[];
  penalties: PenaltyRule[];
  predictor: { high: string[]; medium: string[]; wildcard: string[]; emptyNotice?: string };
  weakSpotCount: number;
}

const PHYSICS_CARDS: Flashcard[] = [
  { id: 'ph-1', front: 'What is Hooke\'s law?', back: 'F = D · s. Die Federkraft ist proportional zur Auslenkung.', hints: ['Rule: F = D · s', 'Setup: convert cm to m first'], mastery: 'new' },
  { id: 'ph-2', front: 'Unit of force?', back: 'Newton (N). 1 N = 1 kg · m/s².', hints: ['SI unit', 'Attach N to the result'], mastery: 'new' },
  { id: 'ph-3', front: 'Convert 0,28 N with g = 10 N/kg.', back: '0,28 N / 10 N/kg = 0,028 kg = 28 g.', hints: ['Divide by g', 'kg to g'], mastery: 'shaky' },
  { id: 'ph-4', front: 'What is a fixed pulley?', back: 'Eine feste Rolle ändert die Richtung der Kraft.', hints: ['Direction change', 'Force stays similar'], mastery: 'shaky' },
  { id: 'ph-5', front: 'Lever balance rule?', back: 'F1 · l1 = F2 · l2.', hints: ['Moments', 'Longer arm, smaller force'], mastery: 'solid' },
  { id: 'ph-6', front: 'Weight vs mass?', back: 'Gewichtskraft F_G = m · g. Masse stays in kg.', hints: ['g ≈ 10 N/kg', 'Do not write kg as N'], mastery: 'solid' },
  { id: 'ph-7', front: 'Antwortsatz rule?', back: 'Close every calculation with a full sentence and unit.', hints: ['Sentence', 'Unit'], mastery: 'examReady' },
];

function cardsFor(prefix: string, items: Array<[string, string, MasteryLevel]>): Flashcard[] {
  return items.map(([front, back, mastery], index) => ({
    id: `${prefix}-${index + 1}`,
    front,
    back,
    hints: ['Recall the class rule', 'Write the Fachbegriff'],
    mastery,
  }));
}

export const SUBJECTS: SubjectHub[] = [
  {
    id: 'physics',
    name: 'Physics',
    category: 'stem',
    unit: 'Mechanik — Kräfte, Hooke, Rollen, Hebel',
    gradingMode: 'numeric',
    cards: PHYSICS_CARDS,
    sources: [
      { id: 'ph-s1', title: 'AB Mechanik S. 1 Kräfte', origin: 'teacher' },
      { id: 'ph-s2', title: 'AB Mechanik S. 2 Hooke', origin: 'teacher' },
      { id: 'ph-s3', title: 'AB Mechanik S. 3 Rollen', origin: 'teacher' },
      { id: 'ph-s4', title: 'AB Mechanik S. 4 Hebel', origin: 'teacher' },
      { id: 'ph-s5', title: 'Lehrerblatt Einheiten', origin: 'teacher' },
      { id: 'ph-s6', title: 'Probeblatt Mechanik', origin: 'teacher' },
    ],
    drills: [
      {
        id: 'ph-drill',
        title: 'Silly-Error Drill — 2 min units & formula rearrangements',
        body: 'Convert 0,28 N to grams and rearrange F = D · s.',
        category: 'stem',
      },
    ],
    penalties: [
      { id: 'unit', label: 'Missing Unit' },
      { id: 'as', label: 'Antwortsatz' },
      { id: 'sketch', label: 'Sketch' },
      { id: 'rw', label: 'Rechenweg' },
    ],
    predictor: {
      high: ['Hooke conversion', 'Pulley direction', 'Lever moments'],
      medium: ['Inclined plane', 'Free-body arrows'],
      wildcard: ['Trick unit mix N/cm'],
    },
    weakSpotCount: 2,
  },
  {
    id: 'math',
    name: 'Math',
    category: 'stem',
    unit: 'Lineare Funktionen',
    gradingMode: 'numeric',
    cards: cardsFor('ma', [
      ['What is a linear function?', 'f(x) = mx + b', 'new'],
      ['What does m mean?', 'Steigung', 'shaky'],
    ]),
    sources: [{ id: 'ma-s1', title: 'AB Lineare Funktionen', origin: 'teacher' }],
    drills: [{ id: 'ma-drill', title: 'Sign & Rechenweg drill', body: 'Keep the minus sign and show each algebra step.', category: 'stem' }],
    penalties: [
      { id: 'rw', label: 'Rechenweg' },
      { id: 'sign', label: 'Sign error' },
      { id: 'graph', label: 'Graph reading' },
    ],
    predictor: { high: ['Slope from graph'], medium: ['Intercept'], wildcard: ['Word problem units'] },
    weakSpotCount: 1,
  },
  {
    id: 'german',
    name: 'German',
    category: 'language',
    unit: 'Brief Bitte & Materialbezug',
    gradingMode: 'numeric',
    cards: cardsFor('de', [
      ['How does a formal letter close?', 'Mit freundlichen Grüßen, after a Bitte.', 'new'],
      ['Why cite M1?', 'Inhalt points need the material name.', 'solid'],
    ]),
    sources: [{ id: 'de-s1', title: 'AB Briefeschreiben', origin: 'teacher' }],
    drills: [{ id: 'de-drill', title: 'Inhalt vs Sprache drill', body: 'Check material reference M1 and the closing Bitte.', category: 'language' }],
    penalties: [
      { id: 'inhalt', label: 'Inhalt' },
      { id: 'sprache', label: 'Sprache' },
      { id: 'm1', label: 'Material Ref M1' },
      { id: 'bitte', label: 'Bitte' },
    ],
    predictor: { high: ['Material citation'], medium: ['Register'], wildcard: ['Missing Bitte'] },
    weakSpotCount: 0,
  },
  {
    id: 'biology',
    name: 'Biology',
    category: 'science',
    unit: 'Photosynthese',
    gradingMode: 'numeric',
    cards: cardsFor('bi', [
      ['Where does Photosynthese happen?', 'Im Chloroplast.', 'new'],
      ['Word equation?', 'Kohlenstoffdioxid + Wasser → Glucose + Sauerstoff', 'shaky'],
    ]),
    sources: [
      { id: 'bi-s1', title: 'AB Photosynthese S. 1', origin: 'teacher' },
      { id: 'bi-s2', title: 'AB Photosynthese S. 2', origin: 'teacher' },
      { id: 'bi-s3', title: 'Versuchsprotokoll Blattgrün', origin: 'teacher' },
      { id: 'bi-s4', title: 'Skizze Chloroplast', origin: 'teacher' },
      { id: 'bi-s5', title: 'Lehrerblatt Fachbegriffe Bio', origin: 'teacher' },
      { id: 'bi-s6', title: 'Vergleich Aufgabe Entwurf', origin: 'teacher' },
      { id: 'bi-s7', title: 'Mikroskopregeln', origin: 'teacher' },
    ],
    drills: [{ id: 'bi-drill', title: 'Beobachtung vs Deutung drill', body: 'Separate what you saw from what it means. Label every sketch.', category: 'science' }],
    penalties: [
      { id: 'obs', label: 'Beobachtung vs Deutung' },
      { id: 'sketch', label: 'Unlabeled sketch' },
    ],
    predictor: { high: ['Photosynthese equation'], medium: ['Chloroplast'], wildcard: ['Zellatmung comparison'] },
    weakSpotCount: 1,
  },
  {
    id: 'politik',
    name: 'Politische Bildung',
    category: 'humanities',
    unit: 'Demokratie im Alltag',
    gradingMode: 'numeric',
    cards: cardsFor('pb', [
      ['What is a Grundrecht?', 'A basic right protected by the Grundgesetz.', 'new'],
    ]),
    sources: [{ id: 'pb-s1', title: 'AB Grundrechte', origin: 'teacher' }],
    drills: [{ id: 'pb-drill', title: 'Source analysis drill', body: 'Name the source, the claim, and one piece of evidence.', category: 'humanities' }],
    penalties: [
      { id: 'cite', label: 'Source Citation' },
      { id: 'cause', label: 'Cause & Effect' },
    ],
    predictor: { high: ['Grundrechte examples'], medium: ['Institution roles'], wildcard: ['Current case comparison'] },
    weakSpotCount: 0,
  },
  {
    id: 'wat',
    name: 'WAT',
    category: 'humanities',
    unit: 'Wirtschaften im Alltag',
    gradingMode: 'numeric',
    cards: cardsFor('wa', [
      ['What is a need vs a want?', 'Bedürfnis vs Bedarf.', 'new'],
    ]),
    sources: [{ id: 'wa-s1', title: 'AB Bedürfnisse', origin: 'teacher' }],
    drills: [{ id: 'wa-drill', title: 'Definition & currency drill', body: 'Define the term, then close with a full Antwortsatz.', category: 'humanities' }],
    penalties: [
      { id: 'def', label: 'Definition' },
      { id: 'as', label: 'Closing sentence' },
    ],
    predictor: { high: ['Need vs want'], medium: ['Budget table'], wildcard: ['Currency conversion'] },
    weakSpotCount: 0,
  },
  {
    id: 'english',
    name: 'English',
    category: 'language',
    unit: 'for / since',
    gradingMode: 'qualitative',
    cards: cardsFor('en', [
      ['for or since with 40 years?', 'for 40 years — duration, not a start point.', 'new'],
      ['Why a German reason sentence?', 'The worksheet asks for the rule in German.', 'shaky'],
      ['since 1986 or for 1986?', 'since 1986 — a point in time.', 'solid'],
    ]),
    sources: [{ id: 'en-s1', title: 'Worksheet for and since', origin: 'teacher' }],
    drills: [{ id: 'en-drill', title: 'for / since drill', body: 'Choose the preposition and add the German reason sentence.', category: 'language' }],
    penalties: [
      { id: 'grammar', label: 'Grammar' },
      { id: 'prep', label: 'Preposition for/since' },
      { id: 'spell', label: 'Spelling' },
      { id: 'reason', label: 'German Reason' },
    ],
    predictor: { high: ['for vs since'], medium: ['German reason'], wildcard: ['Tense slip'] },
    weakSpotCount: 1,
  },
  {
    id: 'history',
    name: 'History',
    category: 'humanities',
    unit: 'Industrielle Revolution',
    gradingMode: 'numeric',
    cards: cardsFor('hi', [
      ['What changed with steam power?', 'Factories could run away from rivers.', 'new'],
    ]),
    sources: [{ id: 'hi-s1', title: 'AB Industrielle Revolution', origin: 'teacher' }],
    drills: [{ id: 'hi-drill', title: 'Source analysis drill', body: 'Quote the source, then explain the industrial change.', category: 'humanities' }],
    penalties: [
      { id: 'cite', label: 'Source Citation' },
      { id: 'cause', label: 'Cause & Effect' },
    ],
    predictor: {
      high: ['Steam power effects'],
      medium: ['Factory work'],
      wildcard: ['Social consequence'],
    },
    weakSpotCount: 0,
  },
];

export const TOOLS = [
  { id: 'workspace', name: 'Study Workspace' },
  { id: 'probe', name: 'Probe-LEK & Grader' },
  { id: 'dna', name: 'Teacher DNA' },
  { id: 'predictor', name: 'LEK Predictor' },
  { id: 'active', name: 'Active Learning' },
  { id: 'flow', name: 'Daily Flow & A4' },
] as const;

export type ToolId = (typeof TOOLS)[number]['id'];

export const ACTIVE_MODES = [
  'Play the Teacher',
  'Mistake Podcast',
  'Feynman Box',
  'Smart Flashcards',
  'Drag Diagrams',
  'Mistake Boss',
  'Formula Lab',
  'Voice Dump',
  'Memory Hooks',
  'Oral Mitarbeit',
  'Confidence Check',
  'Scan Board',
] as const;

export function getSubject(id: SubjectId): SubjectHub {
  return SUBJECTS.find((subject) => subject.id === id) ?? SUBJECTS[0];
}

export const PHYSICS_ONLY_DRILL = 'units & formula rearrangements';
export const PHYSICS_PENALTIES = ['Missing Unit', 'Antwortsatz', 'Sketch', 'Rechenweg'];
