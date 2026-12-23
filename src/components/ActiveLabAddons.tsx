import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, RotateCcw } from 'lucide-react';
import type { LanguageMode, SubjectHub } from '../types/study';
import { checkEquationSteps } from '../utils/gradingEngine';

interface ActiveLabAddonsProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
}

interface ReverseQuizItem {
  id: string;
  prompt: string;
  hiddenTarget: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface TimelineStep {
  id: string;
  label: string;
  order: number;
}

function getReverseQuizItems(subjectId: string): ReverseQuizItem[] {
  switch (subjectId) {
    case 'biology':
      return [
        {
          id: 'rq-bio-1',
          prompt: 'Schlüssel-Schloss-Prinzip: Welches Enzym spaltet Stärke bereits im Mund in kleinere Zuckerbausteine?',
          hiddenTarget: 'Enzym (Stärke)',
          options: ['Amylase', 'Pepsin', 'Lipase', 'Galle'],
          correctIndex: 0,
          explanation: 'Amylase aus dem Speichel spaltet Stärke (Vielfachzucker); Pepsin wirkt erst im sauren Magen auf Eiweiße.',
        },
        {
          id: 'rq-bio-2',
          prompt: 'Fettverdauung: Welche Rolle übernimmt die Galle im Zwölffingerdarm?',
          hiddenTarget: 'Funktion der Galle',
          options: [
            'Zerlegt große Fetttropfen in kleine Tröpfchen (Oberflächenvergrößerung)',
            'Spaltet Fett chemisch direkt zu Aminosäuren',
            'Bildet Salzsäure im Magen',
            'Transportiert Sauerstoff im Blutplasma',
          ],
          correctIndex: 0,
          explanation: 'Galle ist kein Enzym, sondern emulgiert Fett, damit Lipasen eine größere Angriffsfläche haben.',
        },
        {
          id: 'rq-bio-3',
          prompt: 'Blutgerinnung: Was fängt rote Blutzellen an einer Wunde ein, bevor Schorf entsteht?',
          hiddenTarget: 'Gerinnungsstruktur',
          options: ['Engmaschiges Fibrin-Netz', 'Amylase-Ketten', 'Zellkerne der Erythrozyten', 'Gallenblasen-Tröpfchen'],
          correctIndex: 0,
          explanation: 'Blutplättchen lösen die Bildung von Fibrinfäden aus, die ein Netz bilden und mit roten Blutzellen den Blutpfropf formen.',
        },
      ];
    case 'math':
      return [
        {
          id: 'rq-math-1',
          prompt: 'Gegeben: f(x) = m · x + n. Was gibt die Variable n grafisch an?',
          hiddenTarget: 'Bedeutung von n',
          options: ['y-Achsenabschnitt (0 | n)', 'Steigung der Geraden', 'Nullstelle auf der x-Achse', 'Radius des Kreises'],
          correctIndex: 0,
          explanation: 'Setzt man x = 0 ein, erhält man f(0) = n - dort schneidet die Gerade die y-Achse.',
        },
        {
          id: 'rq-math-2',
          prompt: 'Kreisfläche A = π · r². Wie lautet die korrekt umgestellte Formel nach dem Radius r?',
          hiddenTarget: 'Umstellung nach r',
          options: ['r = √(A / π)', 'r = A / (2 · π)', 'r = (A · π)²', 'r = A − π'],
          correctIndex: 0,
          explanation: 'Erst durch π teilen (r² = A / π), dann die Quadratwurzel ziehen: r = √(A / π).',
        },
      ];
    case 'german':
      return [
        {
          id: 'rq-de-1',
          prompt: '3-B-Regel beim Argumentieren: Was fehlt nach Behauptung und Begründung für volle Punktzahl?',
          hiddenTarget: '3. Baustein',
          options: ['Konkretes Beispiel / Textbeleg', 'Neue Gegenfrage ohne Bezug', 'Wiederholung der Einleitung', 'Englische Umgangssprache'],
          correctIndex: 0,
          explanation: 'Behauptung → Begründung → konkretes Beispiel (oder Textstelle mit Zeilenangabe) sichert volle Punkte im Fach Deutsch.',
        },
        {
          id: 'rq-de-2',
          prompt: 'Novelle „Unterm Birnbaum“: Welche Funktion hat der Birnbaum als literarisches Merkmal?',
          hiddenTarget: 'Novellen-Merkmal',
          options: ['Dingsymbol / zentrales Leitmotiv', 'Auktorialer Erzähler', 'Innerer Monolog', 'Regieanweisung'],
          correctIndex: 0,
          explanation: 'Der Birnbaum zieht sich als zentrales Dingsymbol durch Schuld, Täuschung und Entlarvung.',
        },
      ];
    case 'english':
      return [
        {
          id: 'rq-en-1',
          prompt: 'Present Perfect time markers: Which word pairs with a starting point ("1957", "Monday", "last Friday")?',
          hiddenTarget: 'for vs. since',
          options: ['since', 'for', 'ago', 'during'],
          correctIndex: 0,
          explanation: 'Use "since" with a point in time (since 1957), and "for" with a duration (for 40 years).',
        },
        {
          id: 'rq-en-2',
          prompt: 'Past Perfect formation: Which auxiliary verb is always required before the past participle?',
          hiddenTarget: 'Past Perfect rule',
          options: ['had + past participle', 'have/has + -ing', 'was/were + infinitive', 'did + past participle'],
          correctIndex: 0,
          explanation: 'Past Perfect uses "had + past participle" for the earlier of two past events (e.g., "had already moved in").',
        },
      ];
    case 'history':
    case 'politische_bildung':
      return [
        {
          id: 'rq-hist-1',
          prompt: 'Gewaltenteilung: Welche Staatsgewalt verabschiedet im demokratischen Rechtsstaat die Gesetze?',
          hiddenTarget: 'Staatsgewalt',
          options: ['Legislative (Parlament / Bundestag)', 'Exekutive (Polizei / Regierung)', 'Judikative (Gerichte)', 'Presse'],
          correctIndex: 0,
          explanation: 'Legislative = Gesetzgebung, Exekutive = Ausführung, Judikative = Rechtsprechung.',
        },
      ];
    default:
      return [
        {
          id: 'rq-phy-1',
          prompt: 'Hookesches Gesetz F = D · s. Welche Einheit trägt die Federkonstante D bei F in N und s in cm?',
          hiddenTarget: 'Einheit von D',
          options: ['N/cm', 'N · cm', 'kg/cm', 'cm/N'],
          correctIndex: 0,
          explanation: 'Da D = F / s gilt, ergibt sich die Einheit Kraft pro Wegstrecke: N/cm (oder N/m).',
        },
        {
          id: 'rq-phy-2',
          prompt: 'Flaschenzug: F_Zug = F_G / n. Wie stellst du nach der Anzahl tragender Seile n um?',
          hiddenTarget: 'Umstellung nach n',
          options: ['n = F_G / F_Zug', 'n = F_Zug · F_G', 'n = F_Zug / F_G', 'n = F_G − F_Zug'],
          correctIndex: 0,
          explanation: 'Multipliziere beide Seiten mit n und teile durch F_Zug: n = F_G / F_Zug.',
        },
        {
          id: 'rq-phy-3',
          prompt: 'Hebelgesetz F₁ · l₁ = F₂ · l₂. Was passiert mit F₂, wenn du den Kraftarm l₂ verdoppelst?',
          hiddenTarget: 'Proportionalität',
          options: ['F₂ halbiert sich', 'F₂ verdoppelt sich', 'F₂ bleibt gleich', 'F₂ wird viermal größer'],
          correctIndex: 0,
          explanation: 'Längerer Kraftarm bedeutet kleinere nötige Kraft (Goldene Regel der Mechanik).',
        },
      ];
  }
}

function getTimelineSteps(subjectId: string): { title: string; steps: TimelineStep[] } {
  switch (subjectId) {
    case 'biology':
      return {
        title: 'Path of Protein Digestion (Mouth → Blood)',
        steps: [
          { id: 'bio-1', label: '1. Mund: Mechanische Zerkleinerung (noch keine chemische Eiweißspaltung)', order: 1 },
          { id: 'bio-2', label: '2. Speiseröhre: Transport des Nahrungsbreis Richtung Magen', order: 2 },
          { id: 'bio-3', label: '3. Magen: Magensäure entfaltet Eiweiße; Pepsin spaltet lange Ketten', order: 3 },
          { id: 'bio-4', label: '4. Dünndarm: Bauchspeicheldrüsen- & Dünndarmsaft zerlegen bis zu Aminosäuren', order: 4 },
          { id: 'bio-5', label: '5. Resorption: Aminosäuren wandern durch Darmwand-Kapillaren ins Blut', order: 5 },
        ],
      };
    case 'english':
      return {
        title: 'US Civil Rights Movement Sequence (1954–1965)',
        steps: [
          { id: 'en-1', label: '1954: Supreme Court rules school segregation unconstitutional', order: 1 },
          { id: 'en-2', label: '1955–1956: Rosa Parks & Montgomery Bus Boycott', order: 2 },
          { id: 'en-3', label: '1957–1958: Little Rock Nine enter Central High (Arkansas) with Army escort', order: 3 },
          { id: 'en-4', label: '1963: March on Washington (250,000 people at Lincoln Memorial)', order: 4 },
          { id: 'en-5', label: '1964–1965: Civil Rights Act & Voting Rights Act become law', order: 5 },
        ],
      };
    case 'german':
      return {
        title: 'Aufbau einer Erörterung / eines Leserbriefs (3-B-Regel)',
        steps: [
          { id: 'de-1', label: '1. Einleitung: Anlass, Thema & klare Position (kein vages Statement)', order: 1 },
          { id: 'de-2', label: '2. Gegenargument nennen und sachlich entkräften', order: 2 },
          { id: 'de-3', label: '3. Hauptargumente nach 3-B-Regel (Behauptung → Begründung → Beispiel)', order: 3 },
          { id: 'de-4', label: '4. Schluss: Fazit, konkrete Empfehlung & höflicher Gruß', order: 4 },
        ],
      };
    case 'math':
      return {
        title: 'Sauberer Rechenweg bei linearen Sachaufgaben (Mathematik)',
        steps: [
          { id: 'm-1', label: '1. Gegeben / Gesucht notieren & Einheiten abgleichen (z. B. 3 km = 3000 m)', order: 1 },
          { id: 'm-2', label: '2. Funktionsgleichung f(x) = m · x + n aufstellen', order: 2 },
          { id: 'm-3', label: '3. Wert einsetzen und Gleichung schrittweise umformen (Rechenweg!)', order: 3 },
          { id: 'm-4', label: '4. Sinnvoll runden & Antwortsatz mit Einheit formulieren', order: 4 },
        ],
      };
    default:
      return {
        title: '4-Schritte-Rechenweg in der Mechanik (Volle Punktzahl)',
        steps: [
          { id: 'p-1', label: '1. Gegeben & Gesucht notieren + Einheiten umrechnen (g → kg, cm → m)', order: 1 },
          { id: 'p-2', label: '2. Grundformel aufschreiben (z. B. F_Zug = F_G / n)', order: 2 },
          { id: 'p-3', label: '3. Werte mit Einheiten einsetzen und Ergebnis berechnen', order: 3 },
          { id: 'p-4', label: '4. Antwortsatz (AS!) mit physikalischer Einheit unterstreichen', order: 4 },
        ],
      };
  }
}

function getDefaultEquationSample(subjectId: string): string {
  if (subjectId === 'math') {
    return `15000 - 300t = 3000\n-300t = 3000 + 15000\nt = 40`;
  }
  return `m = 400 g = 0.4 kg\nF_G = 0.4 * 10 = 4 N\nF_Zug = 4 / 2 = 2`;
}

export const ActiveLabAddons: React.FC<ActiveLabAddonsProps> = ({ subject, languageMode }) => {
  const isStem = subject.id === 'physics' || subject.id === 'math';
  const [subTab, setSubTab] = useState<'analogy' | 'reverse_quiz' | 'step_checker' | 'builder'>(
    isStem ? 'step_checker' : 'analogy'
  );

  // F89 Reverse Quiz state
  const quizItems = getReverseQuizItems(subject.id);
  const [rqIdx, setRqIdx] = useState(0);
  const [rqChoice, setRqChoice] = useState<number | null>(null);

  // F60 Live Equation Step-Checker state
  const [eqText, setEqText] = useState(() => getDefaultEquationSample(subject.id));

  // F61 Timeline & Essay Builder state
  const timelineMeta = getTimelineSteps(subject.id);
  const [timelineOrder, setTimelineOrder] = useState<TimelineStep[]>(() => {
    const arr = [...timelineMeta.steps];
    if (arr.length >= 3) {
      [arr[0], arr[2]] = [arr[2], arr[0]];
      [arr[1], arr[arr.length - 1]] = [arr[arr.length - 1], arr[1]];
    }
    return arr;
  });
  const [timelineChecked, setTimelineChecked] = useState(false);

  const [essayClaim, setEssayClaim] = useState('');
  const [essayEvidence, setEssayEvidence] = useState('');
  const [essayExplanation, setEssayExplanation] = useState('');
  const [essayChecked, setEssayChecked] = useState(false);

  useEffect(() => {
    setRqIdx(0);
    setRqChoice(null);
    setEqText(getDefaultEquationSample(subject.id));
    const fresh = getTimelineSteps(subject.id).steps;
    const scrambled = [...fresh];
    if (scrambled.length >= 3) {
      [scrambled[0], scrambled[2]] = [scrambled[2], scrambled[0]];
    }
    setTimelineOrder(scrambled);
    setTimelineChecked(false);
    setEssayClaim('');
    setEssayEvidence('');
    setEssayExplanation('');
    setEssayChecked(false);
  }, [subject.id]);

  const activeQuiz = quizItems[rqIdx % quizItems.length];
  const stepResults = checkEquationSteps(eqText);

  const moveStep = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= timelineOrder.length) return;
    setTimelineChecked(false);
    setTimelineOrder((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const timelineAllRight = timelineOrder.every((item, idx) => item.order === idx + 1);

  return (
    <div className="mt-6 pt-5 border-t border-[#EAE2D8] dark:border-[#443E3A] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#292524] dark:text-[#FFF8F0]">
            {languageMode === 'de_only'
              ? `Vertiefungs-Werkzeuge · ${subject.germanName}`
              : `Visual Analogy, Reverse-Quiz, Step-Checker & Builders · ${subject.name}`}
          </h3>
          <p className="text-xs text-[#6B655F] dark:text-[#C8BFB5]">
            Subject-tuned drills for visual metaphors, reverse rule checks, step-by-step algebra, timelines, and 3-B outlines.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFF8F0] dark:bg-[#3D3835]">
          {(
            [
              ['analogy', 'Visual Analogy'],
              ['reverse_quiz', 'Reverse-Quiz'],
              ['step_checker', 'Step-Checker'],
              ['builder', 'Timeline & Essay'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-[4px] transition-colors ${
                subTab === id
                  ? 'bg-[#292524] text-white dark:bg-[#FFF8F0] dark:text-[#292524]'
                  : 'text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* F58: Visual Analogy SVG */}
      {subTab === 'analogy' && (
        <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-7 flex justify-center">
            {subject.id === 'biology' ? (
              <svg viewBox="0 0 380 180" className="w-full max-w-[380px] h-auto" aria-label="Lock and key enzyme visual analogy">
                {/* Enzyme block with notch */}
                <path
                  d="M 28 45 H 148 V 78 L 122 92 L 148 106 V 140 H 28 Z"
                  className="fill-white dark:fill-[#332F2D] stroke-[#52663D] dark:stroke-[#86C79C]"
                  strokeWidth="2.2"
                />
                <text x="78" y="96" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]" fontWeight="600">
                  Enzym (z.B. Amylase)
                </text>
                {/* Matching substrate */}
                <path
                  d="M 184 74 L 156 92 L 184 110 H 246 V 74 Z"
                  className="fill-[#FFF8F0] dark:fill-[#292524] stroke-[#292524] dark:stroke-[#FFF8F0]"
                  strokeWidth="2"
                />
                <text x="208" y="96" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]">
                  Substrat
                </text>
                {/* Arrow to products */}
                <line x1="258" y1="92" x2="294" y2="92" className="stroke-[#6B655F] dark:stroke-[#C8BFB5]" strokeWidth="2" />
                <polygon points="300,92 292,87 292,97" className="fill-[#6B655F] dark:fill-[#C8BFB5]" />
                {/* Split products */}
                <rect x="310" y="60" width="52" height="24" rx="3" className="fill-white dark:fill-[#332F2D] stroke-[#52663D] dark:stroke-[#86C79C]" strokeWidth="1.8" />
                <rect x="310" y="98" width="52" height="24" rx="3" className="fill-white dark:fill-[#332F2D] stroke-[#52663D] dark:stroke-[#86C79C]" strokeWidth="1.8" />
                <text x="336" y="76" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]">Baustein</text>
                <text x="336" y="114" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]">Baustein</text>
                <text x="190" y="165" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#6B655F] dark:fill-[#C8BFB5]">
                  Biokatalysator: Enzym passt genau & bleibt danach wiederverwendbar
                </text>
              </svg>
            ) : subject.id === 'math' ? (
              <svg viewBox="0 0 380 180" className="w-full max-w-[380px] h-auto" aria-label="Linear function staircase analogy">
                <line x1="40" y1="145" x2="340" y2="145" className="stroke-[#6B655F] dark:stroke-[#C8BFB5]" strokeWidth="1.5" />
                <line x1="80" y1="20" x2="80" y2="160" className="stroke-[#6B655F] dark:stroke-[#C8BFB5]" strokeWidth="1.5" />
                {/* Line y = mx + n */}
                <line x1="48" y1="136" x2="320" y2="34" className="stroke-[#3A5F4C] dark:stroke-[#86C79C]" strokeWidth="2.5" />
                {/* Start point (0|n) */}
                <circle cx="80" cy="124" r="4.5" className="fill-[#C62828] dark:fill-[#E05252]" />
                <text x="90" y="136" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#C62828] dark:fill-[#E05252]">Start (0 | n)</text>
                {/* Slope triangle */}
                <line x1="160" y1="94" x2="240" y2="94" className="stroke-[#292524] dark:stroke-[#FFF8F0]" strokeDasharray="4 3" strokeWidth="1.8" />
                <line x1="240" y1="94" x2="240" y2="64" className="stroke-[#292524] dark:stroke-[#FFF8F0]" strokeDasharray="4 3" strokeWidth="1.8" />
                <text x="200" y="109" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]">Δx = +1</text>
                <text x="268" y="82" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]">Δy = m</text>
                <text x="190" y="172" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#6B655F] dark:fill-[#C8BFB5]">
                  Treppen-Metapher: Start bei n, dann pro Schritt nach rechts um m hoch/runter
                </text>
              </svg>
            ) : subject.id === 'german' || subject.id === 'english' ? (
              <svg viewBox="0 0 380 180" className="w-full max-w-[380px] h-auto" aria-label="3-B argument bridge analogy">
                {/* Roof: Position */}
                <rect x="40" y="22" width="300" height="32" rx="4" className="fill-white dark:fill-[#332F2D] stroke-[#8C5638] dark:stroke-[#D9A78B]" strokeWidth="2" />
                <text x="190" y="42" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]" fontWeight="600">
                  {subject.id === 'english' ? 'Clear Position / Thesis' : 'Überzeugendes Argument (3-B-Brücke)'}
                </text>
                {/* 3 Pillars */}
                {[
                  { x: 52, title: subject.id === 'english' ? '1. Claim' : '1. Behauptung' },
                  { x: 146, title: subject.id === 'english' ? '2. Evidence' : '2. Begründung' },
                  { x: 240, title: subject.id === 'english' ? '3. Example' : '3. Beispiel' },
                ].map((col) => (
                  <g key={col.title}>
                    <rect x={col.x} y="64" width="88" height="72" rx="3" className="fill-[#FFF8F0] dark:fill-[#292524] stroke-[#292524] dark:stroke-[#FFF8F0]" strokeWidth="1.5" />
                    <text x={col.x + 44} y="104" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]">
                      {col.title}
                    </text>
                  </g>
                ))}
                <line x1="32" y1="146" x2="348" y2="146" className="stroke-[#292524] dark:stroke-[#FFF8F0]" strokeWidth="2.5" />
                <text x="190" y="168" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#6B655F] dark:fill-[#C8BFB5]">
                  Fehlt eine Säule (z. B. Beispiel), stürzt die volle Punktzahl ein
                </text>
              </svg>
            ) : (
              <svg viewBox="0 0 380 180" className="w-full max-w-[380px] h-auto" aria-label="Shared load backpack analogy">
                {/* 4 friends holding a heavy box */}
                <rect x="115" y="96" width="150" height="44" rx="4" className="fill-white dark:fill-[#332F2D] stroke-[#3B5B7A] dark:stroke-[#89B4DF]" strokeWidth="2.2" />
                <text x="190" y="122" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]" fontWeight="600">
                  Last F_G = 400 N
                </text>
                {[135, 172, 208, 245].map((x, idx) => (
                  <g key={x}>
                    <line x1={x} y1="36" x2={x} y2="96" className="stroke-[#3B5B7A] dark:stroke-[#89B4DF]" strokeWidth="2.2" />
                    <circle cx={x} cy="28" r="10" className="fill-[#FFF8F0] dark:fill-[#292524] stroke-[#292524] dark:stroke-[#FFF8F0]" strokeWidth="1.6" />
                    <text x={x} y="31" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" className="fill-[#292524] dark:fill-[#FFF8F0]">
                      {idx + 1}
                    </text>
                  </g>
                ))}
                <text x="190" y="166" textAnchor="middle" fontSize="10" fontFamily="IBM Plex Mono, monospace" className="fill-[#6B655F] dark:fill-[#C8BFB5]">
                  4 tragende Seile = 4 Freunde teilen sich 400 N → jeder trägt 100 N
                </text>
              </svg>
            )}
          </div>
          <div className="md:col-span-5 space-y-2 text-xs text-[#6B655F] dark:text-[#C8BFB5]">
            <div className="font-semibold text-[#292524] dark:text-[#FFF8F0]">
              Everyday Mental Model ({subject.name})
            </div>
            <p className="leading-relaxed">
              {subject.id === 'biology'
                ? 'Picture each digestive enzyme as a specialized pair of scissors whose handle only fits one exact nutrient shape - after cutting, the scissors stay intact and keep working.'
                : subject.id === 'math'
                ? 'Read f(x) = m·x + n like walking up stairs: start on floor n on the y-axis, then every step right moves you up or down by m.'
                : subject.id === 'german' || subject.id === 'english'
                ? 'Every paragraph is a three-pillar bridge: without a concrete example or quote, the bridge tilts and loses half a point.'
                : 'Think of load-bearing pulley strands as friends carrying a heavy crate together: 4 friends split 400 N into 100 N each, but every friend pulls 4× the rope length.'}
            </p>
          </div>
        </div>
      )}

