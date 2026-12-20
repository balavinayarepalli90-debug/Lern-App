import { SubjectId } from '../types/study';

export type SubjectCategory =
  | 'stem_calc'
  | 'science_lab'
  | 'language'
  | 'humanities'
  | 'economy';

export interface PenaltyRule {
  id: string;
  label: string;
  labelDe: string;
  maxDeduction: number | null; // null when hasNumericGrade === false
  severityTag: 'Key rule' | 'Frequent slip' | 'Watch-out';
  severityTagDe: 'Kernregel' | 'Häufiger Fehler' | 'Achtung';
  description: string;
  descriptionDe: string;
}

export interface SillyErrorDrill {
  title: string;
  titleDe: string;
  subtitle: string;
  subtitleDe: string;
  durationLabel: string;
  items: string[];
}

export interface SubjectSchema {
  id: SubjectId;
  category: SubjectCategory;
  hasNumericGrade: boolean;
  supportsRechenweg: boolean;
  qualitativeNotice?: string;
  qualitativeNoticeDe?: string;
  sillyErrorDrill: SillyErrorDrill;
  teacherPenalties: PenaltyRule[];
}

export const SUBJECT_SCHEMAS: Record<SubjectId, SubjectSchema> = {
  physics: {
    id: 'physics',
    category: 'stem_calc',
    hasNumericGrade: true,
    supportsRechenweg: true,
    sillyErrorDrill: {
      title: 'Units & Formula Drill',
      titleDe: 'Einheiten- & Formel-Drill',
      subtitle: '2 min cm→m, g→kg→N (×10), F = D·s & arrow labels',
      subtitleDe: '2 Min.: cm→m, g→kg→N (×10), F = D·s & Kraftpfeile',
      durationLabel: '2 min',
      items: [
        'Convert g → kg → N using g = 10 N/kg (100 g = 1 N).',
        'Rearrange F = D · s and Fz = Fg / n before inserting numbers.',
        'Attach SI unit (N, cm, m) and write a complete Antwortsatz.',
      ],
    },
    teacherPenalties: [
      {
        id: 'phys-unit',
        label: 'Missing Unit (Einheit!)',
        labelDe: 'Fehlende Einheit (Einheit!)',
        maxDeduction: 0.5,
        severityTag: 'Frequent slip',
        severityTagDe: 'Häufiger Fehler',
        description: 'Every final force, mass, or distance must carry its unit (N, kg, m, cm).',
        descriptionDe: 'Jedes Endergebnis braucht eine physikalische Einheit (N, kg, m, cm).',
      },
      {
        id: 'phys-as',
        label: 'Missing Antwortsatz (AS!)',
        labelDe: 'Fehlender Antwortsatz (AS!)',
        maxDeduction: 0.5,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'Word problems require a full closing sentence stating the calculated value.',
        descriptionDe: 'Textaufgaben brauchen einen vollständigen Antwortsatz mit Ergebnis und Einheit.',
      },
      {
        id: 'phys-sketch',
        label: 'Unlabeled Force Arrow / Sketch',
        labelDe: 'Unbeschrifteter Kraftpfeil / Skizze',
        maxDeduction: 1.0,
        severityTag: 'Watch-out',
        severityTagDe: 'Achtung',
        description: 'State the scale (e.g., 1 cm ≙ 10 N) and label Angriffspunkt, Richtung, and name.',
        descriptionDe: 'Maßstab angeben (z. B. 1 cm ≙ 10 N) und Angriffspunkt, Richtung sowie Namen beschriften.',
      },
      {
        id: 'phys-rechenweg',
        label: 'Missing Rechenweg / Formula Setup',
        labelDe: 'Fehlender Rechenweg / Formelansatz',
        maxDeduction: 0.5,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'Write the general formula (e.g., F = D · s) first for partial credit and Folgefehler protection.',
        descriptionDe: 'Formel zuerst allgemein notieren (z. B. F = D · s) für Teilpunkte und Folgefehler.',
      },
    ],
  },
  math: {
    id: 'math',
    category: 'stem_calc',
    hasNumericGrade: true,
    supportsRechenweg: true,
    sillyErrorDrill: {
      title: 'Signs & Rechenweg Drill',
      titleDe: 'Vorzeichen- & Rechenweg-Drill',
      subtitle: '2 min negative signs on h(t), intermediate steps & rounding',
      subtitleDe: '2 Min.: Vorzeichen bei fallenden Graphen h(t), Rechenweg & Runden',
      durationLabel: '2 min',
      items: [
        'Check negative slope sign m on falling linear graphs h(t) = m·t + b.',
        'Distribute minus signs across every term inside parentheses.',
        'Show every intermediate step (Rechenweg) instead of a bare number.',
      ],
    },
    teacherPenalties: [
      {
        id: 'math-rechenweg',
        label: 'Bare Result Without Rechenweg',
        labelDe: 'Nur Endergebnis ohne Rechenweg',
        maxDeduction: 1.0,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'Write every equation transformation step so Folgefehler credit remains possible.',
        descriptionDe: 'Jeden Umformungsschritt notieren, damit Teilpunkte und Folgefehler möglich bleiben.',
      },
      {
        id: 'math-sign',
        label: 'Flipped +/− Sign Error',
        labelDe: 'Vorzeichenfehler (+/−)',
        maxDeduction: 0.5,
        severityTag: 'Frequent slip',
        severityTagDe: 'Häufiger Fehler',
        description: 'Check signs when solving equations and reading falling linear slopes.',
        descriptionDe: 'Vorzeichen beim Auflösen von Klammern und bei fallenden Geraden prüfen.',
      },
      {
        id: 'math-unit',
        label: 'Missing Unit / Antwortsatz in Word Task',
        labelDe: 'Fehlende Einheit / Antwortsatz bei Textaufgabe',
        maxDeduction: 0.5,
        severityTag: 'Watch-out',
        severityTagDe: 'Achtung',
        description: 'Applied linear tasks require a brief closing answer sentence with units.',
        descriptionDe: 'Sachaufgaben schließen mit einem kurzen Antwortsatz inkl. Einheit ab.',
      },
    ],
  },
  biology: {
    id: 'biology',
    category: 'science_lab',
    hasNumericGrade: true,
    supportsRechenweg: false,
    sillyErrorDrill: {
      title: 'Protocol & Terms Drill',
      titleDe: 'Protokoll- & Fachbegriff-Drill',
      subtitle: '2 min Beobachtung vs. Deutung, Fachbegriffe & labeled sketch',
      subtitleDe: '2 Min.: Beobachtung vs. Deutung, Fachbegriffe & beschriftete Skizze',
      durationLabel: '2 min',
      items: [
        'Separate Beobachtung (what you see) strictly from Deutung (why it happens).',
        'Name the control sample (Kontrollprobe: destilliertes Wasser) in every lab protocol.',
        'Use exact Fachbegriffe (Enzym, Biokatalysator, Hämoglobin, Fibrin) in present tense (Präsens).',
      ],
    },
    teacherPenalties: [
      {
        id: 'bio-beob-deut',
        label: 'Blending Beobachtung & Deutung',
        labelDe: 'Beobachtung und Deutung vermischt',
        maxDeduction: 1.0,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'State pure colour/spot observations first; explain starch or fat presence in Deutung.',
        descriptionDe: 'Farbe/Fleck rein beschreibend in Beobachtung, Erklärung (Stärke/Fett) erst in Deutung.',
      },
      {
        id: 'bio-fachbegriff',
        label: 'Vague Wording Instead of Fachbegriff',
        labelDe: 'Umgangssprache statt Fachbegriff',
        maxDeduction: 0.5,
        severityTag: 'Frequent slip',
        severityTagDe: 'Häufiger Fehler',
        description: 'Avoid "etwas" or "ich"; write exact amounts (2 ml), Präsens tense, and enzyme/organ names.',
        descriptionDe: 'Kein „ich“ oder „etwas“; Präsens, genaue Mengen (2 ml) und exakte Fachbegriffe verwenden.',
      },
      {
        id: 'bio-control',
        label: 'Missing Control Sample or Labeled Sketch',
        labelDe: 'Fehlende Vergleichsprobe oder unbeschriftete Skizze',
        maxDeduction: 0.5,
        severityTag: 'Watch-out',
        severityTagDe: 'Achtung',
        description: 'Include distilled water comparison and pencil+ruler sketch labels where required.',
        descriptionDe: 'Vergleichsprobe (dest. Wasser) und beschriftete Bleistiftskizze nicht vergessen.',
      },
    ],
  },
  german: {
    id: 'german',
    category: 'language',
    hasNumericGrade: true,
    supportsRechenweg: false,
    sillyErrorDrill: {
      title: 'Material & Form Drill',
      titleDe: 'Material- & Form-Drill',
      subtitle: '2 min M1–M3 citations, varied openers & closing Bitte',
      subtitleDe: '2 Min.: M1–M3-Bezug, Satzanfänge, dass/das & Brief-Bitte',
      durationLabel: '2 min',
      items: [
        'Cite class material explicitly (e.g., „Laut M1 …“) instead of personal opinion alone.',
        'Avoid repeating „Ich finde …“; vary argumentative openers.',
        'Check formal letter parts (Anschrift, Datum, Betreff, Bitte, Grußformel) and dass vs. das.',
      ],
    },
    teacherPenalties: [
      {
        id: 'de-material',
        label: 'Missing Material Reference (M1–M3)',
        labelDe: 'Fehlender Materialbezug (M1–M3)',
        maxDeduction: 1.0,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'Every argument must anchor to class material (Inhalt till), not only personal experience.',
        descriptionDe: 'Argumente müssen am Material (M1–M3) belegt werden, nicht nur mit eigener Meinung.',
      },
      {
        id: 'de-sprache',
        label: 'Language Till (Sprache / Form Separate)',
        labelDe: 'Sprache & Form (eigene Bewertungskasse)',
        maxDeduction: 1.0,
        severityTag: 'Frequent slip',
        severityTagDe: 'Häufiger Fehler',
        description: 'Repeated sentence openers, dass/das commas, and missing formal Bitte deduct on the language till.',
        descriptionDe: 'Wiederholte Satzanfänge, dass/das-Fehler und fehlende Bitte kosten Sprach-/Formpunkte.',
      },
      {
        id: 'de-last-part',
        label: 'Missing Closing Request (Bitte) / Conclusion',
        labelDe: 'Fehlende Bitte / fehlender Schluss',
        maxDeduction: 0.5,
        severityTag: 'Watch-out',
        severityTagDe: 'Achtung',
        description: 'Formal letters and essays lose easy half-points if the final required part is omitted.',
        descriptionDe: 'Der letzte geforderte Aufgabenteil (z. B. Bitte im Brief) ist ein eigener Punktblock.',
      },
    ],
  },
  english: {
    id: 'english',
    category: 'language',
    hasNumericGrade: false,
    supportsRechenweg: false,
    qualitativeNotice:
      'Printed worksheet has no total numerical grade — showing qualitative language & content rules.',
    qualitativeNoticeDe:
      'Das gedruckte Arbeitsblatt hat keine Gesamtnote in Punkten — es gelten qualitative Sprach- und Inhaltsregeln.',
    sillyErrorDrill: {
      title: 'Tense & Signal-Word Drill',
      titleDe: 'Zeitformen- & Signalwort-Drill',
      subtitle: '2 min for vs. since, irregular verbs & German reason lines',
      subtitleDe: '2 Min.: for vs. since, unregelmäßige Verben & deutsche Begründung',
      durationLabel: '2 min',
      items: [
        'Use "for" with a duration (for 40 years) and "since" with a starting point (since 1986).',
        'Check Past Perfect (had + past participle) for the earlier of two past events.',
        'Add the German justification sentence whenever the task asks for a reason.',
      ],
    },
    teacherPenalties: [
      {
        id: 'en-for-since',
        label: 'for vs. since Confusion',
        labelDe: 'Verwechslung von for und since',
        maxDeduction: null,
        severityTag: 'Frequent slip',
        severityTagDe: 'Häufiger Fehler',
        description: 'Use "for" with a time span / duration (for 40 years) and "since" with a point in time (since 1986).',
        descriptionDe: '„for“ für Zeiträume (for 40 years), „since“ für Zeitpunkte (since 1986).',
      },
      {
        id: 'en-de-reason',
        label: 'Missing German Justification Sentence',
        labelDe: 'Fehlender deutscher Begründungssatz',
        maxDeduction: null,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'When a worksheet asks why a tense or preposition fits, write the required German reason line.',
        descriptionDe: 'Wenn eine Begründung verlangt wird, den deutschen Erklärungssatz vollständig ergänzen.',
      },
      {
        id: 'en-tense-form',
        label: 'Tense Formation (have/has been + -ing / had + V3)',
        labelDe: 'Zeitformenbildung (have/has been + -ing / had + V3)',
        maxDeduction: null,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'Do not drop "had" in Past Perfect or "been" in Present Perfect Progressive.',
        descriptionDe: 'Im Past Perfect „had“ und im Present Perfect Progressive „been“ nicht auslassen.',
      },
      {
        id: 'en-content-lang',
        label: 'Content vs. Language Split & Fact Accuracy',
        labelDe: 'Inhalt vs. Sprache & Faktenprüfung',
        maxDeduction: null,
        severityTag: 'Watch-out',
        severityTagDe: 'Achtung',
        description: 'Keep facts aligned with the expert card (Little Rock, Arkansas — not Alabama) and write full opinion sentences.',
        descriptionDe: 'Fakten mit der Expert Card abgleichen (Little Rock, Arkansas) und Meinungen in ganzen Sätzen begründen.',
      },
    ],
  },
  history: {
    id: 'history',
    category: 'humanities',
    hasNumericGrade: true,
    supportsRechenweg: false,
    sillyErrorDrill: {
      title: 'Source & Operatoren Drill',
      titleDe: 'Quellen- & Operatoren-Drill',
      subtitle: '2 min Beschreiben vs. Beurteilen, Folgen & source quotes',
      subtitleDe: '2 Min.: Beschreiben vs. Beurteilen, Folgen & Quellenbelege',
      durationLabel: '2 min',
      items: [
        'Name source type, author, and year from [AB S. 2] / M1 before interpreting.',
        'Separate Ursache (cause) cleanly from Folge (consequence) and list BOTH required Folgen.',
        'Never leave an answer field empty — blank responses deterministically score 0.0 P.',
      ],
    },
    teacherPenalties: [
      {
        id: 'hist-source',
        label: 'Missing Source Reference (Quelle M1)',
        labelDe: 'Fehlender Quellenbezug (Quelle M1)',
        maxDeduction: 1.0,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'Cite author, year, and concrete evidence from the worksheet instead of general summaries.',
        descriptionDe: 'Autor, Jahr und konkrete Textstellen aus dem Arbeitsblatt belegen.',
      },
      {
        id: 'hist-two-parts',
        label: 'Missing Second Required Part (zwei Folgen)',
        labelDe: 'Zweiter geforderter Teil fehlt (zwei Folgen)',
        maxDeduction: 1.0,
        severityTag: 'Frequent slip',
        severityTagDe: 'Häufiger Fehler',
        description: 'If the prompt asks for two consequences or two perspectives, both must be written out.',
        descriptionDe: 'Wenn zwei Folgen oder Perspektiven verlangt sind, müssen beide ausgeführt werden.',
      },
      {
        id: 'hist-operator',
        label: 'Operator Mismatch (Beschreiben vs. Beurteilen)',
        labelDe: 'Operator verfehlt (Beschreiben vs. Beurteilen)',
        maxDeduction: 0.5,
        severityTag: 'Watch-out',
        severityTagDe: 'Achtung',
        description: 'Beurteilen requires a reasoned judgment backed by a criterion, not only retelling facts.',
        descriptionDe: '„Beurteilen“ verlangt ein kriteriengeleitetes Werturteil, nicht nur eine Nacherzählung.',
      },
    ],
  },
  politische_bildung: {
    id: 'politische_bildung',
    category: 'humanities',
    hasNumericGrade: true,
    supportsRechenweg: false,
    sillyErrorDrill: {
      title: 'Claim & Argument Drill',
      titleDe: 'Thesen- & Argument-Drill',
      subtitle: '2 min weil + institutional rule, pro/con & civic Fachbegriffe',
      subtitleDe: '2 Min.: weil + Verfassungsregel, Pro/Contra & Fachbegriffe',
      durationLabel: '2 min',
      items: [
        'Anchor every claim with "weil" + an institutional rule (Bundestag, Bundesrat, Grundgesetz).',
        'Include a counter-argument and explicit criterion (Beurteilungskriterium).',
        'Replace everyday opinions with exact civic Fachbegriffe.',
      ],
    },
    teacherPenalties: [
      {
        id: 'pb-criterion',
        label: 'Opinion Without Criterion (Beurteilungskriterium)',
        labelDe: 'Urteil ohne Beurteilungskriterium',
        maxDeduction: 1.0,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'State the criterion (e.g., fairness, participation, constitutional balance) behind your judgment.',
        descriptionDe: 'Das Urteil muss auf einem klaren Kriterium (z. B. Gerechtigkeit, Mitbestimmung) beruhen.',
      },
      {
        id: 'pb-counter',
        label: 'One-Sided Argument (Missing Counter-Perspective)',
        labelDe: 'Einseitige Sicht (Gegenargument fehlt)',
        maxDeduction: 0.5,
        severityTag: 'Frequent slip',
        severityTagDe: 'Häufiger Fehler',
        description: 'Name at least one opposing argument before concluding.',
        descriptionDe: 'Mindestens ein Gegenargument nennen und abwägen.',
      },
      {
        id: 'pb-terms',
        label: 'Everyday Word Instead of Civic Fachbegriff',
        labelDe: 'Alltagssprache statt Politik-Fachbegriff',
        maxDeduction: 0.5,
        severityTag: 'Watch-out',
        severityTagDe: 'Achtung',
        description: 'Use precise lesson terms (Zustimmungsgesetz, Gewaltenteilung, Gesetzesinitiative).',
        descriptionDe: 'Exakte Unterrichtsbegriffe wie Gewaltenteilung oder Zustimmungsgesetz verwenden.',
      },
    ],
  },
  wat: {
    id: 'wat',
    category: 'economy',
    hasNumericGrade: true,
    supportsRechenweg: true,
    sillyErrorDrill: {
      title: 'Currency & Antwortsatz Drill',
      titleDe: 'Währungs- & Antwortsatz-Drill',
      subtitle: '2 min exchange-rate direction, lesson definitions & closing sentence',
      subtitleDe: '2 Min.: Umrechnungsrichtung, Unterrichtsdefinitionen & Antwortsatz',
      durationLabel: '2 min',
      items: [
        'Check exchange-rate direction (EUR → USD vs. USD → EUR) and round to 2 decimal places.',
        'Recall exact lesson economic definitions (Währung, Geldarten) — everyday guesses score 0.',
        'Match the currency symbol in the Antwortsatz to the question asked.',
      ],
    },
    teacherPenalties: [
      {
        id: 'wat-def',
        label: 'Everyday Guess Instead of Lesson Definition',
        labelDe: 'Alltagsvermutung statt Unterrichtsdefinition',
        maxDeduction: 1.0,
        severityTag: 'Key rule',
        severityTagDe: 'Kernregel',
        description: 'Use the exact class definition for terms like Währung and Geldarten.',
        descriptionDe: 'Exakte Unterrichtsdefinition für Begriffe wie Währung verwenden.',
      },
      {
        id: 'wat-currency',
        label: 'Mismatched Currency Symbol / Rounding',
        labelDe: 'Falsche Währungseinheit / Rundungsfehler',
        maxDeduction: 0.5,
        severityTag: 'Frequent slip',
        severityTagDe: 'Häufiger Fehler',
        description: 'Round money amounts to 2 decimals and keep EUR/USD consistent in the Antwortsatz.',
        descriptionDe: 'Geldbeträge auf 2 Nachkommastellen runden und passende Währung im Antwortsatz nennen.',
      },
      {
        id: 'wat-as',
        label: 'Missing Antwortsatz',
        labelDe: 'Fehlender Antwortsatz',
        maxDeduction: 0.5,
        severityTag: 'Watch-out',
        severityTagDe: 'Achtung',
        description: 'Finish every currency or budget calculation with a clear answer sentence.',
        descriptionDe: 'Jede Rechenaufgabe mit einem klaren Antwortsatz abschließen.',
      },
    ],
  },
};

export function getSubjectSchema(subjectId: string): SubjectSchema {
  if (subjectId in SUBJECT_SCHEMAS) {
    return SUBJECT_SCHEMAS[subjectId as SubjectId];
  }
  return SUBJECT_SCHEMAS.physics;
}
