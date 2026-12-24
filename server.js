// lernheftServer.ts
import { createRequire } from "node:module";
import fs from "fs";
import express from "express";
import compression from "compression";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

// src/lib/encyclopediaCrossCheck.ts
var ENCYCLOPEDIA_CATALOG = [
  {
    id: "ref-phy-mechanics",
    subjectId: "physics",
    keywords: ["kraft", "force", "newton", "hebel", "lever", "flaschenzug", "pulley", "hooke", "feder", "goldene regel"],
    title: "Mechanik: Kr\xE4fte, Hooke, Hebel & Flaschenzug",
    provider: "LEIFIphysik / Wikipedia (DE)",
    url: "https://de.wikipedia.org/wiki/Hookesches_Gesetz",
    summaryDe: "Gewichtskraft F_G = m \xB7 g (auf der Erde g \u2248 9,81 N/kg bzw. 10 N/kg). Hookesches Gesetz: F = D \xB7 s. Goldene Regel der Mechanik: Was man an Kraft spart, muss man an Weg zusetzen.",
    summaryEn: "Weight force is F_G = m \xB7 g (Earth g \u2248 9.81 N/kg, often rounded to 10 N/kg in grade 8). Hooke\u2019s law: F = D \xB7 s. Golden Rule of Mechanics: force saved is paid in distance.",
    keyFacts: [
      {
        topic: "Weight force (Gewichtskraft)",
        tokens: ["f_g", "m \xB7 g", "m*g", "gewichtskraft", "10 n/kg", "9,81"],
        factDe: "Gewichtskraft: F_G = m \xB7 g (Masse in kg, g \u2248 9,81 N/kg bzw. 10 N/kg).",
        factEn: "Weight force: F_G = m \xB7 g (mass in kg, g \u2248 9.81 N/kg or 10 N/kg)."
      },
      {
        topic: "Hooke\u2019s law (Hookesches Gesetz)",
        tokens: ["hooke", "d \xB7 s", "d*s", "federkonstante", "n/cm", "n/m"],
        factDe: "Hookesches Gesetz: F = D \xB7 s (Federkonstante D = F / s in N/m oder N/cm).",
        factEn: "Hooke\u2019s law: F = D \xB7 s (spring constant D = F / s in N/m or N/cm)."
      },
      {
        topic: "Golden Rule of Mechanics (Goldene Regel)",
        tokens: ["goldene regel", "flaschenzug", "kraft sparen", "hebel", "f_z = f_g"],
        factDe: "Goldene Regel der Mechanik: Was man an Kraft spart, muss man an Weg zusetzen (F_Zug = F_G / n, s_Zug = n \xB7 h).",
        factEn: "Golden Rule of Mechanics: Whatever force you save must be paid in distance (F_pull = F_G / n, s_pull = n \xB7 h)."
      }
    ]
  },
  {
    id: "ref-bio-photo-digest",
    subjectId: "biology",
    keywords: [
      "photosynthese",
      "photosynthesis",
      "chloroplast",
      "chlorophyll",
      "glukose",
      "glucose",
      "verdauung",
      "enzym",
      "amylase",
      "pepsin",
      "lipase",
      "fettfleck",
      "iod",
      "st\xE4rke",
      "blut",
      "kapillaren",
      "h\xE4moglobin"
    ],
    title: "Photosynthese, Zellbiologie & Verdauung",
    provider: "Wikipedia (DE)",
    url: "https://de.wikipedia.org/wiki/Photosynthese",
    summaryDe: "Bei der Photosynthese wandeln Pflanzen in den Chloroplasten mithilfe von Chlorophyll und Lichtenergie CO\u2082 und H\u2082O in Glucose (C\u2086H\u2081\u2082O\u2086) und Sauerstoff (O\u2082) um. Verdauungsenzyme wirken substrat- und pH-spezifisch.",
    summaryEn: "In photosynthesis, plants use chlorophyll and sunlight inside chloroplasts to convert CO\u2082 and H\u2082O into glucose (C\u2086H\u2081\u2082O\u2086) and oxygen (O\u2082). Digestive enzymes are substrate- and pH-specific.",
    keyFacts: [
      {
        topic: "Photosynthesis equation (Photosynthese)",
        tokens: ["photosynthe", "chloroplast", "chlorophyll", "6co2", "c6h12o6", "glukose", "glucose", "sauerstoff"],
        factDe: "Photosynthese-Gleichung: 6 CO\u2082 + 6 H\u2082O + Lichtenergie \u2192 C\u2086H\u2081\u2082O\u2086 + 6 O\u2082 (in den Chloroplasten).",
        factEn: "Photosynthesis equation: 6 CO\u2082 + 6 H\u2082O + sunlight \u2192 C\u2086H\u2081\u2082O\u2086 + 6 O\u2082 (inside chloroplasts)."
      },
      {
        topic: "Enzyme specificity (Verdauungsenzyme)",
        tokens: ["amylase", "pepsin", "lipase", "enzym", "schl\xFCssel-schloss", "st\xE4rke", "eiwei\xDF", "fett"],
        factDe: "Amylase spaltet St\xE4rke im Mund bei neutralem pH (~7); Pepsin spaltet Proteine im Magen bei saurem pH (~2).",
        factEn: "Amylase breaks down starch in the mouth at neutral pH (~7); pepsin breaks down proteins in the stomach at acidic pH (~2)."
      },
      {
        topic: "Gas exchange in capillaries (Kapillaren)",
        tokens: ["kapillar", "h\xE4moglobin", "diffusion", "blut"],
        factDe: "Der Gasaustausch (O\u2082 / CO\u2082) erfolgt durch Diffusion \xFCber die einschichtigen W\xE4nde der Kapillaren; H\xE4moglobin bindet O\u2082.",
        factEn: "Gas exchange (O\u2082 / CO\u2082) occurs by diffusion across single-cell capillary walls; hemoglobin binds O\u2082."
      }
    ]
  },
  {
    id: "ref-math-algebra",
    subjectId: "math",
    keywords: ["lineare funktion", "steigung", "achsenabschnitt", "binom", "dreieck", "pythagoras", "prozent", "term", "bruch", "nullstelle", "kreis"],
    title: "Lineare Funktionen, Terme & Geometrie",
    provider: "Wikipedia (DE) / Duden Basiswissen Mathematik",
    url: "https://de.wikipedia.org/wiki/Lineare_Funktion",
    summaryDe: "Lineare Funktionen haben die Form f(x) = m\xB7x + n (Steigung m = \u0394y/\u0394x, y-Achsenabschnitt n). Binomische Formeln: (a+b)\xB2 = a\xB2 + 2ab + b\xB2, (a\u2212b)\xB2 = a\xB2 \u2212 2ab + b\xB2, (a+b)(a\u2212b) = a\xB2 \u2212 b\xB2.",
    summaryEn: "Linear functions take the form f(x) = m\xB7x + n (slope m = \u0394y/\u0394x, y-intercept n). Binomial identities: (a+b)\xB2 = a\xB2 + 2ab + b\xB2, (a\u2212b)\xB2 = a\xB2 \u2212 2ab + b\xB2, (a+b)(a\u2212b) = a\xB2 \u2212 b\xB2.",
    keyFacts: [
      {
        topic: "Linear function slope & intercept",
        tokens: ["m*x", "mx +", "m\xB7x", "steigung", "achsenabschnitt", "linear", "f(x)"],
        factDe: "Lineare Funktion: f(x) = m\xB7x + n mit Steigung m = (y\u2082 \u2212 y\u2081)/(x\u2082 \u2212 x\u2081) und y-Achsenabschnitt n.",
        factEn: "Linear function: f(x) = m\xB7x + n with slope m = (y\u2082 \u2212 y\u2081)/(x\u2082 \u2212 x\u2081) and y-intercept n."
      },
      {
        topic: "Binomial formulas (Binomische Formeln)",
        tokens: ["binom", "2ab", "a\xB2", "klammer"],
        factDe: "1. Binomische Formel: (a + b)\xB2 = a\xB2 + 2ab + b\xB2 (Mittelterm 2ab darf nicht fehlen).",
        factEn: "First binomial formula: (a + b)\xB2 = a\xB2 + 2ab + b\xB2 (never drop the middle term 2ab)."
      },
      {
        topic: "Triangle angle sum & Pythagoras",
        tokens: ["180\xB0", "pythagoras", "dreieck", "winkel", "hypotenuse", "u = 2 \xB7 \u03C0"],
        factDe: "Innenwinkelsumme im Dreieck = 180\xB0; im rechtwinkligen Dreieck gilt a\xB2 + b\xB2 = c\xB2 (c = Hypotenuse).",
        factEn: "Interior angle sum of a triangle = 180\xB0; in a right triangle, a\xB2 + b\xB2 = c\xB2 (c = hypotenuse)."
      }
    ]
  },
  {
    id: "ref-his-modern",
    subjectId: "history",
    keywords: ["revolution", "1789", "1848", "weimar", "industrialisierung", "dampfmaschine", "quelle", "absolutismus", "verfassung", "kaiserreich"],
    title: "Franz\xF6sische Revolution, 1848 & Industrialisierung",
    provider: "bpb / Wikipedia (DE)",
    url: "https://de.wikipedia.org/wiki/Franz%C3%B6sische_Revolution",
    summaryDe: "Die Franz\xF6sische Revolution begann 1789 (Sturm auf die Bastille: 14. Juli 1789). Die Industrialisierung begann ab ca. 1760 in Gro\xDFbritannien (James Watt: Dampfmaschine) und f\xFChrte zur Sozialen Frage.",
    summaryEn: "The French Revolution began in 1789 (Storming of the Bastille: 14 July 1789). Industrialization started around 1760 in Britain (James Watt\u2019s steam engine) and triggered the Social Question.",
    keyFacts: [
      {
        topic: "French Revolution key dates (1789)",
        tokens: ["1789", "bastille", "st\xE4nde", "revolution"],
        factDe: "Franz\xF6sische Revolution (1789): Sturm auf die Bastille am 14.07.1789; Abschaffung der St\xE4ndegesellschaft.",
        factEn: "French Revolution (1789): Storming of the Bastille on 14 July 1789; abolition of the Three Estates."
      },
      {
        topic: "Industrialization (Industrialisierung)",
        tokens: ["industrialisierung", "dampfmaschine", "1769", "1835", "soziale frage", "fabrik"],
        factDe: "Industrialisierung begann in Gro\xDFbritannien ab ca. 1760 (James Watt: Dampfmaschine) und f\xFChrte zur Sozialen Frage.",
        factEn: "Industrialization began in Britain around 1760 (James Watt\u2019s steam engine) and triggered the Social Question."
      },
      {
        topic: "Historical source analysis (Quellenanalyse)",
        tokens: ["quelle", "autor", "adressat", "intention", "einordnung"],
        factDe: "Quellenanalyse umfasst immer: formale Einordnung (Autor, Datum, Quellenart, Adressat), Inhaltswiedergabe und Bewertung.",
        factEn: "Historical source analysis requires: formal metadata (author, date, type, audience), summary, and critical evaluation."
      }
    ]
  },
  {
    id: "ref-deu-grammar",
    subjectId: "german",
    keywords: ["inhaltsangabe", "pr\xE4sens", "konjunktiv", "er\xF6rterung", "argument", "gedicht", "metapher", "ballade", "fontane", "3-b-regel"],
    title: "Inhaltsangabe, Er\xF6rterung & Stilmittel",
    provider: "Duden / Wikipedia (DE)",
    url: "https://de.wikipedia.org/wiki/Inhaltsangabe",
    summaryDe: "Eine Inhaltsangabe steht im Pr\xE4sens (Vorzeitigkeit im Perfekt), verzichtet auf w\xF6rtliche Rede (nutzt Konjunktiv I) und nennt im Einleitungssatz Titel, Autor, Textsorte, Erscheinungsjahr und Thema.",
    summaryEn: "A German summary (Inhaltsangabe) uses present tense (Pr\xE4sens), avoids direct quotes (uses Konjunktiv I for reported speech), and states title, author, genre, year, and theme in the intro.",
    keyFacts: [
      {
        topic: "Inhaltsangabe tense & indirect speech",
        tokens: ["pr\xE4sens", "konjunktiv", "inhaltsangabe", "einleitungssatz", "sachlich"],
        factDe: "Inhaltsangabe: konsequent im Pr\xE4sens schreiben, sachlich bleiben, indirekte Rede im Konjunktiv I.",
        factEn: "Inhaltsangabe: write strictly in Pr\xE4sens, keep an objective tone, and use Konjunktiv I for indirect speech."
      },
      {
        topic: "Argumentation structure (Er\xF6rterung)",
        tokens: ["these", "argument", "beispiel", "beleg", "3-b", "er\xF6rterung"],
        factDe: "Vollst\xE4ndiges Argument nach dem Dreischritt: Behauptung (These) \u2192 Begr\xFCndung (Argument) \u2192 Beispiel/Beleg.",
        factEn: "Complete argument structure: Claim (These) \u2192 Reasoning (Argument) \u2192 Evidence/Example (Beispiel)."
      }
    ]
  },
  {
    id: "ref-eng-grammar",
    subjectId: "english",
    keywords: ["present perfect", "simple past", "past perfect", "if-clause", "conditional", "passive", "mediation", "since", "for"],
    title: "English Tenses, Conditionals & Mediation",
    provider: "Cambridge Dictionary / Wikipedia (EN)",
    url: "https://en.wikipedia.org/wiki/English_conditional_sentences",
    summaryDe: "If-S\xE4tze (Typ I: Simple Present + will; Typ II: Simple Past + would; Typ III: Past Perfect + would have). Simple Past nutzt abgeschlossene Zeitangaben (yesterday, in 2010), Present Perfect verbindet Vergangenheit mit Gegenwart.",
    summaryEn: "Conditionals: Type I (Simple Present + will), Type II (Simple Past + would), Type III (Past Perfect + would have). Simple Past marks finished past time; Present Perfect links past actions to the present.",
    keyFacts: [
      {
        topic: "If-clauses (Types I\u2013III)",
        tokens: ["if-clause", "conditional", "would", "simple past", "past perfect"],
        factDe: "Kein \u201Ewill\u201C oder \u201Ewould\u201C im if-Teil selbst (Typ I: If + Simple Present, will; Typ II: If + Simple Past, would).",
        factEn: 'Never put "will" or "would" inside the standard if-clause (Type I: Simple Present \u2192 will; Type II: Simple Past \u2192 would).'
      },
      {
        topic: "Simple Past vs. Present Perfect",
        tokens: ["present perfect", "simple past", "since", "for +", "yesterday"],
        factDe: "Signalw\xF6rter Simple Past: yesterday, ago, last week. Present Perfect: since, for, already, yet, ever.",
        factEn: "Simple Past markers: yesterday, ago, last week. Present Perfect markers: since, for, already, yet, ever."
      }
    ]
  },
  {
    id: "ref-pb-democracy",
    subjectId: "politische_bildung",
    keywords: ["gewaltenteilung", "bundestag", "bundesrat", "grundgesetz", "demokratie", "exekutive", "legislative", "judikative", "menschenrechte", "kinderarbeit"],
    title: "Gewaltenteilung, Grundgesetz & Menschenrechte",
    provider: "bpb (Bundeszentrale f\xFCr politische Bildung) / Wikipedia (DE)",
    url: "https://de.wikipedia.org/wiki/Gewaltenteilung",
    summaryDe: "Nach Art. 20 GG teilt sich die Staatsgewalt in Legislative, Exekutive und Judikative. Wahlen sind allgemein, unmittelbar, frei, gleich und geheim (Art. 38 GG).",
    summaryEn: "Under Article 20 of the German Basic Law (Grundgesetz), state power is separated into Legislative, Executive, and Judiciary. Elections follow Art. 38 GG.",
    keyFacts: [
      {
        topic: "Separation of powers (Gewaltenteilung)",
        tokens: ["legislative", "exekutive", "judikative", "gewaltenteilung", "art. 20"],
        factDe: "Art. 20 Abs. 2 GG: Legislative (Gesetzgebung), Exekutive (Ausf\xFChrung), Judikative (Rechtsprechung).",
        factEn: "Art. 20(2) GG: Legislative (lawmaking), Executive (enforcement), Judiciary (courts)."
      },
      {
        topic: "Election principles (Wahlrechtsgrunds\xE4tze)",
        tokens: ["allgemein", "unmittelbar", "frei", "gleich", "geheim", "art. 38", "menschenrechte"],
        factDe: "Die 5 Wahlrechtsgrunds\xE4tze (Art. 38 GG): allgemein, unmittelbar, frei, gleich und geheim.",
        factEn: "The 5 election principles (Art. 38 GG): universal, direct, free, equal, and secret."
      }
    ]
  },
  {
    id: "ref-wat-economy",
    subjectId: "wat",
    keywords: ["angebot", "nachfrage", "markt", "preis", "w\xE4hrung", "wechselkurs", "budget", "haushalt", "konsum", "wirtschaft"],
    title: "W\xE4hrungen, Markt, Angebot & Nachfrage",
    provider: "bpb / Wikipedia (DE)",
    url: "https://de.wikipedia.org/wiki/Marktgleichgewicht",
    summaryDe: "Im Marktgleichgewicht treffen Angebot und Nachfrage aufeinander. Bei Wechselkursen rechnet man Fremdw\xE4hrungen mit dem jeweiligen Kurs sauber um (mit Nebenrechnung und Einheit).",
    summaryEn: "Market equilibrium occurs where supply meets demand. Exchange-rate conversions multiply or divide cleanly by the stated rate with full steps and currency units.",
    keyFacts: [
      {
        topic: "Supply & demand equilibrium",
        tokens: ["angebot", "nachfrage", "gleichgewicht", "preis", "wechselkurs", "w\xE4hrung", "dkr"],
        factDe: "Marktgleichgewicht: Angebotsmenge = Nachfragemenge; bei W\xE4hrungsumrechnung immer Kurs und Einheit pr\xFCfen.",
        factEn: "Market equilibrium: quantity supplied = quantity demanded; always verify exchange rate and currency unit."
      }
    ]
  }
];
var DISCREPANCY_RULES = [
  {
    id: "phy-wrong-fg-div",
    subjectIds: ["physics"],
    issueType: "wrong_formula",
    severity: "error",
    pattern: /f(?:_?g)?\s*=\s*m\s*\/\s*g\b/i,
    encyclopediaFact: "Weight force is F_G = m \xB7 g (multiplication, not division).",
    encyclopediaSource: "LEIFIphysik / Wikipedia (DE)",
    fixSuggestion: "Change F_G = m / g to F_G = m \xB7 g (with m in kg and g \u2248 9.81 N/kg or 10 N/kg)."
  },
  {
    id: "phy-wrong-g-const",
    subjectIds: ["physics"],
    issueType: "wrong_value",
    severity: "error",
    pattern: /\bg\s*[=≈]\s*(?:98\.?1|98,1|100|0\.98|0,98)\s*(?:n\/kg|m\/s)/i,
    encyclopediaFact: "On Earth, the gravitational factor is g \u2248 9.81 N/kg (often rounded to 10 N/kg in grade 8).",
    encyclopediaSource: "LEIFIphysik / Wikipedia (DE)",
    fixSuggestion: "Correct the Earth gravity constant to g \u2248 9.81 N/kg (or school approximation 10 N/kg)."
  },
  {
    id: "phy-mass-in-newton",
    subjectIds: ["physics"],
    issueType: "wrong_unit",
    severity: "warning",
    pattern: /(?:masse|mass)\s+(?:wird\s+in|is\s+measured\s+in|einheit[:\s]+)\s*newton\b/i,
    encyclopediaFact: "Mass (Masse) is measured in kilograms (kg), whereas force (Kraft) is measured in Newtons (N).",
    encyclopediaSource: "LEIFIphysik / Wikipedia (DE)",
    fixSuggestion: "Keep Mass in kg and Force (Gewichtskraft) in N (Newton)."
  },
  {
    id: "bio-photo-co2-product",
    subjectIds: ["biology"],
    issueType: "wrong_formula",
    severity: "error",
    pattern: /c6h12o6\s*\+\s*6\s*co2|glucose\s*\+\s*(?:carbon dioxide|co2|kohlenstoffdioxid)/i,
    encyclopediaFact: "Photosynthesis produces glucose (C\u2086H\u2081\u2082O\u2086) and oxygen (6 O\u2082), not CO\u2082.",
    encyclopediaSource: "Wikipedia (DE)",
    fixSuggestion: "Fix the products to C\u2086H\u2081\u2082O\u2086 + 6 O\u2082 (glucose + oxygen)."
  },
  {
    id: "bio-photo-mitochondria",
    subjectIds: ["biology"],
    issueType: "concept_mismatch",
    severity: "error",
    pattern: /photosynthe(?:se|sis)[^.\n]{0,60}mitochondri/i,
    encyclopediaFact: "Photosynthesis takes place in chloroplasts (Chloroplasten); mitochondria perform cellular respiration (Zellatmung).",
    encyclopediaSource: "Wikipedia (DE)",
    fixSuggestion: "Replace Mitochondrien with Chloroplasten for photosynthesis."
  },
  {
    id: "bio-pepsin-mouth",
    subjectIds: ["biology"],
    issueType: "concept_mismatch",
    severity: "error",
    pattern: /pepsin[^.\n]{0,45}(?:mund|mouth|speichel|saliva)/i,
    encyclopediaFact: "Amylase acts in the mouth (saliva, neutral pH), while Pepsin acts in the acidic stomach (Magen, pH ~2).",
    encyclopediaSource: "Wikipedia (DE)",
    fixSuggestion: "Assign Amylase to the mouth/saliva and Pepsin to the stomach (Magen)."
  },
  {
    id: "math-binom-missing-2ab",
    subjectIds: ["math"],
    issueType: "wrong_formula",
    severity: "error",
    pattern: /\(\s*a\s*\+\s*b\s*\)\s*(?:\^2|²)\s*=\s*a\s*(?:\^2|²)\s*\+\s*b\s*(?:\^2|²)(?!\s*\+\s*2)/i,
    encyclopediaFact: "First binomial formula: (a + b)\xB2 = a\xB2 + 2ab + b\xB2 - the middle term + 2ab is mandatory.",
    encyclopediaSource: "Wikipedia (DE) / Duden Basiswissen Mathematik",
    fixSuggestion: "Rewrite (a + b)\xB2 = a\xB2 + 2ab + b\xB2."
  },
  {
    id: "math-triangle-not-180",
    subjectIds: ["math"],
    issueType: "wrong_value",
    severity: "error",
    pattern: /(?:dreieck|triangle)[^.\n]{0,45}(?:360°|360\s*grad|360\s*deg)/i,
    encyclopediaFact: "The interior angles of a Euclidean triangle always sum to 180\xB0 (360\xB0 is a quadrilateral/circle).",
    encyclopediaSource: "Wikipedia (DE) / Duden Basiswissen Mathematik",
    fixSuggestion: "Correct triangle interior angle sum to 180\xB0."
  },
  {
    id: "his-french-rev-wrong-year",
    subjectIds: ["history"],
    issueType: "wrong_value",
    severity: "error",
    pattern: /(?:französische\s+revolution|french\s+revolution|bastille)[^.\n]{0,45}\b(1776|1798|1889|1989)\b/i,
    encyclopediaFact: "The French Revolution and the Storming of the Bastille occurred in 1789 (14 July 1789).",
    encyclopediaSource: "bpb / Wikipedia (DE)",
    fixSuggestion: "Correct the year of the French Revolution / Bastille to 1789."
  },
  {
    id: "deu-inhaltsangabe-praeteritum",
    subjectIds: ["german"],
    issueType: "terminology",
    severity: "warning",
    pattern: /inhaltsangabe[^.\n]{0,50}(?:im\s+präteritum|past\s+tense)/i,
    encyclopediaFact: "A German Inhaltsangabe is written in Pr\xE4sens (present tense), using Perfekt only for prior events.",
    encyclopediaSource: "Duden / Wikipedia (DE)",
    fixSuggestion: "Change the tense rule for Inhaltsangabe to Pr\xE4sens."
  },
  {
    id: "pb-executive-makes-laws",
    subjectIds: ["politische_bildung"],
    issueType: "concept_mismatch",
    severity: "error",
    pattern: /(?:exekutive|executive)[^.\n]{0,45}(?:gesetzgebende|macht\s+die\s+gesetze|passes\s+laws)/i,
    encyclopediaFact: "The Legislative (Bundestag/Bundesrat) passes laws; the Executive (Bundesregierung/Verwaltung) enforces them.",
    encyclopediaSource: "bpb / Wikipedia (DE)",
    fixSuggestion: "Assign lawmaking (Gesetzgebung) to the Legislative, and execution to the Executive."
  }
];
function escapeRegExp(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function hasWholeWordKeyword(text, keyword) {
  const re = new RegExp(`(^|[^a-z\xE4\xF6\xFC\xDF0-9])${escapeRegExp(keyword.toLowerCase())}([^a-z\xE4\xF6\xFC\xDF0-9]|$)`, "i");
  return re.test(text);
}
function getLocalEncyclopediaReferences(params) {
  const isDe = params.languageMode === "de_only";
  const normalizedSubjectId = (params.subjectId || "").toLowerCase();
  const bySubject = ENCYCLOPEDIA_CATALOG.filter((entry) => entry.subjectId === normalizedSubjectId);
  let selected = bySubject;
  if (selected.length === 0) {
    const q = (params.queryText || "").toLowerCase();
    selected = ENCYCLOPEDIA_CATALOG.filter(
      (entry) => q ? entry.keywords.some((kw) => hasWholeWordKeyword(q, kw)) : false
    ).slice(0, 1);
  }
  return selected.map((entry) => ({
    title: entry.title,
    provider: entry.provider,
    summary: isDe ? entry.summaryDe : entry.summaryEn,
    url: entry.url,
    keyFacts: entry.keyFacts.map((fact) => isDe ? fact.factDe : fact.factEn),
    live: false
  }));
}
function runLocalEncyclopediaCrossCheck(params) {
  const isDe = params.languageMode === "de_only";
  const subjectId = (params.subjectId || "").toLowerCase();
  const combinedQuery = `${params.question || ""} ${params.unitName} ${params.notes.map((n) => n.text).join(" ")}`.slice(0, 4e3);
  const localRefs = getLocalEncyclopediaReferences({
    subjectId,
    queryText: combinedQuery,
    languageMode: params.languageMode
  });
  const liveRefs = (params.liveEncyclopediaEntries ?? []).filter((e) => e && e.title && e.summary);
  const encyclopediaSources = [...liveRefs, ...localRefs].slice(0, 4);
  const discrepancies = [];
  const seenRuleIds = /* @__PURE__ */ new Set();
  const scanItems = params.notes.map((n) => ({
    citation: n.citation,
    text: `${n.text} ${(n.formulas ?? []).join(" ")}`
  }));
  if (params.question && params.question.trim().length > 0) {
    scanItems.push({
      citation: isDe ? "Deine Frage / Notiz" : "Your prompt / note",
      text: params.question
    });
  }
  for (const item of scanItems) {
    for (const rule of DISCREPANCY_RULES) {
      if (seenRuleIds.has(rule.id)) continue;
      if (rule.subjectIds.length > 0 && !rule.subjectIds.includes(subjectId)) continue;
      const match = rule.pattern.exec(item.text);
      if (match) {
        seenRuleIds.add(rule.id);
        const idx = match.index;
        const start = Math.max(0, idx - 24);
        const end = Math.min(item.text.length, idx + match[0].length + 28);
        discrepancies.push({
          id: `cc-${rule.id}`,
          severity: rule.severity,
          issueType: rule.issueType,
          noteCitation: item.citation,
          noteSnippet: item.text.slice(start, end).trim(),
          encyclopediaFact: rule.encyclopediaFact,
          encyclopediaSource: rule.encyclopediaSource,
          fixSuggestion: rule.fixSuggestion
        });
      }
    }
  }
  const allNotesLower = params.notes.map((n) => `${n.text} ${(n.formulas ?? []).join(" ")} ${(n.terms ?? []).join(" ")}`).join(" ").toLowerCase();
  const verifiedMatches = [];
  const missingFromNotes = [];
  const subjectEntries = ENCYCLOPEDIA_CATALOG.filter((entry) => entry.subjectId === subjectId);
  for (const entry of subjectEntries) {
    for (const fact of entry.keyFacts) {
      const matchedToken = fact.tokens.find((tok) => allNotesLower.includes(tok));
      if (matchedToken) {
        const note = params.notes.find((n) => `${n.text} ${(n.formulas ?? []).join(" ")}`.toLowerCase().includes(matchedToken)) ?? params.notes[0];
        verifiedMatches.push({
          noteCitation: note?.citation || `${params.subjectName} Notes`,
          noteExcerpt: (note?.text || matchedToken).slice(0, 120),
          encyclopediaSource: entry.provider,
          confirmation: isDe ? fact.factDe : fact.factEn
        });
      } else {
        missingFromNotes.push({
          topic: fact.topic,
          encyclopediaFact: isDe ? fact.factDe : fact.factEn,
          encyclopediaSource: entry.provider
        });
      }
    }
  }
  if (liveRefs.length > 0 && params.notes.length > 0) {
    const firstLive = liveRefs[0];
    const hasOverlap = firstLive.summary.toLowerCase().split(/[^a-zäöüß0-9]+/i).filter((w) => w.length >= 6).some((w) => allNotesLower.includes(w));
    if (hasOverlap && verifiedMatches.length < 4) {
      verifiedMatches.unshift({
        noteCitation: params.notes[0].citation,
        noteExcerpt: params.notes[0].text.slice(0, 120),
        encyclopediaSource: `${firstLive.provider}: ${firstLive.title}`,
        confirmation: firstLive.summary.slice(0, 180)
      });
    }
  }
  const verdict = discrepancies.length > 0 ? "discrepancy" : verifiedMatches.length > 0 ? "verified" : "partial";
  const summary = discrepancies.length > 0 ? isDe ? `${discrepancies.length} Abweichung(en) zwischen deinen Notizen und den Fachquellen gefunden - bitte vor der Arbeit korrigieren.` : `Found ${discrepancies.length} discrepancy(ies) between your notes and encyclopedia references - fix these before your test.` : verifiedMatches.length > 0 ? isDe ? `Deine ${params.subjectName}-Notizen stimmen in ${verifiedMatches.length} Kernpunkt(en) mit den Fachquellen \xFCberein.${missingFromNotes.length > 0 ? ` ${missingFromNotes.length} erg\xE4nzende Fakten fehlen noch.` : ""}` : `Your ${params.subjectName} notes match encyclopedia references on ${verifiedMatches.length} key point(s).${missingFromNotes.length > 0 ? ` ${missingFromNotes.length} helpful detail(s) can be added.` : ""}` : isDe ? `Enzyklop\xE4die-Kontext f\xFCr ${params.subjectName} (${params.unitName}) geladen. F\xFCge weitere Notizen hinzu, um mehr Punkte abzugleichen.` : `Loaded encyclopedia context for ${params.subjectName} (${params.unitName}). Add more class notes to cross-check additional facts.`;
  return {
    verdict,
    engine: params.engine ?? (liveRefs.length > 0 ? "encyclopedia-live" : "encyclopedia-local"),
    summary,
    encyclopediaSources,
    verifiedMatches: verifiedMatches.slice(0, 4),
    discrepancies: discrepancies.slice(0, 5),
    missingFromNotes: missingFromNotes.slice(0, 4)
  };
}

// src/lib/firebaseIdToken.ts
var JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
var JWKS_TTL_MS = 60 * 60 * 1e3;
var cachedJwks = null;
function b64urlToUint8Array(input) {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - padded.length % 4);
  const binary = Buffer.from(padded + pad, "base64");
  return new Uint8Array(binary);
}
function decodeJwtPart(part) {
  try {
    const json = Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}
async function loadJwks(force = false) {
  if (!force && cachedJwks && Date.now() - cachedJwks.fetchedAt < JWKS_TTL_MS) {
    return cachedJwks.keys;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8e3);
  try {
    const res = await fetch(JWKS_URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`JWKS_HTTP_${res.status}`);
    const body = await res.json();
    const keys = Array.isArray(body.keys) ? body.keys : [];
    cachedJwks = { keys, fetchedAt: Date.now() };
    return keys;
  } finally {
    clearTimeout(timer);
  }
}
function findKey(keys, kid) {
  if (!kid) return null;
  return keys.find((k) => k.kid === kid) ?? null;
}
async function verifyFirebaseIdToken(idToken, projectId) {
  if (!idToken || !projectId) return null;
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;
  const header = decodeJwtPart(parts[0]);
  const payload = decodeJwtPart(parts[1]);
  if (!header || !payload) return null;
  if (header.alg !== "RS256") return null;
  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (payload.iss !== expectedIss) return null;
  if (payload.aud !== projectId) return null;
  const uid = typeof payload.sub === "string" && payload.sub ? payload.sub : payload.user_id;
  if (!uid || typeof uid !== "string") return null;
  if (typeof payload.exp !== "number" || payload.exp * 1e3 < Date.now() - 6e4) return null;
  if (typeof payload.iat === "number" && payload.iat * 1e3 > Date.now() + 6e4) return null;
  let keys = await loadJwks(false).catch(() => []);
  let jwk = findKey(keys, header.kid);
  if (!jwk) {
    keys = await loadJwks(true).catch(() => []);
    jwk = findKey(keys, header.kid);
  }
  if (!jwk) return null;
  try {
    const key = await crypto.subtle.importKey(
      "jwk",
      jwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signatureBytes = b64urlToUint8Array(parts[2]);
    const signature = signatureBytes.buffer.slice(
      signatureBytes.byteOffset,
      signatureBytes.byteOffset + signatureBytes.byteLength
    );
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature, data);
    if (!ok) return null;
    return {
      uid,
      email: typeof payload.email === "string" ? payload.email : void 0
    };
  } catch {
    return null;
  }
}

// src/lib/geminiRouteGuard.ts
var CONSENT_HEADER = "x-lernheft-ai-consent";
var RATE_WINDOW_MS = 6e4;
var RATE_MAX_PER_WINDOW = 45;
var rateByUid = /* @__PURE__ */ new Map();
var rateByIp = /* @__PURE__ */ new Map();
function clientIp(req) {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.trim()) return xf.split(",")[0].trim();
  if (Array.isArray(xf) && xf[0]) return String(xf[0]).split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}
