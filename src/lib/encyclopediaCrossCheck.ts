import type { GroundedSource, LanguageMode } from '../types/study';

export interface EncyclopediaSourceEntry {
  title: string;
  provider: string;
  summary: string;
  url?: string;
  keyFacts: string[];
  live?: boolean;
}

export interface CrossCheckDiscrepancy {
  id: string;
  severity: 'error' | 'warning';
  issueType: 'wrong_formula' | 'wrong_value' | 'wrong_unit' | 'concept_mismatch' | 'terminology';
  noteCitation: string;
  noteSnippet: string;
  encyclopediaFact: string;
  encyclopediaSource: string;
  fixSuggestion: string;
}

export interface CrossCheckMatch {
  noteCitation: string;
  noteExcerpt: string;
  encyclopediaSource: string;
  confirmation: string;
}

export interface CrossCheckMissingFact {
  topic: string;
  encyclopediaFact: string;
  encyclopediaSource: string;
}

export interface EncyclopediaCrossCheckReport {
  verdict: 'verified' | 'partial' | 'discrepancy';
  engine: 'encyclopedia-live' | 'encyclopedia-local';
  summary: string;
  encyclopediaSources: EncyclopediaSourceEntry[];
  verifiedMatches: CrossCheckMatch[];
  discrepancies: CrossCheckDiscrepancy[];
  missingFromNotes: CrossCheckMissingFact[];
}

export interface CrossCheckNoteSnippet {
  citation: string;
  fileName: string;
  text: string;
  formulas: string[];
  terms: string[];
}

interface CatalogEntry {
  id: string;
  subjectId: string;
  keywords: string[];
  title: string;
  provider: string;
  url: string;
  summaryDe: string;
  summaryEn: string;
  keyFacts: Array<{
    topic: string;
    tokens: string[];
    factDe: string;
    factEn: string;
  }>;
}

interface DiscrepancyRule {
  id: string;
  subjectIds: string[];
  issueType: CrossCheckDiscrepancy['issueType'];
  severity: CrossCheckDiscrepancy['severity'];
  pattern: RegExp;
  encyclopediaFact: string;
  encyclopediaSource: string;
  fixSuggestion: string;
}