      {/* F89: Formula / Rule Reverse-Quiz */}
      {subTab === 'reverse_quiz' && activeQuiz && (
        <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#6B655F] dark:text-[#C8BFB5]">
            <span>Reverse-Quiz · Hidden: {activeQuiz.hiddenTarget}</span>
            <span>
              {(rqIdx % quizItems.length) + 1} / {quizItems.length}
            </span>
          </div>
          <p className="text-sm font-medium text-[#292524] dark:text-[#FFF8F0]">{activeQuiz.prompt}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeQuiz.options.map((opt, idx) => {
              const chosen = rqChoice === idx;
              const isCorrect = idx === activeQuiz.correctIndex;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRqChoice(idx)}
                  className={`text-left px-3 py-2 rounded border text-xs transition-colors ${
                    rqChoice === null
                      ? 'border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] text-[#292524] dark:text-[#FFF8F0] hover:border-[#292524] dark:hover:border-[#FFF8F0]'
                      : isCorrect
                      ? 'border-[#3A5F4C] bg-white dark:bg-[#332F2D] text-[#3A5F4C] dark:text-[#86C79C] font-semibold'
                      : chosen
                      ? 'border-[#C62828] bg-white dark:bg-[#332F2D] text-[#C62828] dark:text-[#E05252] font-semibold'
                      : 'border-[#EAE2D8] dark:border-[#443E3A] bg-white/60 dark:bg-[#332F2D]/50 text-[#6B655F] dark:text-[#C8BFB5]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {rqChoice !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EAE2D8] dark:border-[#443E3A] text-xs">
              <span
                className={
                  rqChoice === activeQuiz.correctIndex
                    ? 'text-[#3A5F4C] dark:text-[#86C79C] font-medium'
                    : 'text-[#C62828] dark:text-[#E05252] font-medium'
                }
              >
                {activeQuiz.explanation}
              </span>
              <button
                type="button"
                onClick={() => {
                  setRqChoice(null);
                  setRqIdx((i) => i + 1);
                }}
                className="px-3 py-1 rounded bg-[#292524] dark:bg-[#FFF8F0] text-white dark:text-[#292524] text-xs font-semibold shrink-0"
              >
                Next Item
              </button>
            </div>
          )}
        </div>
      )}

      {/* F60: Live Equation Step-Checker */}
      {subTab === 'step_checker' && (
        <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#292524] dark:text-[#FFF8F0]">
              Live Equation Step-Checker (Deterministic Line-by-Line Audit)
            </span>
            <span className="font-mono text-[11px] text-[#6B655F] dark:text-[#C8BFB5]">
              Catches sign flips & missing SI units
            </span>
          </div>
          <textarea
            rows={4}
            value={eqText}
            onChange={(e) => setEqText(e.target.value)}
            aria-label="Multi-line equation working"
            placeholder="Write one calculation step per line..."
            className="w-full rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] p-3 font-mono text-xs text-[#292524] dark:text-[#FFF8F0] focus:outline-none focus:border-[#292524] dark:focus:border-[#FFF8F0]"
          />
          <div className="space-y-1.5">
            {stepResults.map((res) => (
              <div
                key={res.lineIndex}
                className={`flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded border text-xs ${
                  res.status === 'ok'
                    ? 'border-[#3A5F4C]/40 bg-white dark:bg-[#332F2D] text-[#3A5F4C] dark:text-[#86C79C]'
                    : 'border-[#C62828]/45 bg-white dark:bg-[#332F2D] text-[#C62828] dark:text-[#E05252]'
                }`}
              >
                <span className="font-mono text-[#292524] dark:text-[#FFF8F0]">
                  Line {res.lineIndex + 1}: {res.rawLine}
                </span>
                <span className="font-medium">{res.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* F61: Timeline & Essay Builders */}
      {subTab === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Draggable / Reorderable Timeline */}
          <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#292524] dark:text-[#FFF8F0]">
                Sequence / Timeline Builder: {timelineMeta.title}
              </span>
              <button
                type="button"
                onClick={() => {
                  setTimelineOrder([...timelineMeta.steps].reverse());
                  setTimelineChecked(false);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Shuffle</span>
              </button>
            </div>
            <div className="space-y-1.5">
              {timelineOrder.map((step, idx) => {
                const isRightPos = step.order === idx + 1;
                return (
                  <div
                    key={step.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded border text-xs ${
                      timelineChecked
                        ? isRightPos
                          ? 'border-[#3A5F4C] bg-white dark:bg-[#332F2D] text-[#3A5F4C] dark:text-[#86C79C]'
                          : 'border-[#C62828] bg-white dark:bg-[#332F2D] text-[#C62828] dark:text-[#E05252]'
                        : 'border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] text-[#292524] dark:text-[#FFF8F0]'
                    }`}
                  >
                    <span className="leading-snug">{step.label}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label="Move step up"
                        disabled={idx === 0}
                        onClick={() => moveStep(idx, -1)}
                        className="p-1 rounded border border-[#EAE2D8] dark:border-[#443E3A] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move step down"
                        disabled={idx === timelineOrder.length - 1}
                        onClick={() => moveStep(idx, 1)}
                        className="p-1 rounded border border-[#EAE2D8] dark:border-[#443E3A] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setTimelineChecked(true)}
                className="px-3.5 py-1.5 rounded bg-[#292524] dark:bg-[#FFF8F0] text-white dark:text-[#292524] text-xs font-semibold"
              >
                Check Order
              </button>
              {timelineChecked && (
                <span
                  className={`text-xs font-semibold inline-flex items-center gap-1 ${
                    timelineAllRight
                      ? 'text-[#3A5F4C] dark:text-[#86C79C]'
                      : 'text-[#C62828] dark:text-[#E05252]'
                  }`}
                >
                  {timelineAllRight ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Exact order nailed!
                    </>
                  ) : (
                    'Swap red items until the sequence flows logically.'
                  )}
                </span>
              )}
            </div>
          </div>

          {/* 3-B / Claim -> Evidence -> Explanation Essay Skeleton */}
          <div className="rounded-md border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FDFCF9] dark:bg-[#3D3835] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[#292524] dark:text-[#FFF8F0]">
              {subject.id === 'english'
                ? 'Essay Paragraph Builder (Claim → Evidence → Explanation)'
                : '3-B Argument-Baukasten (Behauptung → Begründung → Beispiel)'}
            </div>
            <input
              type="text"
              value={essayClaim}
              onChange={(e) => {
                setEssayClaim(e.target.value);
                setEssayChecked(false);
              }}
              placeholder={
                subject.id === 'english'
                  ? '1. Claim: State your clear thesis...'
                  : '1. Behauptung: Klare These formulieren...'
              }
              className="w-full px-3 py-1.5 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] text-xs text-[#292524] dark:text-[#FFF8F0]"
            />
            <input
              type="text"
              value={essayEvidence}
              onChange={(e) => {
                setEssayEvidence(e.target.value);
                setEssayChecked(false);
              }}
              placeholder={
                subject.id === 'english'
                  ? '2. Evidence: Why? Cite text line or fact...'
                  : '2. Begründung: Warum? (weil / da ...)'
              }
              className="w-full px-3 py-1.5 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] text-xs text-[#292524] dark:text-[#FFF8F0]"
            />
            <input
              type="text"
              value={essayExplanation}
              onChange={(e) => {
                setEssayExplanation(e.target.value);
                setEssayChecked(false);
              }}
              placeholder={
                subject.id === 'english'
                  ? '3. Example / Link: Concrete example tying back to the prompt...'
                  : '3. Beispiel / Textbeleg: z. B. konkrete Alltagssituation oder Textstelle...'
              }
              className="w-full px-3 py-1.5 rounded border border-[#EAE2D8] dark:border-[#443E3A] bg-white dark:bg-[#332F2D] text-xs text-[#292524] dark:text-[#FFF8F0]"
            />
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setEssayChecked(true)}
                className="px-3.5 py-1.5 rounded bg-[#292524] dark:bg-[#FFF8F0] text-white dark:text-[#292524] text-xs font-semibold"
              >
                Audit 3-B Structure
              </button>
              {essayChecked && (
                <span
                  className={`text-xs font-medium ${
                    essayClaim.trim().length >= 8 &&
                    essayEvidence.trim().length >= 8 &&
                    essayExplanation.trim().length >= 8
                      ? 'text-[#3A5F4C] dark:text-[#86C79C]'
                      : 'text-[#C62828] dark:text-[#E05252]'
                  }`}
                >
                  {essayClaim.trim().length >= 8 &&
                  essayEvidence.trim().length >= 8 &&
                  essayExplanation.trim().length >= 8
                    ? 'Complete 3-B paragraph - full credit structure!'
                    : 'Fill all 3 steps (min. 1 full phrase each) to avoid half-point deductions.'}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
