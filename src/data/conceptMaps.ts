import type { Concept, ConceptSpec } from "../types/sources";
import type { SubjectId } from "../types/subjects";

function concept(
  partial: Omit<Concept, "coverage" | "evidenceSourceIds">,
): Concept {
  return { ...partial, coverage: "missing", evidenceSourceIds: [] };
}

export const CONCEPT_MAPS: Record<SubjectId, Concept[]> = {
  biology: [
    concept({
      id: "bio-photosynthese",
      subject: "biology",
      unitId: "bio-8-cell-energy",
      name: "Photosynthese",
      aliases: ["photosynthesis", "Fotosynthese"],
      requiredPieces: [
        "wortgleichung",
        "chloroplast",
        "licht",
        "kohlenstoffdioxid",
        "wasser",
        "glucose",
        "sauerstoff",
      ],
      isDefinition: true,
    }),
    concept({
      id: "bio-zellatmung",
      subject: "biology",
      unitId: "bio-8-cell-energy",
      name: "Zellatmung",
      aliases: ["cellular respiration", "innere Atmung"],
      requiredPieces: [
        "wortgleichung",
        "mitochondrium",
        "glucose",
        "sauerstoff",
        "kohlenstoffdioxid",
        "wasser",
        "atp",
      ],
      comparisonPartnerId: "bio-photosynthese",
      isDefinition: true,
    }),
    concept({
      id: "bio-vergleich",
      subject: "biology",
      unitId: "bio-8-cell-energy",
      name: "Vergleich Photosynthese und Zellatmung",
      aliases: ["vergleich photosynthese", "comparison of photosynthesis"],
      requiredPieces: [
        "beide gleichungen",
        "entgegengesetzte richtung",
        "organellen",
        "pflanzen beide",
      ],
      comparisonPartnerId: "bio-zellatmung",
      isVergleich: true,
      isLastPart: true,
    }),
  ],
  physics: [
    concept({
      id: "phys-hooke",
      subject: "physics",
      unitId: "phys-8-mechanics",
      name: "Hooke's Law",
      aliases: ["hookesches gesetz", "f = d", "federkonstante"],
      requiredPieces: ["f = d", "federkonstante", "n/m", "cm"],
      isUnitConversion: true,
    }),
    concept({
      id: "phys-weight",
      subject: "physics",
      unitId: "phys-8-mechanics",
      name: "Gewichtskraft",
      aliases: ["weight force", "f_g", "fg ="],
      requiredPieces: ["f_g = m", "10 n/kg", "masse", "newton"],
      isDefinition: true,
    }),
    concept({
      id: "phys-arrows",
      subject: "physics",
      unitId: "phys-8-mechanics",
      name: "Force arrows",
      aliases: ["kraftpfeil", "kräftepfeil"],
      requiredPieces: ["name", "maßstab", "richtung", "angriffspunkt"],
      isLastPart: true,
    }),
  ],
  math: [
    concept({
      id: "math-linear-form",
      subject: "math",
      unitId: "math-8-linear",
      name: "Lineare Funktion h(t) = m·t + b",
      aliases: ["h(t)", "steigung", "y-achsenabschnitt"],
      requiredPieces: ["m·t + b", "steigung", "achsenabschnitt"],
      isDefinition: true,
    }),
    concept({
      id: "math-rechenweg",
      subject: "math",
      unitId: "math-8-linear",
      name: "Rechenweg",
      aliases: ["rechnung", "umformung"],
      requiredPieces: ["rechenweg", "vorzeichen"],
      isLastPart: true,
    }),
  ],
  german: [
    concept({
      id: "de-letter",
      subject: "german",
      unitId: "de-8-argument",
      name: "Formal letter checklist",
      aliases: ["formeller brief", "anschreiben"],
      requiredPieces: ["anschrift", "datum", "betreff", "bitte", "grußformel"],
      isLastPart: true,
    }),
    concept({
      id: "de-argument",
      subject: "german",
      unitId: "de-8-argument",
      name: "Argumentation with M1",
      aliases: ["begründe", "material"],
      requiredPieces: ["weil", "m1", "these"],
      isVergleich: false,
    }),
  ],
  english: [
    concept({
      id: "en-perfect",
      subject: "english",
      unitId: "en-8-perfect",
      name: "Present Perfect",
      aliases: ["present perfect", "have lived"],
      requiredPieces: ["have", "past participle"],
      isDefinition: true,
    }),
    concept({
      id: "en-for-since",
      subject: "english",
      unitId: "en-8-perfect",
      name: "for / since",
      aliases: ["signal words", "for since"],
      requiredPieces: ["for", "since", "duration", "start"],
      comparisonPartnerId: "en-perfect",
      isVergleich: true,
    }),
  ],
  history: [
    concept({
      id: "hist-industry",
      subject: "history",
      unitId: "hist-8-industry",
      name: "Industrielle Revolution",
      aliases: ["industrial revolution"],
      requiredPieces: ["fabrik", "maschine"],
    }),
    concept({
      id: "hist-source-compare",
      subject: "history",
      unitId: "hist-8-industry",
      name: "Primary source comparison",
      aliases: ["quelle m1", "fabrikarbeiter"],
      requiredPieces: ["autor", "jahr", "zwei folgen"],
      isVergleich: true,
      isLastPart: true,
    }),
  ],
  politics: [
    concept({
      id: "pb-bundestag",
      subject: "politics",
      unitId: "pb-8-institutions",
      name: "Bundestag lawmaking",
      aliases: ["bundestag", "gesetzgebung"],
      requiredPieces: ["gesetzesinitiative", "bundestag"],
    }),
    concept({
      id: "pb-bundesrat",
      subject: "politics",
      unitId: "pb-8-institutions",
      name: "Bundesrat Zustimmung",
      aliases: ["bundesrat", "zustimmungsgesetz"],
      requiredPieces: ["bundesrat", "zustimmung", "kriterium"],
      comparisonPartnerId: "pb-bundestag",
      isVergleich: true,
    }),
  ],
  wat: [
    concept({
      id: "wat-exchange",
      subject: "wat",
      unitId: "wat-8-currency",
      name: "Exchange-rate arithmetic",
      aliases: ["wechselkurs", "umrechnen"],
      requiredPieces: ["kurs", "runden"],
    }),
    concept({
      id: "wat-waehrung",
      subject: "wat",
      unitId: "wat-8-currency",
      name: "Währung",
      aliases: ["currency", "waehrung"],
      requiredPieces: ["zahlungsmittel", "gesetzlich"],
      isDefinition: true,
    }),
  ],
};

export function mapForUnit(subject: SubjectId, unitId: string): Concept[] {
  return (CONCEPT_MAPS[subject] ?? []).filter((c) => c.unitId === unitId);
}

export const ZELLATMUNG: ConceptSpec = {
  id: "bio-zellatmung",
  name: "Zellatmung",
  ruleTokens: ["wortgleichung", "mitochond"],
  exampleTokens: ["glucose", "atp"],
};

export const PHOTOSYNTHESE_NOTES =
  "Photosynthese findet im Chloroplast statt. Wortgleichung: Kohlenstoffdioxid + Wasser -> Glucose + Sauerstoff. Beispiel: ein Blatt im Licht.";

export const ZELLATMUNG_TEACHER_NOTES =
  `${PHOTOSYNTHESE_NOTES} Zellatmung findet im Mitochondrium statt. Wortgleichung umgekehrt. Beispiel: Glucose wird zu ATP.`;