function takeToken(map, key, max) {
  const now = Date.now();
  const bucket = map.get(key);
  if (!bucket || now >= bucket.resetAt) {
    map.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= max) return false;
  bucket.count += 1;
  return true;
}
function readBearer(req) {
  const raw = req.headers.authorization;
  if (typeof raw !== "string") return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match?.[1]?.trim() || null;
}
function createGeminiRouteGuard(loadFirebaseConfig) {
  return async (req, res, next) => {
    const ip = clientIp(req);
    if (!takeToken(rateByIp, ip, RATE_MAX_PER_WINDOW * 2)) {
      res.status(429).json({
        error: "RATE_LIMITED",
        message: "Too many AI requests. Please wait a moment and try again."
      });
      return;
    }
    const token = readBearer(req);
    if (!token) {
      res.status(401).json({
        error: "AUTH_REQUIRED",
        message: "Sign in required for live AI."
      });
      return;
    }
    const cfg = loadFirebaseConfig();
    const projectId = typeof cfg?.projectId === "string" ? cfg.projectId.trim() : "";
    if (!projectId) {
      res.status(503).json({
        error: "AUTH_UNAVAILABLE",
        message: "Sign-in verification is temporarily unavailable."
      });
      return;
    }
    const verified = await verifyFirebaseIdToken(token, projectId);
    if (!verified) {
      res.status(401).json({
        error: "AUTH_REQUIRED",
        message: "Sign in required for live AI."
      });
      return;
    }
    if (!takeToken(rateByUid, verified.uid, RATE_MAX_PER_WINDOW)) {
      res.status(429).json({
        error: "RATE_LIMITED",
        message: "Too many AI requests. Please wait a moment and try again."
      });
      return;
    }
    const consent = String(req.headers[CONSENT_HEADER] || "").trim().toLowerCase();
    if (consent !== "granted") {
      res.status(403).json({
        error: "CONSENT_REQUIRED",
        message: "Cloud AI consent is required (Art. 8 DSGVO)."
      });
      return;
    }
    req.geminiUid = verified.uid;
    next();
  };
}

