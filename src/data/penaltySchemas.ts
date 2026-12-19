import type { PenaltyItem, SubjectCategory } from "../types/subjects";

export const SUBJECT_PENALTY_SCHEMAS: Record<SubjectCategory, PenaltyItem[]> = {
  stem_numeric: [
    { id: "unit", label: "Missing unit", points: 0.5 },
    { id: "antwortsatz", label: "Missing Antwortsatz", points: 0.5 },
    { id: "rechenweg", label: "Incomplete Rechenweg", points: 0.5 },
    { id: "conversion", label: "Unit conversion missing", points: 0.5 },
  ],
  stem_protocol: [
    { id: "beobachtung", label: "Beobachtung mixed with Deutung", points: 0.5 },
    { id: "label", label: "Unlabeled sketch", points: 0.5 },
    { id: "term", label: "Missing Fachbegriff", points: 0.5 },
  ],
  language_essay: [
    { id: "inhalt", label: "Content: missing material citation", points: 0.5 },
    { id: "sprache", label: "Language: repeated opener", points: 0.5 },
    { id: "form", label: "Form: missing Bitte or Grußformel", points: 0.5 },
  ],
  language_grammar: [
    { id: "tense", label: "Wrong tense or signal word", points: 0.5 },
    { id: "order", label: "Word order", points: 0.5 },
    { id: "reason", label: "Missing German reason sentence", points: 0.5 },
  ],
  humanities_source: [
    { id: "cite", label: "Missing source author/year", points: 0.5 },
    { id: "parts", label: "Missing required second part", points: 0.5 },
    { id: "date", label: "Wrong century or year", points: 0.5 },
  ],
  humanities_civic: [
    { id: "criterion", label: "No Beurteilungskriterium", points: 0.5 },
    { id: "counter", label: "Missing counter-argument", points: 0.5 },
    { id: "term", label: "Everyday term instead of Fachbegriff", points: 0.5 },
  ],
  applied_econ: [
    { id: "round", label: "Rounding not to 2 decimals", points: 0.5 },
    { id: "symbol", label: "Currency symbol mismatch", points: 0.5 },
    { id: "definition", label: "Everyday guess instead of lesson definition", points: 0.5 },
  ],
};