const ENCYCLOPEDIA_CATALOG: CatalogEntry[] = [
  {
    id: 'ref-phy-mechanics',
    subjectId: 'physics',
    keywords: ['kraft', 'force', 'newton', 'hebel', 'lever', 'flaschenzug', 'pulley', 'hooke', 'feder', 'goldene regel'],
    title: 'Mechanik: Kräfte, Hooke, Hebel & Flaschenzug',
    provider: 'LEIFIphysik / Wikipedia (DE)',
    url: 'https://de.wikipedia.org/wiki/Hookesches_Gesetz',
    summaryDe:
      'Gewichtskraft F_G = m · g (auf der Erde g ≈ 9,81 N/kg bzw. 10 N/kg). Hookesches Gesetz: F = D · s. Goldene Regel der Mechanik: Was man an Kraft spart, muss man an Weg zusetzen.',
    summaryEn:
      'Weight force is F_G = m · g (Earth g ≈ 9.81 N/kg, often rounded to 10 N/kg in grade 8). Hooke’s law: F = D · s. Golden Rule of Mechanics: force saved is paid in distance.',
    keyFacts: [
      {
        topic: 'Weight force (Gewichtskraft)',
        tokens: ['f_g', 'm · g', 'm*g', 'gewichtskraft', '10 n/kg', '9,81'],
        factDe: 'Gewichtskraft: F_G = m · g (Masse in kg, g ≈ 9,81 N/kg bzw. 10 N/kg).',
        factEn: 'Weight force: F_G = m · g (mass in kg, g ≈ 9.81 N/kg or 10 N/kg).',
      },
      {
        topic: 'Hooke’s law (Hookesches Gesetz)',
        tokens: ['hooke', 'd · s', 'd*s', 'federkonstante', 'n/cm', 'n/m'],
        factDe: 'Hookesches Gesetz: F = D · s (Federkonstante D = F / s in N/m oder N/cm).',
        factEn: 'Hooke’s law: F = D · s (spring constant D = F / s in N/m or N/cm).',
      },
      {
        topic: 'Golden Rule of Mechanics (Goldene Regel)',
        tokens: ['goldene regel', 'flaschenzug', 'kraft sparen', 'hebel', 'f_z = f_g'],
        factDe: 'Goldene Regel der Mechanik: Was man an Kraft spart, muss man an Weg zusetzen (F_Zug = F_G / n, s_Zug = n · h).',
        factEn: 'Golden Rule of Mechanics: Whatever force you save must be paid in distance (F_pull = F_G / n, s_pull = n · h).',
      },
    ],
  },
  {
    id: 'ref-bio-photo-digest',
    subjectId: 'biology',
    keywords: [
      'photosynthese',
      'photosynthesis',
      'chloroplast',
      'chlorophyll',
      'glukose',
      'glucose',
      'verdauung',
      'enzym',
      'amylase',
      'pepsin',
      'lipase',
      'fettfleck',
      'iod',
      'stärke',
      'blut',
      'kapillaren',
      'hämoglobin',
    ],
    title: 'Photosynthese, Zellbiologie & Verdauung',
    provider: 'Wikipedia (DE)',
    url: 'https://de.wikipedia.org/wiki/Photosynthese',
    summaryDe:
      'Bei der Photosynthese wandeln Pflanzen in den Chloroplasten mithilfe von Chlorophyll und Lichtenergie CO₂ und H₂O in Glucose (C₆H₁₂O₆) und Sauerstoff (O₂) um. Verdauungsenzyme wirken substrat- und pH-spezifisch.',
    summaryEn:
      'In photosynthesis, plants use chlorophyll and sunlight inside chloroplasts to convert CO₂ and H₂O into glucose (C₆H₁₂O₆) and oxygen (O₂). Digestive enzymes are substrate- and pH-specific.',
    keyFacts: [
      {
        topic: 'Photosynthesis equation (Photosynthese)',
        tokens: ['photosynthe', 'chloroplast', 'chlorophyll', '6co2', 'c6h12o6', 'glukose', 'glucose', 'sauerstoff'],
        factDe: 'Photosynthese-Gleichung: 6 CO₂ + 6 H₂O + Lichtenergie → C₆H₁₂O₆ + 6 O₂ (in den Chloroplasten).',
        factEn: 'Photosynthesis equation: 6 CO₂ + 6 H₂O + sunlight → C₆H₁₂O₆ + 6 O₂ (inside chloroplasts).',
      },
      {
        topic: 'Enzyme specificity (Verdauungsenzyme)',
        tokens: ['amylase', 'pepsin', 'lipase', 'enzym', 'schlüssel-schloss', 'stärke', 'eiweiß', 'fett'],
        factDe: 'Amylase spaltet Stärke im Mund bei neutralem pH (~7); Pepsin spaltet Proteine im Magen bei saurem pH (~2).',
        factEn: 'Amylase breaks down starch in the mouth at neutral pH (~7); pepsin breaks down proteins in the stomach at acidic pH (~2).',
      },
      {
        topic: 'Gas exchange in capillaries (Kapillaren)',
        tokens: ['kapillar', 'hämoglobin', 'diffusion', 'blut'],
        factDe: 'Der Gasaustausch (O₂ / CO₂) erfolgt durch Diffusion über die einschichtigen Wände der Kapillaren; Hämoglobin bindet O₂.',
        factEn: 'Gas exchange (O₂ / CO₂) occurs by diffusion across single-cell capillary walls; hemoglobin binds O₂.',
      },
    ],
  },
  {
    id: 'ref-math-algebra',
    subjectId: 'math',
    keywords: ['lineare funktion', 'steigung', 'achsenabschnitt', 'binom', 'dreieck', 'pythagoras', 'prozent', 'term', 'bruch', 'nullstelle', 'kreis'],
    title: 'Lineare Funktionen, Terme & Geometrie',
    provider: 'Wikipedia (DE) / Duden Basiswissen Mathematik',
    url: 'https://de.wikipedia.org/wiki/Lineare_Funktion',
    summaryDe:
      'Lineare Funktionen haben die Form f(x) = m·x + n (Steigung m = Δy/Δx, y-Achsenabschnitt n). Binomische Formeln: (a+b)² = a² + 2ab + b², (a−b)² = a² − 2ab + b², (a+b)(a−b) = a² − b².',
    summaryEn:
      'Linear functions take the form f(x) = m·x + n (slope m = Δy/Δx, y-intercept n). Binomial identities: (a+b)² = a² + 2ab + b², (a−b)² = a² − 2ab + b², (a+b)(a−b) = a² − b².',
    keyFacts: [
      {
        topic: 'Linear function slope & intercept',
        tokens: ['m*x', 'mx +', 'm·x', 'steigung', 'achsenabschnitt', 'linear', 'f(x)'],
        factDe: 'Lineare Funktion: f(x) = m·x + n mit Steigung m = (y₂ − y₁)/(x₂ − x₁) und y-Achsenabschnitt n.',
        factEn: 'Linear function: f(x) = m·x + n with slope m = (y₂ − y₁)/(x₂ − x₁) and y-intercept n.',
      },
      {
        topic: 'Binomial formulas (Binomische Formeln)',
        tokens: ['binom', '2ab', 'a²', 'klammer'],
        factDe: '1. Binomische Formel: (a + b)² = a² + 2ab + b² (Mittelterm 2ab darf nicht fehlen).',
        factEn: 'First binomial formula: (a + b)² = a² + 2ab + b² (never drop the middle term 2ab).',
      },
      {
        topic: 'Triangle angle sum & Pythagoras',
        tokens: ['180°', 'pythagoras', 'dreieck', 'winkel', 'hypotenuse', 'u = 2 · π'],
        factDe: 'Innenwinkelsumme im Dreieck = 180°; im rechtwinkligen Dreieck gilt a² + b² = c² (c = Hypotenuse).',
        factEn: 'Interior angle sum of a triangle = 180°; in a right triangle, a² + b² = c² (c = hypotenuse).',
      },
    ],
  },
  {
    id: 'ref-his-modern',
    subjectId: 'history',
    keywords: ['revolution', '1789', '1848', 'weimar', 'industrialisierung', 'dampfmaschine', 'quelle', 'absolutismus', 'verfassung', 'kaiserreich'],
    title: 'Französische Revolution, 1848 & Industrialisierung',
    provider: 'bpb / Wikipedia (DE)',
    url: 'https://de.wikipedia.org/wiki/Franz%C3%B6sische_Revolution',
    summaryDe:
      'Die Französische Revolution begann 1789 (Sturm auf die Bastille: 14. Juli 1789). Die Industrialisierung begann ab ca. 1760 in Großbritannien (James Watt: Dampfmaschine) und führte zur Sozialen Frage.',
    summaryEn:
      'The French Revolution began in 1789 (Storming of the Bastille: 14 July 1789). Industrialization started around 1760 in Britain (James Watt’s steam engine) and triggered the Social Question.',
    keyFacts: [
      {
        topic: 'French Revolution key dates (1789)',
        tokens: ['1789', 'bastille', 'stände', 'revolution'],
        factDe: 'Französische Revolution (1789): Sturm auf die Bastille am 14.07.1789; Abschaffung der Ständegesellschaft.',
        factEn: 'French Revolution (1789): Storming of the Bastille on 14 July 1789; abolition of the Three Estates.',
      },
      {
        topic: 'Industrialization (Industrialisierung)',
        tokens: ['industrialisierung', 'dampfmaschine', '1769', '1835', 'soziale frage', 'fabrik'],
        factDe: 'Industrialisierung begann in Großbritannien ab ca. 1760 (James Watt: Dampfmaschine) und führte zur Sozialen Frage.',
        factEn: 'Industrialization began in Britain around 1760 (James Watt’s steam engine) and triggered the Social Question.',
      },
      {
        topic: 'Historical source analysis (Quellenanalyse)',
        tokens: ['quelle', 'autor', 'adressat', 'intention', 'einordnung'],
        factDe: 'Quellenanalyse umfasst immer: formale Einordnung (Autor, Datum, Quellenart, Adressat), Inhaltswiedergabe und Bewertung.',
        factEn: 'Historical source analysis requires: formal metadata (author, date, type, audience), summary, and critical evaluation.',
      },
    ],
  },
  {
    id: 'ref-deu-grammar',
    subjectId: 'german',
    keywords: ['inhaltsangabe', 'präsens', 'konjunktiv', 'erörterung', 'argument', 'gedicht', 'metapher', 'ballade', 'fontane', '3-b-regel'],
    title: 'Inhaltsangabe, Erörterung & Stilmittel',
    provider: 'Duden / Wikipedia (DE)',
    url: 'https://de.wikipedia.org/wiki/Inhaltsangabe',
    summaryDe:
      'Eine Inhaltsangabe steht im Präsens (Vorzeitigkeit im Perfekt), verzichtet auf wörtliche Rede (nutzt Konjunktiv I) und nennt im Einleitungssatz Titel, Autor, Textsorte, Erscheinungsjahr und Thema.',
    summaryEn:
      'A German summary (Inhaltsangabe) uses present tense (Präsens), avoids direct quotes (uses Konjunktiv I for reported speech), and states title, author, genre, year, and theme in the intro.',
    keyFacts: [
      {
        topic: 'Inhaltsangabe tense & indirect speech',
        tokens: ['präsens', 'konjunktiv', 'inhaltsangabe', 'einleitungssatz', 'sachlich'],
        factDe: 'Inhaltsangabe: konsequent im Präsens schreiben, sachlich bleiben, indirekte Rede im Konjunktiv I.',
        factEn: 'Inhaltsangabe: write strictly in Präsens, keep an objective tone, and use Konjunktiv I for indirect speech.',
      },
      {
        topic: 'Argumentation structure (Erörterung)',
        tokens: ['these', 'argument', 'beispiel', 'beleg', '3-b', 'erörterung'],
        factDe: 'Vollständiges Argument nach dem Dreischritt: Behauptung (These) → Begründung (Argument) → Beispiel/Beleg.',
        factEn: 'Complete argument structure: Claim (These) → Reasoning (Argument) → Evidence/Example (Beispiel).',
      },
    ],
  },
  {
    id: 'ref-eng-grammar',
    subjectId: 'english',
    keywords: ['present perfect', 'simple past', 'past perfect', 'if-clause', 'conditional', 'passive', 'mediation', 'since', 'for'],
    title: 'English Tenses, Conditionals & Mediation',
    provider: 'Cambridge Dictionary / Wikipedia (EN)',
    url: 'https://en.wikipedia.org/wiki/English_conditional_sentences',
    summaryDe:
      'If-Sätze (Typ I: Simple Present + will; Typ II: Simple Past + would; Typ III: Past Perfect + would have). Simple Past nutzt abgeschlossene Zeitangaben (yesterday, in 2010), Present Perfect verbindet Vergangenheit mit Gegenwart.',
    summaryEn:
      'Conditionals: Type I (Simple Present + will), Type II (Simple Past + would), Type III (Past Perfect + would have). Simple Past marks finished past time; Present Perfect links past actions to the present.',
    keyFacts: [
      {
        topic: 'If-clauses (Types I–III)',
        tokens: ['if-clause', 'conditional', 'would', 'simple past', 'past perfect'],
        factDe: 'Kein „will“ oder „would“ im if-Teil selbst (Typ I: If + Simple Present, will; Typ II: If + Simple Past, would).',
        factEn: 'Never put "will" or "would" inside the standard if-clause (Type I: Simple Present → will; Type II: Simple Past → would).',
      },
      {
        topic: 'Simple Past vs. Present Perfect',
        tokens: ['present perfect', 'simple past', 'since', 'for +', 'yesterday'],
        factDe: 'Signalwörter Simple Past: yesterday, ago, last week. Present Perfect: since, for, already, yet, ever.',
        factEn: 'Simple Past markers: yesterday, ago, last week. Present Perfect markers: since, for, already, yet, ever.',
      },
    ],
  },
  {
    id: 'ref-pb-democracy',
    subjectId: 'politische_bildung',
    keywords: ['gewaltenteilung', 'bundestag', 'bundesrat', 'grundgesetz', 'demokratie', 'exekutive', 'legislative', 'judikative', 'menschenrechte', 'kinderarbeit'],
    title: 'Gewaltenteilung, Grundgesetz & Menschenrechte',
    provider: 'bpb (Bundeszentrale für politische Bildung) / Wikipedia (DE)',
    url: 'https://de.wikipedia.org/wiki/Gewaltenteilung',
    summaryDe:
      'Nach Art. 20 GG teilt sich die Staatsgewalt in Legislative, Exekutive und Judikative. Wahlen sind allgemein, unmittelbar, frei, gleich und geheim (Art. 38 GG).',
    summaryEn:
      'Under Article 20 of the German Basic Law (Grundgesetz), state power is separated into Legislative, Executive, and Judiciary. Elections follow Art. 38 GG.',
    keyFacts: [
      {
        topic: 'Separation of powers (Gewaltenteilung)',
        tokens: ['legislative', 'exekutive', 'judikative', 'gewaltenteilung', 'art. 20'],
        factDe: 'Art. 20 Abs. 2 GG: Legislative (Gesetzgebung), Exekutive (Ausführung), Judikative (Rechtsprechung).',
        factEn: 'Art. 20(2) GG: Legislative (lawmaking), Executive (enforcement), Judiciary (courts).',
      },
      {
        topic: 'Election principles (Wahlrechtsgrundsätze)',
        tokens: ['allgemein', 'unmittelbar', 'frei', 'gleich', 'geheim', 'art. 38', 'menschenrechte'],
        factDe: 'Die 5 Wahlrechtsgrundsätze (Art. 38 GG): allgemein, unmittelbar, frei, gleich und geheim.',
        factEn: 'The 5 election principles (Art. 38 GG): universal, direct, free, equal, and secret.',
      },
    ],
  },
  {
    id: 'ref-wat-economy',
    subjectId: 'wat',
    keywords: ['angebot', 'nachfrage', 'markt', 'preis', 'währung', 'wechselkurs', 'budget', 'haushalt', 'konsum', 'wirtschaft'],
    title: 'Währungen, Markt, Angebot & Nachfrage',
    provider: 'bpb / Wikipedia (DE)',
    url: 'https://de.wikipedia.org/wiki/Marktgleichgewicht',
    summaryDe:
      'Im Marktgleichgewicht treffen Angebot und Nachfrage aufeinander. Bei Wechselkursen rechnet man Fremdwährungen mit dem jeweiligen Kurs sauber um (mit Nebenrechnung und Einheit).',
    summaryEn:
      'Market equilibrium occurs where supply meets demand. Exchange-rate conversions multiply or divide cleanly by the stated rate with full steps and currency units.',
    keyFacts: [
      {
        topic: 'Supply & demand equilibrium',
        tokens: ['angebot', 'nachfrage', 'gleichgewicht', 'preis', 'wechselkurs', 'währung', 'dkr'],
        factDe: 'Marktgleichgewicht: Angebotsmenge = Nachfragemenge; bei Währungsumrechnung immer Kurs und Einheit prüfen.',
        factEn: 'Market equilibrium: quantity supplied = quantity demanded; always verify exchange rate and currency unit.',
      },
    ],
  },
];

