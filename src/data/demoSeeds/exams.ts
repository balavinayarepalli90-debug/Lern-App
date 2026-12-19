import type { GradeItem } from "../../lib/gradeEngine";
import type { SubjectId } from "../../types/subjects";

export interface ProbeExam {
  id: string;
  subject: SubjectId;
  title: string;
  minutes: number;
  items: GradeItem[];
}

export const DEMO_EXAMS: ProbeExam[] = [
  {
    id: "exam-phys",
    subject: "physics",
    title: "Probe-LEK · Mechanik",
    minutes: 25,
    items: [
      {
        id: "p1",
        prompt: "Berechne die Federkraft. D = 25 N/m, s = 4 cm. Rechenweg, Einheit, Antwortsatz.",
        maxPoints: 3,
        keywords: ["0,04", "1"],
        requireUnit: "N",
        requireAnswerSentence: true,
      },
      {
        id: "p2",
        prompt: "Unterscheide Masse und Gewichtskraft für 60 kg.",
        maxPoints: 3,
        keywords: ["600", "newton"],
        requireUnit: "N",
      },
    ],
  },
  {
    id: "exam-hist",
    subject: "history",
    title: "Probe-LEK · Industrielle Revolution",
    minutes: 20,
    items: [
      {
        id: "h1",
        prompt: "Erkläre die Soziale Frage. Nenne Quelle M1 und zwei Folgen.",
        maxPoints: 6,
        keywords: ["kinderarbeit", "m1", "folgen"],
      },
    ],
  },
  {
    id: "exam-en",
    subject: "english",
    title: "Probe-LEK · Present Perfect",
    minutes: 15,
    items: [
      {
        id: "e1",
        prompt: "Correct: I have lived here since 40 years. Give the German reason.",
        maxPoints: 3,
        keywords: ["for", "weil"],
      },
    ],
  },
  {
    id: "exam-bio",
    subject: "biology",
    title: "Probe-LEK · Energy in the Cell",
    minutes: 20,
    items: [
      {
        id: "b1",
        prompt: "Vergleiche Photosynthese und Zellatmung.",
        maxPoints: 4,
        keywords: ["chloroplast", "mitochondrium"],
      },
    ],
  },
];

export const PREDICTOR: Record<
  SubjectId,
  { high: string[]; medium: string[]; wildcard: string[] }
> = {
  physics: {
    high: ["Hooke's law unit conversion", "Missing unit N"],
    medium: ["Force arrow labels"],
    wildcard: ["N/cm to N/m"],
  },
  math: {
    high: ["Negative Steigung", "Rechenweg"],
    medium: ["Axis reading"],
    wildcard: ["Bracket distribution"],
  },
  german: {
    high: ["M1 citation", "Formal letter Bitte"],
    medium: ["dass/das"],
    wildcard: ["Opener variety"],
  },
  biology: {
    high: ["Vergleich Photosynthese / Zellatmung"],
    medium: ["Beobachtung vs Deutung"],
    wildcard: ["ATP store wording"],
  },
  politische_bildung: {
    high: ["Bundesrat Zustimmung"],
    medium: ["Gesetzesinitiative"],
    wildcard: ["Beurteilungskriterium"],
  },
  wat: {
    high: ["Währung definition", "Antwortsatz currency"],
    medium: ["2-decimal rounding"],
    wildcard: ["Symbol match"],
  },
  english: {
    high: ["for / since"],
    medium: ["Present Perfect form"],
    wildcard: ["German reason sentence"],
  },
  history: {
    high: ["Soziale Frage with M1 citation", "Two Folgen"],
    medium: ["Ursache vs Folge"],
    wildcard: ["Factory worker vs owner comparison"],
  },
};

export const FLASHCARDS: Record<SubjectId, Array<{ id: string; front: string; back: string }>> = {
  physics: [
    { id: "fc-p1", front: "Hooke's law", back: "F = D · s, unit N" },
    { id: "fc-p2", front: "cm to m", back: "Divide by 100 before multiplying" },
  ],
  math: [{ id: "fc-m1", front: "Steigung", back: "m in h(t) = m·t + b" }],
  german: [{ id: "fc-d1", front: "Begründe", back: "Claim + weil + material quote" }],
  biology: [
    { id: "fc-b1", front: "Photosynthese Ort", back: "Chloroplast" },
    { id: "fc-b2", front: "Zellatmung Ort", back: "Mitochondrium (after fill-in)" },
  ],
  politische_bildung: [{ id: "fc-pb1", front: "Zustimmungsgesetz", back: "Bundesrat must agree" }],
  wat: [{ id: "fc-w1", front: "Währung", back: "Gesetzliches Zahlungsmittel" }],
  english: [
    { id: "fc-e1", front: "for", back: "duration: for 40 years" },
    { id: "fc-e2", front: "since", back: "start point: since 2016" },
  ],
  history: [{ id: "fc-h1", front: "Soziale Frage", back: "Cite M1 and name two Folgen" }],
};
