export type SubjectId =
  | "physics"
  | "math"
  | "german"
  | "biology"
  | "politische_bildung"
  | "wat"
  | "english"
  | "history";

export type SubjectCategory =
  | "stem_numeric"
  | "stem_protocol"
  | "language_essay"
  | "language_grammar"
  | "humanities_source"
  | "humanities_civic"
  | "applied_econ";

export type MasteryState = "new" | "shaky" | "solid" | "exam_ready";

export type AdaptiveMode = "explorer" | "builder" | "focus";

export type LangMode = "EN+DE" | "DE";

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  nameDe: string;
  short: string;
  accent: string;
  category: SubjectCategory;
  unitId: string;
  unitTitle: string;
}

export interface SillyErrorDrillSpec {
  subject: SubjectId;
  title: string;
  durationMin: number;
  description: string;
  checks: string[];
}

export interface PenaltyItem {
  id: string;
  label: string;
  points: number;
}

export const SUBJECTS: SubjectMeta[] = [
  {
    id: "physics",
    name: "Physics",
    nameDe: "Physik",
    short: "PH",
    accent: "#3B5B7A",
    category: "stem_numeric",
    unitId: "phys-8-mechanics",
    unitTitle: "Mechanics & Forces",
  },
  {
    id: "math",
    name: "Mathematics",
    nameDe: "Mathematik",
    short: "MA",
    accent: "#3A5F4C",
    category: "stem_numeric",
    unitId: "math-8-linear",
    unitTitle: "Linear Functions",
  },
  {
    id: "german",
    name: "German",
    nameDe: "Deutsch",
    short: "DE",
    accent: "#8C5638",
    category: "language_essay",
    unitId: "de-8-argument",
    unitTitle: "Argumentation & Formal Letter",
  },
  {
    id: "biology",
    name: "Biology",
    nameDe: "Biologie",
    short: "BI",
    accent: "#52663D",
    category: "stem_protocol",
    unitId: "bio-8-cell-energy",
    unitTitle: "Energy in the Cell",
  },
  {
    id: "politische_bildung",
    name: "Politische Bildung",
    nameDe: "Politische Bildung",
    short: "PB",
    accent: "#57534C",
    category: "humanities_civic",
    unitId: "pb-8-institutions",
    unitTitle: "Democratic Institutions",
  },
  {
    id: "wat",
    name: "WAT",
    nameDe: "WAT",
    short: "WA",
    accent: "#7A6A4F",
    category: "applied_econ",
    unitId: "wat-8-currency",
    unitTitle: "Currency, Exchange & Work",
  },
  {
    id: "english",
    name: "English",
    nameDe: "Englisch",
    short: "EN",
    accent: "#4D6660",
    category: "language_grammar",
    unitId: "en-8-perfect",
    unitTitle: "Present Perfect & Reading",
  },
  {
    id: "history",
    name: "History",
    nameDe: "Geschichte",
    short: "GE",
    accent: "#8B6D38",
    category: "humanities_source",
    unitId: "hist-8-industry",
    unitTitle: "Industrial Revolution & Soziale Frage",
  },
];

export function subjectById(id: SubjectId): SubjectMeta {
  const found = SUBJECTS.find((s) => s.id === id);
  if (!found) throw new Error(`Unknown subject ${id}`);
  return found;
}