const DISCREPANCY_RULES: DiscrepancyRule[] = [
  {
    id: 'phy-wrong-fg-div',
    subjectIds: ['physics'],
    issueType: 'wrong_formula',
    severity: 'error',
    pattern: /f(?:_?g)?\s*=\s*m\s*\/\s*g\b/i,
    encyclopediaFact: 'Weight force is F_G = m · g (multiplication, not division).',
    encyclopediaSource: 'LEIFIphysik / Wikipedia (DE)',
    fixSuggestion: 'Change F_G = m / g to F_G = m · g (with m in kg and g ≈ 9.81 N/kg or 10 N/kg).',
  },
  {
    id: 'phy-wrong-g-const',
    subjectIds: ['physics'],
    issueType: 'wrong_value',
    severity: 'error',
    pattern: /\bg\s*[=≈]\s*(?:98\.?1|98,1|100|0\.98|0,98)\s*(?:n\/kg|m\/s)/i,
    encyclopediaFact: 'On Earth, the gravitational factor is g ≈ 9.81 N/kg (often rounded to 10 N/kg in grade 8).',
    encyclopediaSource: 'LEIFIphysik / Wikipedia (DE)',
    fixSuggestion: 'Correct the Earth gravity constant to g ≈ 9.81 N/kg (or school approximation 10 N/kg).',
  },
  {
    id: 'phy-mass-in-newton',
    subjectIds: ['physics'],
    issueType: 'wrong_unit',
    severity: 'warning',
    pattern: /(?:masse|mass)\s+(?:wird\s+in|is\s+measured\s+in|einheit[:\s]+)\s*newton\b/i,
    encyclopediaFact: 'Mass (Masse) is measured in kilograms (kg), whereas force (Kraft) is measured in Newtons (N).',
    encyclopediaSource: 'LEIFIphysik / Wikipedia (DE)',
    fixSuggestion: 'Keep Mass in kg and Force (Gewichtskraft) in N (Newton).',
  },
  {
    id: 'bio-photo-co2-product',
    subjectIds: ['biology'],
    issueType: 'wrong_formula',
    severity: 'error',
    pattern: /c6h12o6\s*\+\s*6\s*co2|glucose\s*\+\s*(?:carbon dioxide|co2|kohlenstoffdioxid)/i,
    encyclopediaFact: 'Photosynthesis produces glucose (C₆H₁₂O₆) and oxygen (6 O₂), not CO₂.',
    encyclopediaSource: 'Wikipedia (DE)',
    fixSuggestion: 'Fix the products to C₆H₁₂O₆ + 6 O₂ (glucose + oxygen).',
  },
  {
    id: 'bio-photo-mitochondria',
    subjectIds: ['biology'],
    issueType: 'concept_mismatch',
    severity: 'error',
    pattern: /photosynthe(?:se|sis)[^.\n]{0,60}mitochondri/i,
    encyclopediaFact: 'Photosynthesis takes place in chloroplasts (Chloroplasten); mitochondria perform cellular respiration (Zellatmung).',
    encyclopediaSource: 'Wikipedia (DE)',
    fixSuggestion: 'Replace Mitochondrien with Chloroplasten for photosynthesis.',
  },
  {
    id: 'bio-pepsin-mouth',
    subjectIds: ['biology'],
    issueType: 'concept_mismatch',
    severity: 'error',
    pattern: /pepsin[^.\n]{0,45}(?:mund|mouth|speichel|saliva)/i,
    encyclopediaFact: 'Amylase acts in the mouth (saliva, neutral pH), while Pepsin acts in the acidic stomach (Magen, pH ~2).',
    encyclopediaSource: 'Wikipedia (DE)',
    fixSuggestion: 'Assign Amylase to the mouth/saliva and Pepsin to the stomach (Magen).',
  },
  {
    id: 'math-binom-missing-2ab',
    subjectIds: ['math'],
    issueType: 'wrong_formula',
    severity: 'error',
    pattern: /\(\s*a\s*\+\s*b\s*\)\s*(?:\^2|²)\s*=\s*a\s*(?:\^2|²)\s*\+\s*b\s*(?:\^2|²)(?!\s*\+\s*2)/i,
    encyclopediaFact: 'First binomial formula: (a + b)² = a² + 2ab + b² - the middle term + 2ab is mandatory.',
    encyclopediaSource: 'Wikipedia (DE) / Duden Basiswissen Mathematik',
    fixSuggestion: 'Rewrite (a + b)² = a² + 2ab + b².',
  },
  {
    id: 'math-triangle-not-180',
    subjectIds: ['math'],
    issueType: 'wrong_value',
    severity: 'error',
    pattern: /(?:dreieck|triangle)[^.\n]{0,45}(?:360°|360\s*grad|360\s*deg)/i,
    encyclopediaFact: 'The interior angles of a Euclidean triangle always sum to 180° (360° is a quadrilateral/circle).',
    encyclopediaSource: 'Wikipedia (DE) / Duden Basiswissen Mathematik',
    fixSuggestion: 'Correct triangle interior angle sum to 180°.',
  },
  {
    id: 'his-french-rev-wrong-year',
    subjectIds: ['history'],
    issueType: 'wrong_value',
    severity: 'error',
    pattern: /(?:französische\s+revolution|french\s+revolution|bastille)[^.\n]{0,45}\b(1776|1798|1889|1989)\b/i,
    encyclopediaFact: 'The French Revolution and the Storming of the Bastille occurred in 1789 (14 July 1789).',
    encyclopediaSource: 'bpb / Wikipedia (DE)',
    fixSuggestion: 'Correct the year of the French Revolution / Bastille to 1789.',
  },
  {
    id: 'deu-inhaltsangabe-praeteritum',
    subjectIds: ['german'],
    issueType: 'terminology',
    severity: 'warning',
    pattern: /inhaltsangabe[^.\n]{0,50}(?:im\s+präteritum|past\s+tense)/i,
    encyclopediaFact: 'A German Inhaltsangabe is written in Präsens (present tense), using Perfekt only for prior events.',
    encyclopediaSource: 'Duden / Wikipedia (DE)',
    fixSuggestion: 'Change the tense rule for Inhaltsangabe to Präsens.',
  },
  {
    id: 'pb-executive-makes-laws',
    subjectIds: ['politische_bildung'],
    issueType: 'concept_mismatch',
    severity: 'error',
    pattern: /(?:exekutive|executive)[^.\n]{0,45}(?:gesetzgebende|macht\s+die\s+gesetze|passes\s+laws)/i,
    encyclopediaFact: 'The Legislative (Bundestag/Bundesrat) passes laws; the Executive (Bundesregierung/Verwaltung) enforces them.',
    encyclopediaSource: 'bpb / Wikipedia (DE)',
    fixSuggestion: 'Assign lawmaking (Gesetzgebung) to the Legislative, and execution to the Executive.',
  },
];

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWholeWordKeyword(text: string, keyword: string): boolean {
  const re = new RegExp(`(^|[^a-zäöüß0-9])${escapeRegExp(keyword.toLowerCase())}([^a-zäöüß0-9]|$)`, 'i');
  return re.test(text);
}

