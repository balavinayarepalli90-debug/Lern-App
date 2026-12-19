import type { SillyErrorDrillSpec, SubjectId } from "../types/subjects";

export const SUBJECT_DRILLS: Record<SubjectId, SillyErrorDrillSpec> = {
  physics: {
    subject: "physics",
    title: "Units & Rearrangements",
    durationMin: 2,
    description: "Convert units, label arrows, and finish with an Antwortsatz.",
    checks: ["g→kg", "cm→m", "N/cm→N/m", "arrow labels", "Antwortsatz"],
  },
  math: {
    subject: "math",
    title: "Sign & Bracket Check",
    durationMin: 2,
    description: "Catch flipped signs, missing brackets, and bare results.",
    checks: ["+/− flips", "distribution", "Rechenweg", "axis swap"],
  },
  biology: {
    subject: "biology",
    title: "Protocol & Term Check",
    durationMin: 2,
    description: "Separate Beobachtung and Deutung and keep exact Fachbegriffe.",
    checks: ["Beobachtung vs Deutung", "Kontrollprobe", "labels", "Präsens"],
  },
  german: {
    subject: "german",
    title: "Argument & Form Check",
    durationMin: 2,
    description: "Keep Inhalt and Sprache on two tills.",
    checks: ["M1–M3 quote", "weil", "opener variety", "letter Bitte", "dass/das"],
  },
  english: {
    subject: "english",
    title: "Tense & Signal-Word Check",
    durationMin: 2,
    description: "Check Present Perfect signals and sentence order.",
    checks: ["for/since", "3rd-person -s", "S-V-O", "DE reason line"],
  },
  history: {
    subject: "history",
    title: "Source & Chronology Check",
    durationMin: 2,
    description: "Cite the source and answer both required parts.",
    checks: ["author/year", "Ursache vs Folge", "exact dates", "both parts"],
  },
  politische_bildung: {
    subject: "politische_bildung",
    title: "Perspective & Criterion",
    durationMin: 2,
    description: "Name a criterion and keep civic Fachbegriffe exact.",
    checks: ["pro/con", "criterion", "civic Fachbegriff"],
  },
  wat: {
    subject: "wat",
    title: "Currency & Rounding Check",
    durationMin: 2,
    description: "Match the asked currency and recall the lesson definition.",
    checks: ["2 decimals", "symbol match", "Antwortsatz", "Währung definition"],
  },
};