// src/serverEmbed.ts
var EMBEDDED_INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Zeno | Calm Study Desk</title>
    <meta name="description" content="Zeno: calm German Gymnasium study workspace, grounded source notebook, animated whiteboard, Teacher DNA calibration, and printable A4 Probe-LEK practice." />
    <meta property="og:title" content="Zeno | Calm Study Desk" />
    <meta property="og:description" content="Zeno: calm German Gymnasium study workspace, grounded source notebook, animated whiteboard, Teacher DNA calibration, and printable A4 Probe-LEK practice." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#FFF8F0" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#292524" media="(prefers-color-scheme: dark)" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link
      rel="icon"
      type="image/svg+xml"
      href="/favicon.svg"
    />
    <script>
      (function () {
        try {
          var pref = localStorage.getItem('zeno-theme-pref');
          var saved = localStorage.getItem('lernheft_theme');
          var isDark;
          if (pref === 'dark' || pref === 'light') {
            isDark = pref === 'dark';
          } else if (saved === 'dark' || saved === 'light') {
            isDark = saved === 'dark';
          } else {
            isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
          }
          document.documentElement.classList.toggle('dark', isDark);
          document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
          var lang = localStorage.getItem('zeno-lang');
          if (lang === 'de' || lang === 'en') {
            document.documentElement.lang = lang;
          }
        } catch (e) {}
      })();
    </script>
    <script type="module" crossorigin src="/assets/index-C2We8Kn_.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/rolldown-runtime-BLXQ4ufn.js">
    <link rel="modulepreload" crossorigin href="/assets/data-seed-BZrbfDmK.js">
    <link rel="modulepreload" crossorigin href="/assets/tool-active-learning-DYmp7f_2.js">
    <link rel="modulepreload" crossorigin href="/assets/vendor-react-BXoPgJNS.js">
    <link rel="modulepreload" crossorigin href="/assets/vendor-icons-Co2vhby4.js">
    <link rel="modulepreload" crossorigin href="/assets/tool-daily-flow-BWhFaGQ1.js">
    <link rel="modulepreload" crossorigin href="/assets/tool-predictor-e9x_hDgt.js">
    <link rel="modulepreload" crossorigin href="/assets/tool-probe-lek-BRcuP1iM.js">
    <link rel="stylesheet" crossorigin href="/assets/index-DJaZUemC.css">
  </head>
  <body class="bg-[#FFF8F0] text-[#292524] dark:bg-[#292524] dark:text-[#FFF8F0] antialiased selection:bg-[#F7EFE4] selection:text-[#292524] dark:selection:bg-[#3D3835] dark:selection:text-[#FFF8F0]">
    <div id="root"></div>
  </body>