export function extractNoteSnippets(sources: GroundedSource[]): CrossCheckNoteSnippet[] {
  const out: CrossCheckNoteSnippet[] = [];
  for (const src of sources.slice(0, 8)) {
    const pages = src.pages ?? [];
    if (pages.length === 0) {
      out.push({
        citation: src.shortCitation || src.fileName,
        fileName: src.fileName,
        text: src.fileName,
        formulas: [],
        terms: [],
      });
    } else {
      for (const pg of pages.slice(0, 4)) {
        const text = [
          pg.heading,
          pg.excerptDe,
          pg.excerptEn,
          ...(pg.formulas ?? []),
          ...(pg.fachbegriffe ?? []),
        ]
          .filter(Boolean)
          .join(' - ');
        out.push({
          citation: `${src.shortCitation} S. ${pg.pageNumber}`,
          fileName: src.fileName,
          text,
          formulas: pg.formulas ?? [],
          terms: pg.fachbegriffe ?? [],
        });
      }
    }
  }
  return out;
}

/**
 * Strictly subject-isolated reference lookup:
 * - If the active subject exists in the catalog, return ONLY that subject's entries.
 *   Never leak Math ("Duden Basiswissen Mathematik") into Biology via substring matches
 *   like "funktion" in "Struktur-Funktions-Prinzip" or "fläche" in "Oberfläche".
 * - Whole-word keyword fallback runs ONLY for unknown/custom subjects.
 */