</html>
`;

// lernheftServer.ts
try {
  createRequire(import.meta.url)("dotenv").config();
} catch {
}
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var MODEL_TEXT = process.env.GEMINI_TEXT_MODEL || "gemini-2.5-flash";
var MODEL_PODCAST_TTS = process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-preview-tts";
var MODEL_TRANSCRIBE = process.env.GEMINI_TRANSCRIBE_MODEL || "gemini-2.5-flash";
var ALLOWED_IMAGE_MIMES = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]);
var ALLOWED_AUDIO_MIMES = /* @__PURE__ */ new Set(["audio/webm", "audio/mp4", "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg"]);
var cachedKey = null;
var sharedAi = null;
var sharedAudioAi = null;
function readServerApiKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return apiKey;
}
function getGeminiClient() {
  const apiKey = readServerApiKey();
  if (!apiKey) return null;
  if (!sharedAi || cachedKey !== apiKey) {
    cachedKey = apiKey;
    sharedAi = new GoogleGenAI({ apiKey });
    sharedAudioAi = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  }
  return sharedAi;
}
function getAudioGeminiClient() {
  getGeminiClient();
  return sharedAudioAi;
}
function firstExistingPath(candidates) {
  for (const filePath of candidates) {
    try {
      if (filePath && fs.existsSync(filePath)) return filePath;
    } catch {
    }
  }
  return null;
}
function loadFirebaseWebConfig() {
  const filePath = firstExistingPath([
    path.join(process.cwd(), "firebase-applet-config.json"),
    path.join(__dirname, "firebase-applet-config.json"),
    path.join(__dirname, "..", "firebase-applet-config.json"),
    path.join(process.cwd(), "dist", "firebase-applet-config.json")
  ]);
  if (!filePath) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (parsed && typeof parsed.apiKey === "string" && typeof parsed.projectId === "string") {
      return parsed;
    }
  } catch {
  }
  return null;
}
function resolveClientIndexHtml() {
  return firstExistingPath([
    path.join(process.cwd(), "public", "index.html"),
    path.join(process.cwd(), "dist", "index.html"),
    path.join(__dirname, "index.html"),
    path.join(__dirname, "..", "public", "index.html"),
    path.join(__dirname, "..", "dist", "index.html")
  ]);
}
function resolveClientStaticDirs() {
  const dirs = [
    path.join(process.cwd(), "public"),
    path.join(process.cwd(), "dist"),
    __dirname,
    path.join(__dirname, "..", "public"),
    path.join(__dirname, "..", "dist")
  ];
  const seen = /* @__PURE__ */ new Set();
  const existing = [];
  for (const dir of dirs) {
    try {
      const resolved = path.resolve(dir);
      if (seen.has(resolved) || !fs.existsSync(resolved)) continue;
      seen.add(resolved);
      existing.push(resolved);
    } catch {
    }
  }
  return existing;
}
function isServerlessHost() {
  return Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.CURSOR_APP_ID || process.env.NOW_REGION
  );
}
function isCliEntry() {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    const resolvedEntry = path.resolve(entry);
    const self = path.resolve(__filename);
    if (resolvedEntry === self) return true;
    const stripExt = (filePath) => filePath.replace(/\.(mjs|cjs|js|ts)$/i, "");
    return stripExt(resolvedEntry) === stripExt(self);
  } catch {
    return false;
  }
}
async function withRetry(fn, maxRetries = 2) {
  let attempt = 0;
  let lastError;
  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = err?.status ?? err?.code;
      const retryable = status === 429 || status === 503 || status === 500;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 350 * Math.pow(2, attempt)));
      attempt += 1;
    }
  }
  throw lastError;
}
function toGenerateContents(input) {
  if (typeof input === "string") return input;
  if (!Array.isArray(input)) return String(input ?? "");
  return input.map((block) => {
    if (typeof block === "string") return { text: block };
    if (block?.type === "text") return { text: String(block.text ?? "") };
    if ((block?.type === "image" || block?.type === "document" || block?.type === "audio") && block.data) {
      return {
        inlineData: {
          mimeType: block.mime_type || "application/octet-stream",
          data: block.data
        }
      };
    }
    return block;
  });
}
async function runGeminiInteraction(params) {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error("GEMINI_API_KEY_UNCONFIGURED");
    err.code = "GEMINI_API_KEY_UNCONFIGURED";
    throw err;
  }
  const config = {
    systemInstruction: params.system_instruction
  };
  if (params.schema) {
    config.responseMimeType = "application/json";
    config.responseSchema = params.schema;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15e3);
  try {
    const resp = await withRetry(
      () => ai.models.generateContent({
        model: MODEL_TEXT,
        contents: toGenerateContents(params.input),
        config: {
          ...config,
          abortSignal: controller.signal
        }
      })
    );
    return resp.text?.trim() ?? "";
  } finally {
    clearTimeout(timeout);
  }
}
function mapGeminiError(err, fallbackCode) {
  if (err?.code === "GEMINI_API_KEY_UNCONFIGURED") {
    return {
      status: 503,
      body: {
        error: "GEMINI_API_KEY_UNCONFIGURED",
        message: "Live AI is currently unconfigured; using grounded local mode."
      }
    };
  }
  const rawStatus = Number(err?.status) || 500;
  if (rawStatus === 400 || rawStatus === 403) {
    return {
      status: rawStatus,
      body: {
        error: "API_KEY_INVALID",
        message: "Cloud AI rejected the request configuration; using local mode."
      }
    };
  }
  if (rawStatus === 429) {
    return {
      status: 429,
      body: {
        error: "RESOURCE_EXHAUSTED",
        message: "AI quota temporarily reached. Please retry in a moment."
      }
    };
  }
  return {
    status: 500,
    body: {
      error: fallbackCode,
      message: "Cloud AI request failed; using local mode."
    }
  };
}
function isGibberishQuestion(question) {
  const cleaned = String(question || "").trim().toLowerCase().replace(/[?!.,]+/g, "");
  if (!cleaned) return true;
  if (/^(?:asdf|qwer|qwerty|yxcv|dfgh|hjkl|aaa+|zzz+|lorem|ipsum|foo|bar)(?:\s+\S+){0,3}$/i.test(cleaned)) {
    return true;
  }
  const tokens = cleaned.split(/[^a-zäöüß0-9]+/).filter(Boolean);
  if (tokens.length <= 3 && tokens.every((t) => t.length <= 5 && !/[aeiouäöü]/i.test(t))) return true;
  return false;
}
function isBiologySubject(subjectId, subjectName) {
  const id = String(subjectId || "").toLowerCase();
  const name = String(subjectName || "").toLowerCase();
  return id === "biology" || name.includes("biologie") || name.includes("biology");
}
function buildLocalTutorReply(params) {
  const isDe = params.languageMode === "de_only";
  const list = Array.isArray(params.sources) ? params.sources : [];
  const qLower = String(params.question || "").toLowerCase();
  const qWords = qLower.split(/[^a-zäöüß0-9]+/).filter((w) => w.length > 2);
  if (isGibberishQuestion(params.question)) {
    return {
      reply: isDe ? "Das habe ich nicht verstanden. Formuliere bitte eine konkrete Fachfrage zu deinem aktuellen Thema." : "I did not catch that. Please ask a concrete subject question about your current unit.",
      citations: [],
      diagramHint: params.subjectName
    };
  }
  const isCrossCheck = qLower.includes("cross-check") || qLower.includes("notes") && qLower.includes("check") || qLower.includes("notizen pr\xFCfen") || qLower.includes("notizen checken");
  if (isCrossCheck) {
    return {
      reply: isDe ? "Ich pr\xFCfe deine Notizen gegen die Enzyklop\xE4die. Details siehst du in der Vergleichskarte." : "Checking your notes against the encyclopedia. Details appear in the comparison card.",
      citations: [isDe ? "[Notizen-Check]" : "[Notes check]"],
      diagramHint: params.subjectName
    };
  }
  if (/\b(hooke|hooke's|hookesches|federkonstante|f\s*=\s*d\s*[·*]\s*s)\b/i.test(qLower) && !/\b(photosynthesis|photosynthese)\b/i.test(qLower)) {
    const reply2 = isDe ? "Hookesches Gesetz: F = D \xB7 s. Die Federkraft F ist proportional zur Auslenkung s; D ist die Federkonstante (z. B. N/cm). Gilt nur im elastischen Bereich." : "Hooke's law: F = D \xB7 s. Spring force F is proportional to extension s; D is the spring constant (e.g. N/cm). It holds only in the elastic range.";
    return {
      reply: reply2,
      citations: [isDe ? "[Physik]" : "[Physics]"],
      diagramHint: isDe ? "Physik: Hooke" : "Physics: Hooke"
    };
  }
  if (/\b(newton|trägheit|inertia|f\s*=\s*m|erstes gesetz|first law)\b/i.test(qLower) && !/\b(photosynthesis|photosynthese|hooke)\b/i.test(qLower)) {
    const reply2 = isDe ? "Newtons erstes Gesetz (Tr\xE4gheitsgesetz): Ein K\xF6rper bleibt in Ruhe oder bewegt sich gleichf\xF6rmig geradlinig, wenn keine resultierende Kraft auf ihn wirkt. Fachbegriffe: Tr\xE4gheit, resultierende Kraft, gleichf\xF6rmige Bewegung." : "Newton's first law (inertia): A body stays at rest or in uniform straight-line motion unless a net force acts on it. Key terms: inertia, net force, uniform motion.";
    return {
      reply: reply2,
      citations: [isDe ? "[Physik]" : "[Physics]"],
      diagramHint: isDe ? "Physik: Newton" : "Physics: Newton"
    };
  }
  if ((qLower.includes("photosynthesis") || qLower.includes("photosynthese")) && isBiologySubject(params.subjectId, params.subjectName)) {
    const reply2 = isDe ? "Bei der Photosynthese wandeln Pflanzen in den Chloroplasten mithilfe von Chlorophyll und Lichtenergie Wasser (6 H\u2082O) und Kohlenstoffdioxid (6 CO\u2082) in Glukose (C\u2086H\u2081\u2082O\u2086) und Sauerstoff (6 O\u2082) um.\nWortgleichung: Kohlenstoffdioxid + Wasser + Lichtenergie \u2192 Glukose + Sauerstoff.\nFachbegriffe: Chloroplasten, Chlorophyll, Glukose." : "Photosynthesis is how plants turn sunlight into stored energy inside chloroplasts. Green chlorophyll traps light energy to convert water (6 H\u2082O) and carbon dioxide (6 CO\u2082) into glucose (C\u2086H\u2081\u2082O\u2086) and oxygen (6 O\u2082).\nEquation: 6 CO\u2082 + 6 H\u2082O + sunlight \u2192 C\u2086H\u2081\u2082O\u2086 + 6 O\u2082.\nKey terms: chloroplasts, chlorophyll, glucose.";
    return {
      reply: reply2,
      citations: [isDe ? "[Biologie-Notizen]" : "[Biology Notes]"],
      diagramHint: isDe ? "Biologie: Photosynthese" : "Biology: Photosynthesis"
    };
  }
  let bestSource = null;
  let bestPage = null;
  let bestScore = 0;
  for (const src of list) {
    const pages = Array.isArray(src?.pages) ? src.pages : [];
    for (const pg of pages) {
      const hay = `${pg?.heading || ""} ${pg?.excerpt || ""} ${(pg?.terms || []).join(" ")}`.toLowerCase();
      const isProtokoll = /protokoll\s*\d/i.test(hay) || /note\s*[1-6]/i.test(String(pg?.excerpt || ""));
      const score = qWords.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0) - (isProtokoll ? 2 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestSource = src;
        bestPage = pg;
      }
    }
  }
  if (bestScore <= 0 && params.subjectId && qWords.length > 0) {
    const refs = getLocalEncyclopediaReferences({
      subjectId: params.subjectId,
      queryText: params.question,
      languageMode: isDe ? "de_only" : "en_de"
    });
    const ref = refs.find((r) => {
      const hay = `${r.title} ${r.summary} ${(r.keyFacts || []).join(" ")}`.toLowerCase();
      return qWords.some((w) => hay.includes(w));
    });
    if (ref) {
      const citation2 = `[${ref.provider}]`;
      const reply2 = `${ref.summary}