export function getLocalEncyclopediaReferences(params: {
  subjectId: string;
  queryText?: string;
  languageMode: LanguageMode;
}): EncyclopediaSourceEntry[] {
  const isDe = params.languageMode === 'de_only';
  const normalizedSubjectId = (params.subjectId || '').toLowerCase();
  const bySubject = ENCYCLOPEDIA_CATALOG.filter((entry) => entry.subjectId === normalizedSubjectId);

  let selected = bySubject;
  if (selected.length === 0) {
    const q = (params.queryText || '').toLowerCase();
    selected = ENCYCLOPEDIA_CATALOG.filter((entry) =>
      q ? entry.keywords.some((kw) => hasWholeWordKeyword(q, kw)) : false
    ).slice(0, 1);
  }

  return selected.map((entry) => ({
    title: entry.title,
    provider: entry.provider,
    summary: isDe ? entry.summaryDe : entry.summaryEn,
    url: entry.url,
    keyFacts: entry.keyFacts.map((fact) => (isDe ? fact.factDe : fact.factEn)),
    live: false,
  }));
}

export function runLocalEncyclopediaCrossCheck(params: {
  subjectId: string;
  subjectName: string;
  unitName: string;
  question?: string;
  languageMode: LanguageMode;
  notes: CrossCheckNoteSnippet[];
  liveEncyclopediaEntries?: EncyclopediaSourceEntry[];
  engine?: 'encyclopedia-live' | 'encyclopedia-local';
}): EncyclopediaCrossCheckReport {
  const isDe = params.languageMode === 'de_only';
  const subjectId = (params.subjectId || '').toLowerCase();
  const combinedQuery = `${params.question || ''} ${params.unitName} ${params.notes.map((n) => n.text).join(' ')}`.slice(0, 4000);

  const localRefs = getLocalEncyclopediaReferences({
    subjectId,
    queryText: combinedQuery,
    languageMode: params.languageMode,
  });
  const liveRefs = (params.liveEncyclopediaEntries ?? []).filter((e) => e && e.title && e.summary);
  const encyclopediaSources = (liveRefs.length > 0 ? liveRefs : localRefs).slice(0, 4);

  const discrepancies: CrossCheckDiscrepancy[] = [];
  const seenRuleIds = new Set<string>();
  const scanItems: Array<{ citation: string; text: string }> = params.notes.map((n) => ({
    citation: n.citation,
    text: `${n.text} ${(n.formulas ?? []).join(' ')}`,
  }));
  if (params.question && params.question.trim().length > 0) {
    scanItems.push({
      citation: isDe ? 'Deine Frage / Notiz' : 'Your prompt / note',
      text: params.question,
    });
  }

  for (const item of scanItems) {
    for (const rule of DISCREPANCY_RULES) {
      if (seenRuleIds.has(rule.id)) continue;
      // Strict subject isolation: never fire another subject's discrepancy rule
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
          fixSuggestion: rule.fixSuggestion,
        });
      }
    }
  }

  const allNotesLower = params.notes
    .map((n) => `${n.text} ${(n.formulas ?? []).join(' ')} ${(n.terms ?? []).join(' ')}`)
    .join(' ')
    .toLowerCase();

  const verifiedMatches: CrossCheckMatch[] = [];
  const missingFromNotes: CrossCheckMissingFact[] = [];
  const subjectEntries = liveRefs.length > 0 ? [] : ENCYCLOPEDIA_CATALOG.filter((entry) => entry.subjectId === subjectId);

  for (const entry of subjectEntries) {
    for (const fact of entry.keyFacts) {
      const matchedToken = fact.tokens.find((tok) => allNotesLower.includes(tok));
      if (matchedToken) {
        const note =
          params.notes.find((n) => `${n.text} ${(n.formulas ?? []).join(' ')}`.toLowerCase().includes(matchedToken)) ??
          params.notes[0];
        verifiedMatches.push({
          noteCitation: note?.citation || `${params.subjectName} Notes`,
          noteExcerpt: (note?.text || matchedToken).slice(0, 120),
          encyclopediaSource: entry.provider,
          confirmation: isDe ? fact.factDe : fact.factEn,
        });
      } else {
        missingFromNotes.push({
          topic: fact.topic,
          encyclopediaFact: isDe ? fact.factDe : fact.factEn,
          encyclopediaSource: entry.provider,
        });
      }
    }
  }

  if (liveRefs.length > 0 && params.notes.length > 0) {
    for (const live of liveRefs) {
      if (verifiedMatches.length >= 4) break;
      const liveHay = `${live.title} ${live.summary} ${(live.keyFacts ?? []).join(' ')}`.toLowerCase();
      const overlappingNote = params.notes.find((note) => {
        const noteHay = `${note.text} ${(note.formulas ?? []).join(' ')} ${(note.terms ?? []).join(' ')}`.toLowerCase();
        return noteHay
          .split(/[^a-zäöüß0-9]+/i)
          .filter((word) => word.length >= 5)
          .some((word) => liveHay.includes(word));
      });
      if (!overlappingNote) continue;
      verifiedMatches.unshift({
        noteCitation: overlappingNote.citation,
        noteExcerpt: overlappingNote.text.slice(0, 120),
        encyclopediaSource: `${live.provider}: ${live.title}`,
        confirmation: live.summary.slice(0, 180),
      });
    }
  }

  const verdict: EncyclopediaCrossCheckReport['verdict'] =
    discrepancies.length > 0 ? 'discrepancy' : verifiedMatches.length > 0 ? 'verified' : 'partial';

  const summary =
    discrepancies.length > 0
      ? isDe
        ? `${discrepancies.length} Abweichung(en) zwischen deinen Notizen und den Fachquellen gefunden - bitte vor der Arbeit korrigieren.`
        : `Found ${discrepancies.length} discrepancy(ies) between your notes and encyclopedia references - fix these before your test.`
      : verifiedMatches.length > 0
        ? isDe
          ? `Deine ${params.subjectName}-Notizen stimmen in ${verifiedMatches.length} Kernpunkt(en) mit den Fachquellen überein.${
              missingFromNotes.length > 0 ? ` ${missingFromNotes.length} ergänzende Fakten fehlen noch.` : ''
            }`
          : `Your ${params.subjectName} notes match encyclopedia references on ${verifiedMatches.length} key point(s).${
              missingFromNotes.length > 0 ? ` ${missingFromNotes.length} helpful detail(s) can be added.` : ''
            }`
        : isDe
          ? `Enzyklopädie-Kontext für ${params.subjectName} (${params.unitName}) geladen. Füge weitere Notizen hinzu, um mehr Punkte abzugleichen.`
          : `Loaded encyclopedia context for ${params.subjectName} (${params.unitName}). Add more class notes to cross-check additional facts.`;

  return {
    verdict,
    engine: params.engine ?? (liveRefs.length > 0 ? 'encyclopedia-live' : 'encyclopedia-local'),
    summary,
    encyclopediaSources,
    verifiedMatches: verifiedMatches.slice(0, 4),
    discrepancies: discrepancies.slice(0, 5),
    missingFromNotes: missingFromNotes.slice(0, 4),
  };
}