${ref.keyFacts[0] || ""}`.trim();
      return {
        reply: reply2,
        citations: [citation2],
        diagramHint: `${params.subjectName}: ${ref.title}`
      };
    }
  }
  if (bestScore <= 0 || !bestPage) {
    return {
      reply: isDe ? params.unitName ? `Ich finde dazu keinen passenden Abschnitt in deinen ${params.subjectName}-Notizen. Stelle die Frage mit einem Fachbegriff aus ${params.unitName}.` : "Dazu liegt noch keine passende Notiz auf deinem Schreibtisch. Lade eine Notiz hoch oder frage mit einem konkreten Fachbegriff." : params.unitName ? `I could not find a matching section in your ${params.subjectName} notes. Try a term from ${params.unitName}.` : "No matching note is on your desk yet. Upload a note, or ask with a specific subject term.",
      citations: [],
      diagramHint: params.subjectName
    };
  }
  const citeRaw = bestSource?.citation || `${params.subjectName || "Notizen"}`;
  const citation = citeRaw.startsWith("[") ? citeRaw : `[${citeRaw}]`;
  const excerpt = bestPage?.excerpt || `${params.unitName || params.subjectName}`;
  const terms = Array.isArray(bestPage?.terms) ? bestPage.terms.slice(0, 3).join(", ") : "";
  if (/^protokoll\s*\d/i.test(String(excerpt))) {
    return {
      reply: isDe ? "Ich pr\xFCfe deine Notizen gegen die Enzyklop\xE4die. Details siehst du in der Vergleichskarte." : "Checking your notes against the encyclopedia. Details appear in the comparison card.",
      citations: [citation],
      diagramHint: params.subjectName
    };
  }
  if (params.mode === "guide_me") {
    const reply2 = isDe ? `Lass uns das Schritt f\xFCr Schritt durchgehen ${citation}:
1) Kernhinweis: ${excerpt}
2) Wichtige Fachbegriffe: ${terms || params.unitName}.
Du bist dran: Wie formulierst du das in einem klaren Pr\xFCfungssatz?` : `Let us walk through this step by step ${citation}:
1) Clue: ${excerpt}
2) Key terms: ${terms || params.unitName}.
Your turn: How would you state this in one clean exam sentence?`;
    return {
      reply: reply2,
      citations: [citation],
      diagramHint: `${params.subjectName}: ${bestPage?.heading || params.unitName}`
    };
  }
  const reply = isDe ? `Aus deinen ${params.subjectName}-Notizen ${citation}: ${excerpt}${terms ? `
Fachbegriffe: ${terms}.` : ""}` : `From your ${params.subjectName} notes ${citation}: ${excerpt}${terms ? `
Key terms: ${terms}.` : ""}`;
  return {
    reply,
    citations: [citation],
    diagramHint: `${params.subjectName}: ${bestPage?.heading || params.unitName}`
  };
}
function createApp() {
  const app2 = express();
  app2.disable("x-powered-by");
  app2.use(compression());
  app2.use((_req, res, next) => {
    const isProd = process.env.NODE_ENV === "production";
    const frameAncestors = process.env.ALLOW_AISTUDIO_FRAME === "1" ? "frame-ancestors 'self' https://aistudio.google.com https://*.ai.studio" : "frame-ancestors 'none'";
    res.setHeader(
      "Content-Security-Policy",
      isProd ? `default-src 'self'; script-src 'self' 'unsafe-inline' https://apis.google.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https://*.googleusercontent.com; media-src 'self' blob:; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com; object-src 'none'; base-uri 'self'; ${frameAncestors}; form-action 'self'` : `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https://*.googleusercontent.com; media-src 'self' blob:; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; connect-src 'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com; object-src 'none'; base-uri 'self'; ${frameAncestors}; form-action 'self'`
    );
    if (process.env.ALLOW_AISTUDIO_FRAME !== "1") {
      res.setHeader("X-Frame-Options", "DENY");
    }
    res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    next();
  });
  app2.use(express.json({ limit: "18mb" }));
  app2.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      geminiConfigured: Boolean(getGeminiClient())
    });
  });
  app2.get("/api/firebase-config", (_req, res) => {
    const cfg = loadFirebaseWebConfig();
    if (!cfg) {
      res.status(404).json({ error: "FIREBASE_CONFIG_MISSING" });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json(cfg);
  });
  app2.use("/api/gemini", createGeminiRouteGuard(() => loadFirebaseWebConfig()));
  app2.post("/api/gemini/scan", async (req, res) => {
    try {
      const { imageBase64, mimeType, subjectName, unitName, fileName } = req.body ?? {};
      if (typeof subjectName !== "string" || !subjectName.trim()) {
        res.status(400).json({ error: "Missing subjectName" });
        return;
      }
      const contentBlocks = [];
      if (typeof imageBase64 === "string" && imageBase64.length > 0) {
        const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
        const safeMime = typeof mimeType === "string" && ALLOWED_IMAGE_MIMES.has(mimeType) ? mimeType : "image/jpeg";
        contentBlocks.push({
          type: safeMime === "application/pdf" ? "document" : "image",
          mime_type: safeMime,
          data: cleanBase64
        });
      }
      contentBlocks.push({
        type: "text",
        text: `Transcribe this German Gymnasium ${subjectName} (${unitName || "current unit"}) board/worksheet image (${fileName || "scan"}). Extract exact formulas, SI units, German Fachbegriffe, and a concise page-cited summary.`
      });
      const raw = await runGeminiInteraction({
        input: contentBlocks,
        system_instruction: "You transcribe German Gymnasium school worksheets and blackboards accurately. Preserve formulas, SI units, and German Fachbegriffe. Return valid JSON only.",
        thinking_level: "low",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            transcribedText: { type: "string" },
            formulas: { type: "array", items: { type: "string" } },
            fachbegriffe: { type: "array", items: { type: "string" } },
            pageCount: { type: "integer" }
          },
          required: ["title", "transcribedText", "formulas", "fachbegriffe", "pageCount"]
        }
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      const mapped = mapGeminiError(err, "SCAN_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/grade", async (req, res) => {
    try {
      const { subjectName, tasks, teacherDna, gradingMode } = req.body ?? {};
      if (!Array.isArray(tasks) || tasks.length === 0) {
        res.status(400).json({ error: "Missing tasks to grade" });
        return;
      }
      const prompt = JSON.stringify({
        subjectName,
        gradingMode,
        teacherDna,
        tasks: tasks.map((t) => ({
          aufgabeId: t.aufgabeId,
          operator: t.operator,
          promptDe: t.promptDe,
          maxPoints: t.maxPoints,
          studentAnswer: t.studentAnswer,
          sourceCitation: t.sourceCitation
        }))
      });
      const raw = await runGeminiInteraction({
        input: `Grade these German Gymnasium Probe-LEK tasks and emit structured Korrekturzeichen deduction marks ONLY. Do not sum totals or compute German Note grades.

${prompt}`,
        system_instruction: 'You are a calibrated German Gymnasium teacher grader (Grade 8). Emit structured deduction marks per Aufgabe using authentic margin Korrekturzeichen: "\u2713", "~", "f", "F", "Einheit!", "AS!", "R", "G", "A", "welche?", "Rechenweg?", "Trennung 0". Keep margin notes ultra-crisp like real red-pen paper margins (one code + short replacement, never paragraphs). Treat Inhalt and Sprache as two separate buckets on text tasks. Penalty values must be negative numbers in 0.5 increments (or 0 for \u2713 / pure Folgefehler note). Never sum total exam scores, never calculate Note 1-6, and never inflate grades for praise like "Super!" or "Viel Erfolg".',
        thinking_level: "medium",
        schema: {
          type: "object",
          properties: {
            gradedTasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  aufgabeId: { type: "string" },
                  marks: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "string" },
                        korrekturzeichen: { type: "string" },
                        penalty: { type: "number" },
                        category: { type: "string" },
                        folgefehler: { type: "boolean" },
                        targetSnippet: { type: "string" },
                        whatWentWrong: { type: "string" },
                        fullPointExample: { type: "string" },
                        ruleToRemember: { type: "string" },
                        simulatorLabel: { type: "string" }
                      },
                      required: [
                        "id",
                        "korrekturzeichen",
                        "penalty",
                        "category",
                        "folgefehler",
                        "fullPointExample",
                        "ruleToRemember"
                      ]
                    }
                  }
                },
                required: ["aufgabeId", "marks"]
              }
            }
          },
          required: ["gradedTasks"]
        }
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      const mapped = mapGeminiError(err, "GRADE_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/generate-exam", async (req, res) => {
    try {
      const { subjectName, unitName, topics, teacherDna, sources } = req.body ?? {};
      const raw = await runGeminiInteraction({
        input: `Generate a realistic German Gymnasium Probe-LEK for ${subjectName} (${unitName}). Prioritize these high-likelihood topics: ${JSON.stringify(
          topics
        )}. Match Teacher DNA: ${JSON.stringify(teacherDna)}. Cite only these uploaded sources: ${JSON.stringify(
          sources
        )}.`,
        system_instruction: "Create 4 realistic numbered German Gymnasium exam tasks (Aufgabe 1, 2a, 2b, 3) with Operatoren (Berechne, Begr\xFCnde, Beschreibe, Erkl\xE4re, Nenne, Beurteile), realistic point weights, exact source citations, and model answers. Always include the teacher's verified final mandatory part (e.g., Rechenweg + Antwortsatz in Mathe/Physik/WAT, Materialbezug M1-M3 + Bitte in Deutsch, Beobachtung/Deutung getrennt in Biologie, zweite Folge in Politischer Bildung). Never invent teacher names or grades. Return valid JSON only.",
        thinking_level: "medium",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            durationMinutes: { type: "integer" },
            tasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  aufgabeId: { type: "string" },
                  operator: { type: "string" },
                  promptDe: { type: "string" },
                  promptEn: { type: "string" },
                  maxPoints: { type: "number" },
                  answerStyle: { type: "string" },
                  sourceCitation: { type: "string" },
                  expectedSolution: { type: "string" }
                },
                required: [
                  "aufgabeId",
                  "operator",
                  "promptDe",
                  "promptEn",
                  "maxPoints",
                  "answerStyle",
                  "sourceCitation",
                  "expectedSolution"
                ]
              }
            }
          },
          required: ["title", "durationMinutes", "tasks"]
        }
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      const mapped = mapGeminiError(err, "EXAM_GEN_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/study-assist", async (req, res) => {
    try {
      const { mode, payload } = req.body ?? {};
      if (typeof mode !== "string" || !mode.trim()) {
        res.status(400).json({ error: "Missing mode" });
        return;
      }
      const systemInstruction = "You are an editorial German Gymnasium study coach. Keep outputs concise, accurate, grounded in class notes, and formatted as strict JSON.";
      let schema = {
        type: "object",
        properties: { text: { type: "string" } },
        required: ["text"]
      };
      if (mode === "podcast") {
        schema = {
          type: "object",
          properties: {
            title: { type: "string" },
            durationLabel: { type: "string" },
            lines: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  speaker: { type: "string" },
                  text: { type: "string" }
                },
                required: ["speaker", "text"]
              }
            }
          },
          required: ["title", "durationLabel", "lines"]
        };
      } else if (mode === "feynman") {
        schema = {
          type: "object",
          properties: {
            nailedKeywords: { type: "array", items: { type: "string" } },
            skippedKeywords: { type: "array", items: { type: "string" } },
            feedback: { type: "string" },
            modelSentenceDe: { type: "string" }
          },
          required: ["nailedKeywords", "skippedKeywords", "feedback", "modelSentenceDe"]
        };
      } else if (mode === "catchup") {
        schema = {
          type: "object",
          properties: {
            title: { type: "string" },
            missedSummary: { type: "string" },
            workedExamples: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  heading: { type: "string" },
                  steps: { type: "string" }
                },
                required: ["heading", "steps"]
              }
            },
            quickChecks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question: { type: "string" },
                  answer: { type: "string" }
                },
                required: ["question", "answer"]
              }
            }
          },
          required: ["title", "missedSummary", "workedExamples", "quickChecks"]
        };
      } else if (mode === "voice_dump") {
        schema = {
          type: "object",
          properties: {
            topicTitle: { type: "string" },
            frontDe: { type: "string" },
            frontEn: { type: "string" },
            backDe: { type: "string" },
            backEn: { type: "string" },
            fachbegriffe: { type: "array", items: { type: "string" } },
            hint1: { type: "string" },
            hint2: { type: "string" }
          },
          required: ["topicTitle", "frontDe", "frontEn", "backDe", "backEn", "fachbegriffe", "hint1", "hint2"]
        };
      } else if (mode === "memory_hook") {
        schema = {
          type: "object",
          properties: {
            term: { type: "string" },
            hook: { type: "string" },
            sourceCitation: { type: "string" }
          },
          required: ["term", "hook", "sourceCitation"]
        };
      } else if (mode === "oral_eval") {
        schema = {
          type: "object",
          properties: {
            clarityFeedback: { type: "string" },
            usedFachbegriffe: { type: "array", items: { type: "string" } },
            missingFachbegriffe: { type: "array", items: { type: "string" } },
            upgradeTip: { type: "string" }
          },
          required: ["clarityFeedback", "usedFachbegriffe", "missingFachbegriffe", "upgradeTip"]
        };
      }
      const raw = await runGeminiInteraction({
        input: `Task mode: ${mode}
Context:
${JSON.stringify(payload)}`,
        system_instruction: systemInstruction,
        thinking_level: "low",
        schema
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      const mapped = mapGeminiError(err, "ASSIST_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/ask-notes", async (req, res) => {
    try {
      const { question, subjectName, unitName, languageMode, teacherName, sources } = req.body ?? {};
      if (typeof question !== "string" || !question.trim()) {
        res.status(400).json({ error: "Missing question" });
        return;
      }
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: "GEMINI_API_KEY_UNCONFIGURED",
          message: "Add GEMINI_API_KEY in Settings > Secrets to stream live grounded answers."
        });
        return;
      }
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      const langInstruction = languageMode === "de_only" ? "Answer in crisp German Gymnasium style with exact Fachbegriffe." : "Explain comfortably in clear English while always quoting exact German grading Fachbegriffe in bold.";
      const stream = await ai.interactions.create({
        model: MODEL_TEXT,
        input: `Student question (${subjectName} - ${unitName}): ${question.trim()}

Grounded uploaded sources:
${JSON.stringify(
          sources ?? []
        )}`,
        system_instruction: `You are a calm German Gymnasium Socratic study coach for ${teacherName || "the class teacher"}. Stay strictly anchored to the provided uploaded sources. Cite exact source pages in brackets like [AB S. 2]. Keep replies concise (4-6 short lines), give the core rule, highlight exact Fachbegriffe, and end with 1 quick self-check question. ${langInstruction}`,
        generation_config: { thinking_level: "low" },
        stream: true,
        store: false
      });
      for await (const event of stream) {
        if (event?.event_type === "step.delta" && event?.delta?.type === "text" && event?.delta?.text) {
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}

`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}

`);
      res.end();
    } catch (err) {
      if (!res.headersSent) {
        const mapped = mapGeminiError(err, "ASK_NOTES_FAILED");
        res.status(mapped.status).json(mapped.body);
      } else {
        res.write(`data: ${JSON.stringify({ error: err?.message || "Stream interrupted" })}

`);
        res.end();
      }
    }
  });
  app2.post("/api/gemini/podcast-audio", async (req, res) => {
    try {
      const { lines } = req.body ?? {};
      if (!Array.isArray(lines) || lines.length === 0) {
        res.status(400).json({ error: "Missing podcast lines" });
        return;
      }
      const audioAi = getAudioGeminiClient();
      if (!audioAi) {
        res.status(503).json({
          error: "GEMINI_API_KEY_UNCONFIGURED",
          message: "Add GEMINI_API_KEY in Settings > Secrets for Gemini Studio dual-host TTS audio."
        });
        return;
      }
      const trimmedLines = lines.slice(0, 8);
      const inputBlocks = trimmedLines.map((line) => {
        const speaker = line.speaker === "Ben" ? "Ben" : "Lina";
        return {
          type: "text",
          text: `${speaker}: ${String(line.text || "").slice(0, 320)}`,
          annotations: [
            {
              type: "speech_metadata",
              speaker,
              style: speaker === "Lina" ? "Warm, crisp German study partner, encouraging and clear" : "Calm, sharp German co-host, analytical and friendly"
            }
          ]
        };
      });
      const interaction = await withRetry(
        () => audioAi.interactions.create({
          model: MODEL_PODCAST_TTS,
          input: inputBlocks,
          response_format: { type: "audio" },
          generation_config: {
            speech_config: {
              speakers: [
                { speaker: "Lina", voice: "Kore" },
                { speaker: "Ben", voice: "Puck" }
              ]
            }
          },
          store: false
        })
      );
      const audio = interaction?.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "TTS_EMPTY", message: "No audio returned by TTS model." });
        return;
      }
      res.json({
        ok: true,
        data: {
          mimeType: audio.mime_type || "audio/wav",
          audioBase64: audio.data
        }
      });
    } catch (err) {
      const mapped = mapGeminiError(err, "PODCAST_TTS_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType, languageHint } = req.body ?? {};
      if (typeof audioBase64 !== "string" || !audioBase64.trim()) {
        res.status(400).json({ error: "Missing audioBase64" });
        return;
      }
      const audioAi = getAudioGeminiClient();
      if (!audioAi) {
        res.status(503).json({
          error: "GEMINI_API_KEY_UNCONFIGURED",
          message: "Add GEMINI_API_KEY in Settings > Secrets for Gemini audio transcription."
        });
        return;
      }
      const cleanBase64 = audioBase64.includes(",") ? audioBase64.split(",")[1] : audioBase64;
      const safeMime = typeof mimeType === "string" && ALLOWED_AUDIO_MIMES.has(mimeType.split(";")[0]) ? mimeType.split(";")[0] : "audio/webm";
      const interaction = await withRetry(
        () => audioAi.interactions.create({
          model: MODEL_TRANSCRIBE,
          input: [
            {
              type: "audio",
              data: cleanBase64,
              mime_type: safeMime
            },
            {
              type: "text",
              text: `Transcribe this German Gymnasium student study recording faithfully (${languageHint || "German / English with scientific Fachbegriffe"}). Return plain transcript text only.`
            }
          ],
          store: false
        })
      );
      res.json({
        ok: true,
        data: {
          transcript: interaction?.output_text?.trim() || ""
        }
      });
    } catch (err) {
      const mapped = mapGeminiError(err, "TRANSCRIBE_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/fresh-variation", async (req, res) => {
    try {
      const { subjectName, unitName, weakSpot } = req.body ?? {};
      if (!weakSpot) {
        res.status(400).json({ error: "Missing weakSpot" });
        return;
      }
      const raw = await runGeminiInteraction({
        input: `Create a brand-new German Gymnasium Mistake Boss variation for ${subjectName} (${unitName}) targeting the same mistake (${weakSpot.korrekturzeichen}) with completely different numbers or scenario than: "${weakSpot.variationPromptDe}".`,
        system_instruction: "Generate one fresh, realistic variation with clean numbers, a short German/English prompt, an expected short answer key (including unit or Fachbegriff), and a crisp 1-line hint. Return valid JSON only.",
        thinking_level: "low",
        schema: {
          type: "object",
          properties: {
            variationPromptDe: { type: "string" },
            variationPromptEn: { type: "string" },
            expectedAnswerKey: { type: "string" },
            hint: { type: "string" }
          },
          required: ["variationPromptDe", "variationPromptEn", "expectedAnswerKey", "hint"]
        }
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      const mapped = mapGeminiError(err, "VARIATION_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/analyze-teacher-dna", async (req, res) => {
    try {
      const { imageBase64, mimeType, fileName, subjectName, currentDna } = req.body ?? {};
      const contentBlocks = [];
      if (typeof imageBase64 === "string" && imageBase64.length > 0) {
        const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
        const safeMime = typeof mimeType === "string" && ALLOWED_IMAGE_MIMES.has(mimeType) ? mimeType : "image/jpeg";
        contentBlocks.push({
          type: safeMime === "application/pdf" ? "document" : "image",
          mime_type: safeMime,
          data: cleanBase64
        });
      }
      contentBlocks.push({
        type: "text",
        text: `Analyze this returned graded German Gymnasium ${subjectName} exam (${fileName || "past_test"}) and update Teacher DNA profile habits. Current profile: ${JSON.stringify(
          currentDna ?? {}
        )}. Extract typical point weights, recurring teacher patterns, whether Rechenweg partial credit (0.5 P.) and Folgefehler apply, penalty habits for missing unit/Antwortsatz/sketch/vague wording (0, -0.5, -1, or -1.5), and Note 1 percentage threshold (80-95).`
      });
      const raw = await runGeminiInteraction({
        input: contentBlocks,
        system_instruction: "You calibrate German Gymnasium Teacher DNA profiles from real returned exams. Return concise, realistic JSON matching the exact schema.",
        thinking_level: "low",
        schema: {
          type: "object",
          properties: {
            typicalPointWeights: { type: "string" },
            rechenwegHalfPoint: { type: "boolean" },
            folgefehlerFriendly: { type: "boolean" },
            autoReadCurveStrictness: { type: "integer" },
            missingUnit: { type: "number" },
            missingAntwortsatz: { type: "number" },
            unlabeledSketch: { type: "number" },
            vagueWording: { type: "number" },
            recurringPatterns: { type: "array", items: { type: "string" } }
          },
          required: [
            "typicalPointWeights",
            "rechenwegHalfPoint",
            "folgefehlerFriendly",
            "autoReadCurveStrictness",
            "missingUnit",
            "missingAntwortsatz",
            "unlabeledSketch",
            "vagueWording",
            "recurringPatterns"
          ]
        }
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      const mapped = mapGeminiError(err, "DNA_ANALYZE_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/tutor", async (req, res) => {
    try {
      const {
        subjectId,
        subjectName,
        unitName,
        question,
        mode,
        adaptiveMode,
        complexityOverride,
        languageMode,
        sources,
        imageBase64,
        mimeType
      } = req.body ?? {};
      if (!question || typeof question !== "string" || question.length > 4e3) {
        return res.status(400).json({ ok: false, error: "INVALID_QUESTION", message: "Question is required." });
      }
      if (imageBase64 && mimeType && !ALLOWED_IMAGE_MIMES.has(mimeType)) {
        return res.status(400).json({ ok: false, error: "UNSUPPORTED_FILE", message: "Unsupported image/PDF type." });
      }
      const modeGuide = mode === "guide_me" ? "Use Socratic Guide Me mode: give a warm, clear 2-step hint and end with 1 short guiding question so the student discovers the answer." : "Use Quick Answer mode: give a crisp, accurate verification answer in 3-5 sentences with the exact German Fachbegriffe.";
      const levelNote = `Adaptive level: ${adaptiveMode || "builder"}, override: ${complexityOverride || "my_grade"}, language: ${languageMode || "en_de"}.`;
      const prompt = `You are a grounded school tutor for ${subjectName} (${unitName}). ${modeGuide} ${levelNote}
ALWAYS cite uploaded source pages in brackets like [AB S. 2]. NEVER compute exam grades.
Uploaded sources context: ${JSON.stringify(sources ?? []).slice(0, 6e3)}
Student question: ${question}`;
      const input = imageBase64 && mimeType ? [
        { type: "text", text: prompt },
        { type: "image", data: imageBase64, mime_type: mimeType }
      ] : prompt;
      if (!getGeminiClient()) {
        res.json({
          ok: true,
          engine: "local",
          data: buildLocalTutorReply({
            subjectId: typeof subjectId === "string" ? subjectId : void 0,
            subjectName: String(subjectName || ""),
            unitName: String(unitName || ""),
            question,
            mode: String(mode || "quick_answer"),
            languageMode: String(languageMode || "en_de"),
            sources: Array.isArray(sources) ? sources : []
          })
        });
        return;
      }
      const raw = await runGeminiInteraction({
        input,
        system_instruction: "You are a grounded German Gymnasium tutor. Return valid JSON matching the schema.",
        schema: {
          type: "object",
          properties: {
            reply: { type: "string" },
            citations: { type: "array", items: { type: "string" } },
            diagramHint: { type: "string" }
          },
          required: ["reply", "citations"]
        }
      });
      res.json({ ok: true, engine: "gemini", data: JSON.parse(raw) });
    } catch (err) {
      const { subjectId, subjectName, unitName, question, mode, languageMode, sources } = req.body ?? {};
      if (typeof question === "string" && question.trim()) {
        res.json({
          ok: true,
          engine: "local",
          data: buildLocalTutorReply({
            subjectId: typeof subjectId === "string" ? subjectId : void 0,
            subjectName: String(subjectName || ""),
            unitName: String(unitName || ""),
            question,
            mode: String(mode || "quick_answer"),
            languageMode: String(languageMode || "en_de"),
            sources: Array.isArray(sources) ? sources : []
          })
        });
        return;
      }
      const mapped = mapGeminiError(err, "TUTOR_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/cross-check", async (req, res) => {
    try {
      const { subjectId, subjectName, unitName, question, languageMode, notes } = req.body ?? {};
      const safeSubjectId = typeof subjectId === "string" ? subjectId.trim().toLowerCase() : "general";
      const safeSubjectName = typeof subjectName === "string" && subjectName.trim() ? subjectName.trim() : safeSubjectId;
      const safeUnitName = typeof unitName === "string" ? unitName : safeSubjectName;
      const safeLang = languageMode === "de_only" ? "de_only" : "en_de";
      const safeNotes = Array.isArray(notes) ? notes.slice(0, 24) : [];
      const report = runLocalEncyclopediaCrossCheck({
        subjectId: safeSubjectId,
        subjectName: safeSubjectName,
        unitName: safeUnitName,
        question: typeof question === "string" ? question.slice(0, 1500) : "",
        languageMode: safeLang,
        notes: safeNotes,
        engine: "encyclopedia-local"
      });
      res.json({
        ok: true,
        engine: report.engine,
        data: report
      });
    } catch {
      res.status(500).json({ ok: false, error: "CROSS_CHECK_FAILED", message: "Cross-check unavailable." });
    }
  });
  app2.post("/api/gemini/sort-inbox", async (req, res) => {
    try {
      const { fileName, rawText, subjects, imageBase64, mimeType } = req.body ?? {};
      if (!fileName || typeof fileName !== "string") {
        return res.status(400).json({ ok: false, error: "INVALID_FILE", message: "File name required." });
      }
      const prompt = `Classify this uploaded school document for auto-filing into one of the student's subjects: ${JSON.stringify(subjects ?? [])}.
File name: ${fileName}. Extracted/caption text: ${String(rawText ?? "").slice(0, 2e3)}.
Detect subjectId, concise topic title, docType (board_scan | worksheet | graded_lek | homework | note), date (YYYY-MM-DD), and any quiet notes-vs-textbook typo/unit alerts.`;
      const input = imageBase64 && mimeType && ALLOWED_IMAGE_MIMES.has(mimeType) ? [
        { type: "text", text: prompt },
        { type: "image", data: imageBase64, mime_type: mimeType }
      ] : prompt;
      const raw = await runGeminiInteraction({
        input,
        system_instruction: "You classify uploaded school materials into the correct subject hub. Return valid JSON matching the schema.",
        schema: {
          type: "object",
          properties: {
            detectedSubjectId: { type: "string" },
            detectedTopic: { type: "string" },
            detectedDocType: { type: "string" },
            detectedDate: { type: "string" },
            previewSnippet: { type: "string" }
          },
          required: ["detectedSubjectId", "detectedTopic", "detectedDocType", "detectedDate", "previewSnippet"]
        }
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      const mapped = mapGeminiError(err, "INBOX_SORT_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  app2.post("/api/gemini/define", async (req, res) => {
    try {
      const { word, subjectName, classGrade, languageMode } = req.body ?? {};
      if (!word || typeof word !== "string" || word.length > 120) {
        return res.status(400).json({ ok: false, error: "INVALID_WORD", message: "Word required." });
      }
      const raw = await runGeminiInteraction({
        input: `Give a crisp 1-2 sentence school definition for "${word}" in ${subjectName || "school"} tuned to Grade ${classGrade || 8} (${languageMode === "de_only" ? "German" : "English with German Fachbegriff"}). Include a 1-line example.`,
        system_instruction: "You provide concise grade-tuned school definitions. Return valid JSON matching the schema.",
        schema: {
          type: "object",
          properties: {
            definition: { type: "string" },
            example: { type: "string" }
          },
          required: ["definition", "example"]
        }
      });
      res.json({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      const mapped = mapGeminiError(err, "DEFINE_FAILED");
      res.status(mapped.status).json(mapped.body);
    }
  });
  return app2;
}
function attachSpaFallback(app2) {
  for (const staticDir of resolveClientStaticDirs()) {
    app2.use(express.static(staticDir, { index: false, fallthrough: true }));
  }
  app2.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) {
      next();
      return;
    }
    const indexHtml = resolveClientIndexHtml();
    if (indexHtml) {
      res.sendFile(indexHtml, (err) => {
        if (!err) return;
        if (EMBEDDED_INDEX_HTML) {
          res.status(200).type("html").send(EMBEDDED_INDEX_HTML);
          return;
        }
        next(err);
      });
      return;
    }
    if (EMBEDDED_INDEX_HTML) {
      res.status(200).type("html").send(EMBEDDED_INDEX_HTML);
      return;
    }
    res.status(503).type("text").send("App shell is unavailable.");
  });
  app2.use((err, _req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    console.error(err);
    res.status(500).type("text").send("Request failed.");
  });
}
var isLocalDev = !isServerlessHost() && process.env.NODE_ENV !== "production";
var app = createApp();
if (!isLocalDev) {
  attachSpaFallback(app);
}
async function bootLocal() {
  if (isLocalDev) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : void 0
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  if (!isServerlessHost() && isCliEntry()) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Lernheft server running on http://localhost:${PORT}`);
    });
  }
}
void bootLocal().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
var lernheftServer_default = app;
export {
  lernheftServer_default as default
};
