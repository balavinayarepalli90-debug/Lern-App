import React, { useEffect, useState } from 'react';
import {
  PenTool,
  Headphones,
  MessageSquare,
  Layers,
  Move,
  ShieldAlert,
  HelpCircle,
  Zap,
  Sliders,
  Mic,
  Lightbulb,
  Volume2,
  Play,
  Square,
  Check,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  Flashcard,
  LanguageMode,
  MasteryLevel,
  MemoryHook,
  PodcastLine,
  SubjectHub,
} from '../types/study';
import {
  createMemoryHook,
  evaluateFeynmanExplanation,
  evaluateOralResponse,
  generateFreshWeakSpotVariation,
  generateMistakePodcast,
  processVoiceBrainDump,
  synthesizePodcastAudio,
  transcribeRecordedAudio,
} from '../services/geminiService';
import { FormulaPlayground } from './FormulaPlayground';
import { PencilCanvas } from './PencilCanvas';
import { ActiveLabAddons } from './ActiveLabAddons';
import { safeArray } from '../lib/safeArray';
import { getSubjectSchema } from '../data/subjectSchemas';

export type ActiveModeId =
  | 'play_teacher'
  | 'podcast'
  | 'feynman'
  | 'flashcards'
  | 'diagrams'
  | 'weak_spots'
  | 'hint_ladder'
  | 'silly_bootcamp'
  | 'formula_playground'
  | 'voice_dump'
  | 'memory_hooks'
  | 'oral_exam';

interface ActiveLearningViewProps {
  subject: SubjectHub;
  languageMode: LanguageMode;
  initialMode?: ActiveModeId;
  onRateCardMastery: (cardId: string, level: MasteryLevel) => void;
  onClearWeakSpot: (weakSpotId: string) => void;
  onUpdateWeakSpotVariation?: (
    weakSpotId: string,
    patch: {
      variationPromptDe: string;
      variationPromptEn: string;
      expectedAnswerKey: string;
      hint: string;
    }
  ) => void;
  onAddFlashcardAndBoostPredictor: (card: Flashcard, topicTitle: string) => void;
  onAddMemoryHook: (hook: MemoryHook) => void;
  onSavePodcast: (podcast: { title: string; durationLabel: string; lines: PodcastLine[] }) => void;
}

const PRIMARY_MODE_IDS: ActiveModeId[] = ['play_teacher', 'weak_spots', 'flashcards', 'feynman'];

interface BootcampQuestion {
  id: string;
  category: string;
  prompt: string;
  answer: string;
  alt: string;
  unit: string;
}

function getBootcampQuestions(subjectId: string): BootcampQuestion[] {
  switch (subjectId) {
    case 'biology':
      return [
        { id: 'bio-b1', category: 'Baustein', prompt: 'Kleinster Baustein der Eiweiße?', answer: 'Aminosäuren', alt: 'Aminosaeuren', unit: '' },
        { id: 'bio-b2', category: 'Enzym', prompt: 'Welches Enzym spaltet Stärke im Mund?', answer: 'Amylase', alt: 'Speichelamylase', unit: '' },
        { id: 'bio-b3', category: 'Enzym', prompt: 'Welches Enzym spaltet Eiweiße im sauren Magen?', answer: 'Pepsin', alt: 'Protease', unit: '' },
        { id: 'bio-b4', category: 'Zuckerwürfel', prompt: '27 g Zucker im Müsliriegel (1 Würfel = 3 g) → wie viele Würfel?', answer: '9', alt: '9 Würfel', unit: 'Würfel' },
        { id: 'bio-b5', category: 'Nachweis', prompt: 'Iodprobe färbt sich blauschwarz → welcher Nährstoff?', answer: 'Stärke', alt: 'Staerke', unit: '' },
        { id: 'bio-b6', category: 'Blut', prompt: 'Durchmesser roter Blutzellen in Mikrometern (µm)?', answer: '7', alt: '7 µm', unit: 'µm' },
      ];
    case 'math':
      return [
        { id: 'math-b1', category: 'Umrechnung', prompt: 'Rechne 3 km in Meter um (für h(t) in m)', answer: '3000', alt: '3000 m', unit: 'm' },
        { id: 'math-b2', category: 'Währung', prompt: '50 € · 6,29 DKK/€ = ? DKK', answer: '314.50', alt: '314,50', unit: 'DKK' },
        { id: 'math-b3', category: 'Kreis', prompt: 'Radius r = 7 km → Durchmesser d = ?', answer: '14', alt: '14 km', unit: 'km' },
        { id: 'math-b4', category: 'Gerade', prompt: 'Steigung m bei f(x) = -300t + 15000?', answer: '-300', alt: '-300', unit: '' },
        { id: 'math-b5', category: 'Dreieck', prompt: 'Innenwinkelsumme α + β + γ im Dreieck (in °)?', answer: '180', alt: '180°', unit: '°' },
        { id: 'math-b6', category: 'Winkel', prompt: 'Satz des Thales: Winkel am Punkt C auf dem Halbkreis (in °)?', answer: '90', alt: '90°', unit: '°' },
      ];
    case 'german':
      return [
        { id: 'de-b1', category: 'das/dass', prompt: '„Ich hoffe, ___ mein Plan funktioniert.“ (das oder dass?)', answer: 'dass', alt: 'dass', unit: '' },
        { id: 'de-b2', category: '3-B-Regel', prompt: 'Behauptung + Begründung + ___?', answer: 'Beispiel', alt: 'Beleg', unit: '' },
        { id: 'de-b3', category: 'Novelle', prompt: 'Welches Dingsymbol steht im Zentrum von „Unterm Birnbaum“?', answer: 'Birnbaum', alt: 'Der Birnbaum', unit: '' },
        { id: 'de-b4', category: 'Erzähler', prompt: 'Allwissender Erzähler in „Unterm Birnbaum“ (Fachbegriff)?', answer: 'auktorialer Erzähler', alt: 'auktorial', unit: '' },
        { id: 'de-b5', category: 'Tempus', prompt: 'In welcher Zeitform schreibt man einen inneren Monolog?', answer: 'Präsens', alt: 'Gegenwart', unit: '' },
      ];
    case 'english':
      return [
        { id: 'en-b1', category: 'for/since', prompt: 'Dante’s family has owned the restaurant ___ over 40 years.', answer: 'for', alt: 'for', unit: '' },
        { id: 'en-b2', category: 'for/since', prompt: 'Amy has known Dante ___ kindergarten.', answer: 'since', alt: 'since', unit: '' },
        { id: 'en-b3', category: 'BE/AE', prompt: 'American English word for British "pavement"?', answer: 'sidewalk', alt: 'sidewalk', unit: '' },
        { id: 'en-b4', category: 'Past Perfect', prompt: 'Fill Past Perfect: "Before moving, they ___ (live) in a small flat."', answer: 'had lived', alt: 'had lived', unit: '' },
        { id: 'en-b5', category: 'Civil Rights', prompt: 'In which US state was Little Rock Central High School?', answer: 'Arkansas', alt: 'Arkansas', unit: '' },
      ];
    case 'history':
      return [
        { id: 'hist-b1', category: 'Quelle', prompt: 'Welche Angaben gehören in die Quellenangabe (M1)? (Autor, ___ , Textart)', answer: 'Jahr', alt: 'Datum', unit: '' },
        { id: 'hist-b2', category: 'Datum', prompt: 'Erste deutsche Eisenbahn Nürnberg–Fürth (Jahr)?', answer: '1835', alt: '1835', unit: '' },
        { id: 'hist-b3', category: 'Operator', prompt: 'Operator für begründetes eigenes Urteil (Pro & Contra)?', answer: 'Beurteile', alt: 'Bewerte', unit: '' },
        { id: 'hist-b4', category: 'Folgen', prompt: 'Soziale Frage: Mindestanzahl verlangter Folgen, wenn "zwei Folgen" gefragt sind?', answer: '2', alt: 'zwei', unit: '' },
      ];
    case 'politische_bildung':
      return [
        { id: 'pb-b1', category: 'Gewaltenteilung', prompt: 'Welche Gewalt beschließt Gesetze? (Legislative/Exekutive/Judikative)', answer: 'Legislative', alt: 'Legislative', unit: '' },
        { id: 'pb-b2', category: 'Gewaltenteilung', prompt: 'Welche Gewalt kontrolliert durch Gerichte?', answer: 'Judikative', alt: 'Judikative', unit: '' },
        { id: 'pb-b3', category: 'Verfassung', prompt: 'Welches Gremium vertritt die Bundesländer bei Zustimmungsgesetzen?', answer: 'Bundesrat', alt: 'Bundesrat', unit: '' },
        { id: 'pb-b4', category: 'Urteil', prompt: 'Welche Konjunktion leitet im Argument die Begründung mit Kriterium ein?', answer: 'weil', alt: 'da', unit: '' },
      ];
    case 'wat':
      return [
        { id: 'wat-b1', category: 'Rundung', prompt: 'Runde 12,468 € kaufmännisch auf 2 Nachkommastellen (Cent):', answer: '12.47', alt: '12,47', unit: '€' },
        { id: 'wat-b2', category: 'Wechselkurs', prompt: '100 € bei Kurs 1 € = 1,10 USD → wie viele USD?', answer: '110', alt: '110.00', unit: 'USD' },
        { id: 'wat-b3', category: 'Begriff', prompt: 'Staatlich anerkanntes Zahlungsmittel eines Landes (Fachbegriff)?', answer: 'Währung', alt: 'Waehrung', unit: '' },
        { id: 'wat-b4', category: 'Abschluss', prompt: 'Was gehört nach jeder Wechselkurs-Rechnung als letzter Schritt dazu?', answer: 'Antwortsatz', alt: 'Antwortsatz', unit: '' },
      ];
    case 'physics':
      return [
        { id: 'b1', category: 'Unit', prompt: 'Convert 450 g → kg', answer: '0.45', alt: '0,45', unit: 'kg' },
        { id: 'b2', category: 'Unit', prompt: 'Convert 35 cm → m', answer: '0.35', alt: '0,35', unit: 'm' },
        { id: 'b3', category: 'Weight', prompt: 'Weight F_G of 2,58 kg (class rule g = 10 N/kg)?', answer: '25.8', alt: '25,8', unit: 'N' },
        { id: 'b4', category: 'Formula', prompt: 'Isolate s in F = D · s', answer: 'F/D', alt: 'F / D', unit: '' },
        { id: 'b5', category: 'Rounding', prompt: 'Round 12.468 N to 1 decimal place', answer: '12.5', alt: '12,5', unit: 'N' },
        { id: 'b6', category: 'Formula', prompt: 'Isolate l₂ in F₁ · l₁ = F₂ · l₂', answer: '(F1*l1)/F2', alt: 'F1*l1/F2', unit: '' },
      ];
    default:
      return [
        { id: 'gen-b1', category: 'Beleg', prompt: 'Was musst du vor einer Behauptung immer aus dem Arbeitsblatt nennen?', answer: 'Quelle', alt: 'Beleg', unit: '' },
        { id: 'gen-b2', category: 'Operator', prompt: 'Welcher Operator verlangt eine Begründung mit "weil" + Regel?', answer: 'Begründe', alt: 'Begruende', unit: '' },
        { id: 'gen-b3', category: 'Abschluss', prompt: 'Welcher letzte Schritt schließt jede Sachaufgabe vollständig ab?', answer: 'Antwortsatz', alt: 'Fazit', unit: '' },
      ];
  }
}

function getDefaultVoiceTranscript(subject: SubjectHub): string {
  const teacher = subject.teacherDna?.teacherName || 'Our teacher';
  switch (subject.id) {
    case 'biology':
      return `${teacher} betonte heute: Galle ist KEIN Enzym — sie zerlegt große Fetttropfen nur in kleinere Tröpfchen (Oberflächenvergrößerung), damit die Lipasen schneller arbeiten können!`;
    case 'math':
      return `${teacher} sagte heute: Bei linearen Sachaufgaben nicht nur aus der Skizze ablesen, sondern immer Gleichung aufstellen, einsetzen, Rechenweg zeigen und Antwortsatz mit Einheit schreiben!`;
    case 'german':
      return `${teacher} erinnerte heute daran: Beim Argumentieren unbedingt die 3-B-Regel (Behauptung, Begründung, Beispiel) einhalten und das/dass sauber unterscheiden!`;
    case 'english':
      return `${teacher} noted today: Always use "since" for a starting point (since 1957) and "for" for a duration (for 40 years), and remember Little Rock is in Arkansas, not Alabama!`;
    case 'history':
    case 'politische_bildung':
      return `${teacher} sagte heute: Bei Beurteilen-Aufgaben immer zuerst Fakten aus der Quelle belegen, dann Pro und Contra abwägen und ein klares eigenes Urteil formulieren!`;
    case 'wat':
      return `${teacher} erinnerte heute daran: Bei Währungsrechnungen immer genau auf zwei Nachkommastellen runden, die Zielwährung prüfen und die Unterrichtsdefinition von Währung lernen!`;
    case 'physics':
      return `${teacher} sagte heute: Beim Flaschenzug unbedingt das nach unten gezogene Zugseil NICHT als tragendes Seil mitzählen, und bei g = 10 N/kg immer die Einheit N mitschreiben!`;
    default:
      return `${teacher} fasste heute die wichtigsten Fachbegriffe für ${subject.unitName} zusammen — besonders auf genaue Definitionen und vollständige Antworten achten.`;
  }
}

function getFallbackDiagram(subject: SubjectHub) {
  const firstCitation = safeArray(subject.sources)[0]?.shortCitation || 'Arbeitsblatt';
  if (subject.id === 'biology') {
    return {
      id: 'diag-bio-fallback',
      titleDe: 'Verdauungsweg & Enzyme zuordnen (Station 1–4)',
      titleEn: 'Label Digestion Pathway & Enzymes',
      diagramType: 'concept_flow' as const,
      sourceCitation: firstCitation || 'LB S. 142–145',
      slots: [
        { id: 'slot-1', correctLabel: 'Mund (Amylase)', x: 130, y: 80 },
        { id: 'slot-2', correctLabel: 'Magen (Pepsin + Säure)', x: 380, y: 80 },
        { id: 'slot-3', correctLabel: 'Dünndarm (Lipase + Galle)', x: 130, y: 215 },
        { id: 'slot-4', correctLabel: 'Kapillaren → Blut', x: 380, y: 215 },
      ],
      distractors: ['Fibrin (Wunde)'],
    };
  }
  if (subject.id === 'math') {
    return {
      id: 'diag-math-fallback',
      titleDe: 'Lineare Funktion f(x) = m·x + n beschriften',
      titleEn: 'Label Linear Function f(x) = m·x + n',
      diagramType: 'concept_flow' as const,
      sourceCitation: firstCitation || 'Heft Teil A',
      slots: [
        { id: 'slot-1', correctLabel: 'Steigung m', x: 130, y: 80 },
        { id: 'slot-2', correctLabel: 'y-Achsenabschnitt n', x: 380, y: 80 },
        { id: 'slot-3', correctLabel: 'Nullstelle (y = 0)', x: 130, y: 215 },
        { id: 'slot-4', correctLabel: 'Punktprobe P(x|y)', x: 380, y: 215 },
      ],
      distractors: ['Tangente'],
    };
  }
  if (subject.id === 'physics') {
    return {
      id: 'diag-fallback',
      titleDe: 'Flaschenzug beschriften & Kraftpfeile zeichnen',
      titleEn: 'Label Pulley System & Sketch Force Arrows',
      diagramType: 'flaschenzug' as const,
      sourceCitation: firstCitation || 'AB S. 3',
      slots: [
        { id: 'slot-1', correctLabel: 'Feste Rolle', x: 250, y: 58 },
        { id: 'slot-2', correctLabel: 'Lose Rolle', x: 250, y: 176 },
        { id: 'slot-3', correctLabel: 'Zugkraft (F_Zug)', x: 392, y: 130 },
        { id: 'slot-4', correctLabel: 'Gewichtskraft (F_G)', x: 250, y: 268 },
      ],
      distractors: ['Drehpunkt'],
    };
  }
  return {
    id: 'diag-hum-fallback',
    titleDe:
      subject.id === 'wat'
        ? 'Währungs- & Sachaufgaben-Ablauf zuordnen'
        : 'Aufbau einer überzeugenden Argumentation (3-B-Regel)',
    titleEn:
      subject.id === 'wat'
        ? 'Label Currency & Economic Problem Steps'
        : 'Label Argument Structure (Claim → Evidence → Example)',
    diagramType: 'concept_flow' as const,
    sourceCitation: firstCitation,
    slots: [
      { id: 'slot-1', correctLabel: subject.id === 'english' ? 'Clear Claim' : subject.id === 'wat' ? '1. Gegebener Kurs' : '1. Behauptung', x: 130, y: 80 },
      { id: 'slot-2', correctLabel: subject.id === 'english' ? 'Reasoning (because)' : subject.id === 'wat' ? '2. Umrechnung' : '2. Begründung', x: 380, y: 80 },
      { id: 'slot-3', correctLabel: subject.id === 'english' ? 'Concrete Evidence' : subject.id === 'wat' ? '3. Auf 2 Stellen runden' : '3. Konkretes Beispiel', x: 130, y: 215 },
      { id: 'slot-4', correctLabel: subject.id === 'english' ? 'Conclusion / Link' : subject.id === 'wat' ? '4. Antwortsatz + Währung' : '4. Fazit / Rückbezug', x: 380, y: 215 },
    ],
    distractors: [subject.id === 'english' ? 'Off-topic quote' : subject.id === 'wat' ? 'Falsche Währung' : 'Vages Statement'],
  };
}

export const ActiveLearningView: React.FC<ActiveLearningViewProps> = ({
  subject,
  languageMode,
  initialMode = 'play_teacher',
  onRateCardMastery,
  onClearWeakSpot,
  onUpdateWeakSpotVariation,
  onAddFlashcardAndBoostPredictor,
  onAddMemoryHook,
  onSavePodcast,
}) => {
  const [mode, setMode] = useState<ActiveModeId>(initialMode);
  const [showAllModes, setShowAllModes] = useState<boolean>(
    !PRIMARY_MODE_IDS.includes(initialMode)
  );

  useEffect(() => {
    setMode(initialMode);
    if (!PRIMARY_MODE_IDS.includes(initialMode)) {
      setShowAllModes(true);
    }
  }, [initialMode]);

  // 1. Play the Teacher state
  const playChallenges = safeArray(subject.playTeacherChallenges);
  const challenge = playChallenges[0];
  const [circledLines, setCircledLines] = useState<Set<string>>(new Set());
  const [teacherFixText, setTeacherFixText] = useState('');
  const [teacherChecked, setTeacherChecked] = useState(false);

  // 2. Mistake-to-Podcast state (Gemini 3.8 Studio TTS + SpeechSynthesis fallback)
  const [podcastLoading, setPodcastLoading] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [studioAudioUrl, setStudioAudioUrl] = useState<string | null>(null);
  const [studioAudioBusy, setStudioAudioBusy] = useState(false);
  const [studioAudioNotice, setStudioAudioNotice] = useState<string | null>(null);

  // 3. Feynman Box state
  const [feynmanText, setFeynmanText] = useState('');
  const [feynmanResult, setFeynmanResult] = useState<{
    nailedKeywords: string[];
    skippedKeywords: string[];
    feedback: string;
    modelSentenceDe: string;
  } | null>(null);
  const [listeningFeynman, setListeningFeynman] = useState(false);

  // 4. Flashcards state + F80 Walk Mode + F56 Confidence Calibration
  const flashcards = safeArray(subject.flashcards);
  const [deckIdx, setDeckIdx] = useState(0);
  const [deckFlipped, setDeckFlipped] = useState(false);
  const [walkModeActive, setWalkModeActive] = useState(false);
  const [walkStatus, setWalkStatus] = useState<string | null>(null);
  const [confidencePick, setConfidencePick] = useState<'guess' | 'kind_of' | 'sure' | null>(null);
  const [blindSpotAlert, setBlindSpotAlert] = useState<string | null>(null);

  // 5. Drag-and-Label Diagrams state
  const diagram = safeArray(subject.diagramExercises)[0] ?? getFallbackDiagram(subject);
  const [selectedLabelChip, setSelectedLabelChip] = useState<string | null>(null);
  const [placedLabels, setPlacedLabels] = useState<Record<string, string>>({});
  const [diagramChecked, setDiagramChecked] = useState(false);

  // 6. Mistake Boss Loop (Weak Spots)
  const [bossInputs, setBossInputs] = useState<Record<string, string>>({});
  const [bossFeedback, setBossFeedback] = useState<Record<string, string>>({});
  const [bossRefreshingId, setBossRefreshingId] = useState<string | null>(null);

  // 7. 2-Step Hint Ladder dedicated index
  const [ladderIdx, setLadderIdx] = useState(0);
  const [ladderStep, setLadderStep] = useState<0 | 1 | 2 | 3>(0);

  // 8. Silly-Error Bootcamp (2-min rapid fire, subject-aware)
  const bootcampQuestions = getBootcampQuestions(subject.id);
  const [bootcampRunning, setBootcampRunning] = useState(false);
  const [bootcampSec, setBootcampSec] = useState(120);
  const [bootcampIdx, setBootcampIdx] = useState(0);
  const [bootcampInput, setBootcampInput] = useState('');
  const [bootcampScore, setBootcampScore] = useState(0);
  const [bootcampStatus, setBootcampStatus] = useState<string | null>(null);

  // 10. Voice-to-Flashcard Brain Dump (subject-aware)
  const [voiceTranscript, setVoiceTranscript] = useState(() => getDefaultVoiceTranscript(subject));
  const [recordingDump, setRecordingDump] = useState(false);
  const [dumpSavedMsg, setDumpSavedMsg] = useState<string | null>(null);

  // Reset subject-local UI state when switching subjects so no Physics leaks into Biology
  useEffect(() => {
    setCircledLines(new Set());
    setTeacherFixText('');
    setTeacherChecked(false);
    setFeynmanText('');
    setFeynmanResult(null);
    setPlacedLabels({});
    setDiagramChecked(false);
    setBootcampIdx(0);
    setBootcampStatus(null);
    setBootcampInput('');
    setVoiceTranscript(getDefaultVoiceTranscript(subject));
    setDumpSavedMsg(null);
    setWalkModeActive(false);
    setWalkStatus(null);
    setConfidencePick(null);
    setBlindSpotAlert(null);
  }, [subject.id]);

  // 11. Weird-But-Sticky Memory Hooks
  const [hookTerm, setHookTerm] = useState('');
  const [hookBusy, setHookBusy] = useState(false);

  // 12. Oral Exam / Mitarbeit Simulator
  const [oralIdx, setOralIdx] = useState(0);
  const [oralAnswer, setOralAnswer] = useState('');
  const [oralBusy, setOralBusy] = useState(false);
  const [oralFeedback, setOralFeedback] = useState<{
    nailed: string[];
    missing: string[];
    clarityFeedback?: string;
    upgradeTip?: string;
  } | null>(null);

  useEffect(() => {
    if (!bootcampRunning) return;
    if (bootcampSec <= 0) {
      setBootcampRunning(false);
      return;
    }
    const t = window.setInterval(() => setBootcampSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [bootcampRunning, bootcampSec]);

  // F80: Hands-free Audio Flashcard Walk Mode loop
  useEffect(() => {
    if (!walkModeActive || subject.flashcards.length === 0) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setWalkStatus('Browser speech synthesis unavailable.');
      setWalkModeActive(false);
      return;
    }

    let cancelled = false;
    let pauseTimer: number | undefined;
    const card = subject.flashcards[deckIdx % subject.flashcards.length];
    const promptText = languageMode === 'de_only' ? card.frontDe : card.frontEn;
    const answerText = languageMode === 'de_only' ? card.backDe : card.backEn;

    window.speechSynthesis.cancel();
    setDeckFlipped(false);
    setWalkStatus('Reading question…');

    const uFront = new SpeechSynthesisUtterance(promptText);
    uFront.lang = languageMode === 'de_only' || subject.id !== 'english' ? 'de-DE' : 'en-US';
    uFront.rate = 0.98;
    uFront.onend = () => {
      if (cancelled) return;
      setWalkStatus('Think (4s pause)…');
      pauseTimer = window.setTimeout(() => {
        if (cancelled) return;
        setDeckFlipped(true);
        setWalkStatus('Reading answer…');
        const uBack = new SpeechSynthesisUtterance(answerText);
        uBack.lang = uFront.lang;
        uBack.rate = 0.98;
        uBack.onend = () => {
          if (cancelled) return;
          pauseTimer = window.setTimeout(() => {
            if (!cancelled) setDeckIdx((i) => i + 1);
          }, 1800);
        };
        window.speechSynthesis.speak(uBack);
      }, 4000);
    };
    window.speechSynthesis.speak(uFront);

    return () => {
      cancelled = true;
      if (pauseTimer) window.clearTimeout(pauseTimer);
      window.speechSynthesis.cancel();
    };
  }, [walkModeActive, deckIdx, subject.flashcards, languageMode, subject.id]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const modes: { id: ActiveModeId; label: string; icon: React.ReactNode }[] = [
    { id: 'play_teacher', label: '1. Play the Teacher', icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: 'podcast', label: '2. Mistake Podcast', icon: <Headphones className="w-3.5 h-3.5" /> },
    { id: 'feynman', label: '3. Feynman Box', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'flashcards', label: '4. Smart Flashcards', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'diagrams', label: '5. Drag Diagrams', icon: <Move className="w-3.5 h-3.5" /> },
    { id: 'weak_spots', label: '6. Mistake Boss', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
    { id: 'hint_ladder', label: '7. Hint Ladder', icon: <HelpCircle className="w-3.5 h-3.5" /> },
    { id: 'silly_bootcamp', label: '8. Silly Bootcamp', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'formula_playground', label: '9. Formula Lab', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'voice_dump', label: '10. Voice Dump', icon: <Mic className="w-3.5 h-3.5" /> },
    { id: 'memory_hooks', label: '11. Memory Hooks', icon: <Lightbulb className="w-3.5 h-3.5" /> },
    { id: 'oral_exam', label: '12. Oral Mitarbeit', icon: <Volume2 className="w-3.5 h-3.5" /> },
  ];

  // SpeechRecognition helper (graceful fallback if unavailable)
  const startWebSpeech = (onResultText: (text: string) => void, onEndState: () => void) => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      onEndState();
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = languageMode === 'de_only' ? 'de-DE' : 'de-DE';
      rec.interimResults = false;
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) onResultText(transcript);
      };
      rec.onerror = () => onEndState();
      rec.onend = () => onEndState();
      rec.start();
    } catch {
      onEndState();
    }
  };

  // Podcast SpeechSynthesis playback
  const handlePlayPodcast = (lines: PodcastLine[]) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const speakLine = (idx: number) => {
      if (idx >= lines.length) {
        setSpeakingIndex(null);
        return;
      }
      setSpeakingIndex(idx);
      const utter = new SpeechSynthesisUtterance(lines[idx].text);
      utter.lang = 'de-DE';
      utter.rate = lines[idx].speaker === 'Lina' ? 1.02 : 0.96;
      utter.pitch = lines[idx].speaker === 'Lina' ? 1.08 : 0.92;
      utter.onend = () => speakLine(idx + 1);
      utter.onerror = () => setSpeakingIndex(null);
      window.speechSynthesis.speak(utter);
    };
    speakLine(0);
  };

  const handleStopPodcast = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeakingIndex(null);
  };

  const handleGenerateFreshPodcast = async () => {
    setPodcastLoading(true);
    setStudioAudioUrl(null);
    setStudioAudioNotice(null);
    try {
      const res = await generateMistakePodcast(subject);
      onSavePodcast(res.data);
    } finally {
      setPodcastLoading(false);
    }
  };

  const handleSynthesizeStudioPodcast = async () => {
    if (!subject.lastPodcast || studioAudioBusy) return;
    setStudioAudioBusy(true);
    setStudioAudioNotice(null);
    try {
      const res = await synthesizePodcastAudio(subject.lastPodcast.lines);
      if (res.ok) {
        setStudioAudioUrl(res.audioDataUrl);
      } else {
        setStudioAudioNotice(res.message);
      }
    } finally {
      setStudioAudioBusy(false);
    }
  };

  const handleRecordAudioWithGemini = async (
    onTranscript: (text: string) => void,
    onDone: () => void
  ) => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      startWebSpeech(onTranscript, onDone);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = typeof reader.result === 'string' ? reader.result : '';
          if (base64) {
            const res = await transcribeRecordedAudio({
              audioBase64: base64,
              mimeType: blob.type || 'audio/webm',
              languageHint: `${subject.germanName} (${subject.unitName})`,
            });
            if (res.ok && res.transcript) {
              onTranscript(res.transcript);
            }
          }
          onDone();
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 4500);
    } catch {
      startWebSpeech(onTranscript, onDone);
    }
  };

  const handleRunFeynmanCheck = async () => {
    if (!feynmanText.trim()) return;
    const primaryCard = subject.flashcards[1] ?? subject.flashcards[0];
    const expected = primaryCard?.fachbegriffe ?? [subject.unitName];
    const res = await evaluateFeynmanExplanation({
      subject,
      topicTitle: primaryCard?.topicLabel || subject.unitName,
      explanation: feynmanText,
      expectedKeywords: expected,
    });
    setFeynmanResult(res.data);
  };

  const handleRefreshWeakSpotVariation = async (ws: SubjectHub['weakSpots'][number]) => {
    if (!onUpdateWeakSpotVariation || bossRefreshingId) return;
    setBossRefreshingId(ws.id);
    try {
      const res = await generateFreshWeakSpotVariation({
        subject,
        weakSpot: ws,
      });
      onUpdateWeakSpotVariation(ws.id, res.data);
      setBossInputs((prev) => ({ ...prev, [ws.id]: '' }));
      setBossFeedback((prev) => ({
        ...prev,
        [ws.id]:
          res.engine === 'gemini'
            ? 'Fresh Gemini variation generated — defeat it to clear!'
            : res.notice || 'Fresh variation ready.',
      }));
    } finally {
      setBossRefreshingId(null);
    }
  };

  const handleCheckBossAnswer = (id: string, expectedKey: string) => {
    const val = (bossInputs[id] || '').trim().toLowerCase();
    const target = expectedKey.toLowerCase();
    if (!val) {
      setBossFeedback((prev) => ({ ...prev, [id]: 'Enter your answer to challenge this Weak Spot.' }));
      return;
    }
    const numberMatch = target.match(/\d+/);
    const hasCore =
      val.includes(target) ||
      (numberMatch && val.includes(numberMatch[0]) && (!target.includes('n') || val.includes('n')));

    if (hasCore) {
      onClearWeakSpot(id);
      setBossFeedback((prev) => ({ ...prev, [id]: 'Boss defeated! Card cleared from Weak Spots.' }));
    } else {
      setBossFeedback((prev) => ({
        ...prev,
        [id]: `Not quite yet — check units & Fachbegriffe (target contains "${expectedKey}").`,
      }));
    }
  };

  const handleBootcampSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = bootcampQuestions[bootcampIdx % bootcampQuestions.length];
    const clean = bootcampInput.trim().replace(/\s+/g, '').toLowerCase();
    const ok =
      clean === q.answer.replace(/\s+/g, '').toLowerCase() ||
      clean === q.alt.replace(/\s+/g, '').toLowerCase() ||
      clean === `${q.answer}${q.unit}`.replace(/\s+/g, '').toLowerCase();
    if (ok) {
      setBootcampScore((s) => s + 1);
      setBootcampStatus(`Correct! ${q.answer} ${q.unit}`.trim());
    } else {
      setBootcampStatus(`Expected ${q.answer} ${q.unit}`.trim());
    }
    setBootcampInput('');
    setBootcampIdx((i) => i + 1);
  };

  const handleProcessVoiceDump = async () => {
    if (!voiceTranscript.trim()) return;
    const res = await processVoiceBrainDump({ subject, transcript: voiceTranscript });
    const card: Flashcard = {
      id: `fc-voice-${Date.now()}`,
      topicId: subject.predictorTopics[0]?.id || 'voice-topic',
      topicLabel: res.data.topicTitle,
      type: 'concept',
      frontDe: res.data.frontDe,
      frontEn: res.data.frontEn,
      backDe: res.data.backDe,
      backEn: res.data.backEn,
      fachbegriffe: res.data.fachbegriffe,
      hint1De: res.data.hint1,
      hint1En: res.data.hint1,
      hint2De: res.data.hint2,
      hint2En: res.data.hint2,
      sourceId: subject.sources[0]?.id || 'voice',
      sourceCitation: 'Voice Note',
      mastery: 'new',
      reviewCount: 0,
    };
    onAddFlashcardAndBoostPredictor(card, res.data.topicTitle);
    setDumpSavedMsg(`Filed into ${subject.name}, created flashcard & boosted priority in LEK Predictor!`);
  };

  const handleCreateMemoryHook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hookTerm.trim()) return;
    setHookBusy(true);
    try {
      const res = await createMemoryHook({ subject, term: hookTerm.trim() });
      onAddMemoryHook(res.data);
      setHookTerm('');
    } finally {
      setHookBusy(false);
    }
  };

  const activeOral = subject.oralQuestions[oralIdx % Math.max(1, subject.oralQuestions.length)];
  const handleCheckOral = async () => {
    if (!activeOral || !oralAnswer.trim() || oralBusy) return;
    setOralBusy(true);
    try {
      const res = await evaluateOralResponse({
        subject,
        questionDe: activeOral.promptDe,
        expectedKeywords: activeOral.expectedKeywords,
        answer: oralAnswer,
      });
      setOralFeedback({
        nailed: res.data.usedFachbegriffe,
        missing: res.data.missingFachbegriffe,
        clarityFeedback: res.data.clarityFeedback,
        upgradeTip: res.data.upgradeTip,
      });
    } finally {
      setOralBusy(false);
    }
  };

  const allDiagramChips = [
    ...safeArray(diagram.slots).map((s) => s.correctLabel),
    ...safeArray(diagram.distractors),
  ];

  const currentDeckCard =
    flashcards[deckIdx % Math.max(1, flashcards.length)];
  const ladderCard =
    flashcards[ladderIdx % Math.max(1, flashcards.length)];

  const visibleModes = showAllModes
    ? modes
    : modes.filter((m) => PRIMARY_MODE_IDS.includes(m.id));

  const subjectSchema = getSubjectSchema(subject.id);

  const teacherPlaceholder =
    subject.id === 'biology'
      ? 'Write the corrected Fachbegriff & structure -> function fix (e.g. Pepsin spaltet Proteine im sauren Magen)...'
      : subject.id === 'math'
      ? 'Write the equation, substitution, and Antwortsatz (e.g. h(16) = 15000 - 300*16 = 10200 m)...'
      : subject.id === 'german'
      ? 'Write the corrected 3-B argument or grammar fix (e.g. dass statt das, konkretes Beispiel)...'
      : subject.id === 'english'
      ? 'Write the corrected tense or Civil Rights fact (e.g. Little Rock, Arkansas; have been waiting for 2 hours)...'
      : subject.id === 'history'
      ? 'Write the corrected cause -> effect explanation with exact year & source reference...'
      : subject.id === 'politische_bildung'
      ? 'Write the corrected claim + weil + constitutional criterion (e.g. Bundesrat bei Zustimmungsgesetzen)...'
      : subject.id === 'wat'
      ? 'Write the corrected exchange-rate calculation, 2-decimal rounding, and Antwortsatz...'
      : subject.id === 'physics'
      ? 'Write the corrected full-point fix (e.g. 400 g = 0,4 kg -> F = 4 N, s = 2 cm)'
      : 'Write the corrected full-point fix citing your lesson notes...';

  const feynmanPlaceholder =
    subject.id === 'biology'
      ? 'Explain the biological mechanism in your own words (e.g. Nach dem Schlüssel-Schloss-Prinzip passt genau ein Substrat in die Lücke des Enzyms...)'
      : subject.id === 'math'
      ? 'Explain the mathematical rule step-by-step (e.g. Bei y = m*x + n gibt m die Steigung an und n den y-Achsenabschnitt...)'
      : subject.id === 'german'
      ? 'Explain the concept or text rule in your own words (e.g. Ein gutes Argument folgt der 3-B-Regel: Behauptung, Begründung, Beispiel...)'
      : subject.id === 'english'
      ? 'Explain the grammar rule or historical topic in your own words (e.g. We use Present Perfect Progressive with since/for to emphasize duration...)'
      : subject.id === 'history'
      ? 'Explain the historical turning point in your own words (cause -> event -> consequence)...'
      : subject.id === 'politische_bildung'
      ? 'Explain the civic principle and counter-argument in your own words...'
      : subject.id === 'wat'
      ? 'Explain the economic term or exchange-rate rule in your own words...'
      : subject.id === 'physics'
      ? 'Explain the concept as if teaching a classmate (e.g. Beim Flaschenzug verteilt sich die Gewichtskraft auf n tragende Seilstücke...)'
      : `Explain ${subject.unitName} in your own words as if teaching a classmate...`;

  const bootcampTitle =
    languageMode === 'de_only'
      ? `${subjectSchema.sillyErrorDrill.titleDe} (${subjectSchema.sillyErrorDrill.durationLabel})`
      : `${subjectSchema.sillyErrorDrill.title} (${subjectSchema.sillyErrorDrill.durationLabel})`;

  const bootcampSubtitle =
    languageMode === 'de_only'
      ? subjectSchema.sillyErrorDrill.subtitleDe
      : subjectSchema.sillyErrorDrill.subtitle;

  const hookPlaceholder =
    subject.id === 'biology'
      ? 'Enter a Biology term or process (e.g. Amylase, Galle, Fibrin)...'
      : subject.id === 'math'
      ? 'Enter a Math rule or formula (e.g. Satz des Thales, Nullstelle, m = Δy/Δx)...'
      : subject.id === 'german'
      ? 'Enter a German rule or motif (e.g. 3-B-Regel, Dingsymbol Birnbaum, dass)...'
      : subject.id === 'english'
      ? 'Enter an English rule or fact (e.g. since vs. for, Little Rock Nine)...'
      : subject.id === 'history'
      ? 'Enter a date or historical term (e.g. 1835 Eisenbahn, Soziale Frage)...'
      : subject.id === 'politische_bildung'
      ? 'Enter a civic term (e.g. Gewaltenteilung, Bundesrat, Zustimmungsgesetz)...'
      : subject.id === 'wat'
      ? 'Enter an economic term (e.g. Währung, Wechselkurs, Kaufkraft)...'
      : subject.id === 'physics'
      ? 'Enter a term or formula (e.g. Hebelgesetz, Goldene Regel, F = D · s)...'
      : `Enter a key term from ${subject.unitName}...`;

  const currentBootcampQ = bootcampQuestions[bootcampIdx % Math.max(1, bootcampQuestions.length)];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <header className="pb-4 border-b border-[#E6E3DC] dark:border-[#33302A] flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1C1B19] dark:text-[#F0EDE6] tracking-tight">
            {languageMode === 'de_only'
              ? `Aktiv-Training & Behalten · ${subject.germanName}`
              : `Active Learning & Practice · ${subject.name}`}
          </h1>
          <p className="text-xs text-[#57534C] dark:text-[#A39E93] mt-1">
            Every drill stays grounded in {subject.name} sources, respects EN+DE / DE Only, and feeds mastery rings & Weak Spots.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAllModes((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
        >
          {showAllModes ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show 4 core modes</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Show all 12 modes</span>
            </>
          )}
        </button>
      </header>

      {/* 4-Primary or Full 12-Mode Selector Grid */}
      <nav aria-label="Active learning modes" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {visibleModes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-md border text-xs font-medium text-left transition-colors ${
              mode === m.id
                ? 'border-[#1C1B19] bg-[#1C1B19] text-white dark:border-[#F0EDE6] dark:bg-[#F0EDE6] dark:text-[#161513]'
                : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-[#57534C] dark:text-[#A39E93] hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40 hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]'
            }`}
          >
            {m.icon}
            <span className="truncate">{m.label}</span>
          </button>
        ))}
      </nav>

      {/* Active Mode Panel */}
      <section
        key={`${subject.id}-${mode}`}
        className="rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] p-6 animate-page-enter"
      >
        {/* MODE 1: PLAY THE TEACHER */}
        {mode === 'play_teacher' && challenge && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {languageMode === 'de_only' ? challenge.titleDe : challenge.titleEn}
              </h2>
              <span className="font-mono text-xs text-[#57534C] dark:text-[#A39E93]">[{challenge.sourceCitation}]</span>
            </div>
            <p className="text-sm font-serif text-[#1C1B19] dark:text-[#F0EDE6]">{challenge.promptDe}</p>
            <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
              Tap the student lines containing classic hidden errors to circle them in red pen, then write your fix.
            </p>

            <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] exam-grid-paper p-4 space-y-2">
              {challenge.workedLines.map((line) => {
                const isCircled = circledLines.has(line.id);
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => {
                      setTeacherChecked(false);
                      setCircledLines((prev) => {
                        const next = new Set(prev);
                        if (next.has(line.id)) next.delete(line.id);
                        else next.add(line.id);
                        return next;
                      });
                    }}
                    className={`w-full text-left px-3 py-2 rounded font-mono text-xs transition-colors flex items-center justify-between gap-3 ${
                      isCircled
                        ? 'border-2 border-[#C62828] dark:border-[#E05252] bg-[#FDFCF9] dark:bg-[#262420] text-[#C62828] dark:text-[#E05252] font-semibold'
                        : 'border border-transparent bg-white/85 dark:bg-[#1F1E1B]/90 text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#E6E3DC] dark:hover:border-[#33302A]'
                    }`}
                  >
                    <span>{line.text}</span>
                    {isCircled && <span className="text-[11px] shrink-0">Circled!</span>}
                  </button>
                );
              })}
            </div>

            <PencilCanvas
              height={110}
              defaultColor="#C62828"
              backgroundStyle="grid"
              placeholderLabel="Optional Apple Pencil red-pen correction scratchpad"
            />

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={teacherFixText}
                onChange={(e) => setTeacherFixText(e.target.value)}
                placeholder={teacherPlaceholder}
                aria-label="Teacher fix explanation"
                className="flex-1 min-w-[240px] px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#161513] text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
              />
              <button
                type="button"
                onClick={() => setTeacherChecked(true)}
                className="px-4 py-2 rounded bg-[#C62828] dark:bg-[#E05252] text-white text-xs font-semibold hover:bg-[#A61E1E]"
              >
                Check My Red-Pen Markings
              </button>
            </div>

            {teacherChecked && (
              <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-2 text-xs">
                {challenge.workedLines
                  .filter((l) => l.hasError)
                  .map((errLine) => {
                    const caught = circledLines.has(errLine.id);
                    return (
                      <div key={errLine.id} className="space-y-0.5">
                        <div
                          className={
                            caught
                              ? 'text-[#3A5F4C] dark:text-[#86C79C] font-semibold'
                              : 'text-[#C62828] dark:text-[#E05252] font-semibold'
                          }
                        >
                          {caught ? 'Caught!' : 'Missed error:'} [{errLine.errorType}] {errLine.text}
                        </div>
                        <div className="text-[#57534C] dark:text-[#A39E93]">
                          Fix: <span className="font-mono text-[#1C1B19] dark:text-[#F0EDE6]">{errLine.correctFix}</span> — {errLine.explanation}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* MODE 2: MISTAKE-TO-PODCAST MODE */}
        {mode === 'podcast' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  {subject.lastPodcast?.title || 'Mistake-to-Podcast Mode (2–3 Min Audio)'}
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                  Two-host conversational recap strictly targeting the red-pen deductions from your last Probe-LEK.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleGenerateFreshPodcast}
                  disabled={podcastLoading}
                  className="px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]"
                >
                  {podcastLoading ? 'Generating Script…' : 'Regenerate Script'}
                </button>
                <button
                  type="button"
                  onClick={handleSynthesizeStudioPodcast}
                  disabled={!subject.lastPodcast || studioAudioBusy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#1C1B19]/35 dark:border-[#F0EDE6]/35 bg-white dark:bg-[#1F1E1B] text-xs font-semibold text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6] disabled:opacity-45"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{studioAudioBusy ? 'Synthesizing WAV…' : 'Studio Dual-Host Audio'}</span>
                </button>
                {speakingIndex === null ? (
                  <button
                    type="button"
                    onClick={() => subject.lastPodcast && handlePlayPodcast(subject.lastPodcast.lines)}
                    disabled={!subject.lastPodcast}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] text-xs font-semibold hover:bg-[#33312E]"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Quick Voice ({subject.lastPodcast?.durationLabel || '2:10'})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopPodcast}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#C62828] dark:bg-[#E05252] text-white text-xs font-semibold"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Stop Playback</span>
                  </button>
                )}
              </div>
            </div>

            {studioAudioUrl && (
              <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3.5 space-y-1.5 animate-ink-reveal">
                <div className="text-[11px] font-mono text-[#57534C] dark:text-[#A39E93]">
                  Dual-Speaker WAV · Lina & Ben
                </div>
                <audio controls src={studioAudioUrl} className="w-full h-9" />
              </div>
            )}

            {studioAudioNotice && (
              <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] px-3 py-2 text-xs text-[#57534C] dark:text-[#A39E93] animate-ink-reveal">
                {studioAudioNotice}
              </div>
            )}

            {subject.lastPodcast ? (
              <div className="space-y-2.5">
                {subject.lastPodcast.lines.map((line, idx) => (
                  <div
                    key={idx}
                    className={`rounded-md border p-3.5 text-xs leading-relaxed transition-colors ${
                      speakingIndex === idx
                        ? 'border-[#1C1B19] dark:border-[#F0EDE6] bg-[#FDFCF9] dark:bg-[#262420]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B]'
                    }`}
                  >
                    <span className="font-mono font-bold text-[#1C1B19] dark:text-[#F0EDE6] mr-2">
                      {line.speaker}:
                    </span>
                    <span className="text-[#1C1B19] dark:text-[#F0EDE6]">{line.text}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                Click “Regenerate Script” to create a two-host mistake recap for {subject.name}.
              </p>
            )}
          </div>
        )}

        {/* MODE 3: FEYNMAN "EXPLAIN IT BACK" BOX */}
        {mode === 'feynman' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                Feynman “Explain It Back” Box
              </h2>
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                Explain <strong className="text-[#1C1B19] dark:text-[#F0EDE6]">{subject.flashcards[1]?.topicLabel || subject.unitName}</strong> in your own words by typing or speaking. We check teacher keywords nailed vs. skipped.
              </p>
            </div>

            <textarea
              rows={4}
              value={feynmanText}
              onChange={(e) => setFeynmanText(e.target.value)}
              placeholder={feynmanPlaceholder}
              aria-label="Feynman explanation input"
              className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#161513] p-3 text-xs text-[#1C1B19] dark:text-[#F0EDE6] focus:outline-none focus:border-[#1C1B19] dark:focus:border-[#F0EDE6]"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setListeningFeynman(true);
                  startWebSpeech(
                    (text) => setFeynmanText((prev) => (prev ? `${prev} ${text}` : text)),
                    () => setListeningFeynman(false)
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{listeningFeynman ? 'Listening…' : 'Speak (Web Speech)'}</span>
              </button>

              <button
                type="button"
                onClick={handleRunFeynmanCheck}
                className="px-4 py-2 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] text-xs font-semibold hover:bg-[#33312E]"
              >
                Check Against Teacher Notes
              </button>
            </div>

            {feynmanResult && (
              <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-3 text-xs">
                <p className="font-medium text-[#1C1B19] dark:text-[#F0EDE6]">{feynmanResult.feedback}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="font-semibold text-[#3A5F4C] dark:text-[#86C79C] mb-1">
                      Teacher Keywords Nailed ({feynmanResult.nailedKeywords.length})
                    </div>
                    <div className="text-[#1C1B19] dark:text-[#F0EDE6] font-mono text-[11px]">
                      {feynmanResult.nailedKeywords.length > 0
                        ? feynmanResult.nailedKeywords.join(' · ')
                        : 'None detected yet'}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-[#C62828] dark:text-[#E05252] mb-1">
                      Teacher Keywords Skipped ({feynmanResult.skippedKeywords.length})
                    </div>
                    <div className="text-[#57534C] dark:text-[#A39E93] font-mono text-[11px]">
                      {feynmanResult.skippedKeywords.length > 0
                        ? feynmanResult.skippedKeywords.join(' · ')
                        : 'All nailed!'}
                    </div>
                  </div>
                </div>
                <div className="text-[#57534C] dark:text-[#A39E93] border-t border-[#E6E3DC] dark:border-[#33302A] pt-2">
                  {feynmanResult.modelSentenceDe}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE 4: VAIA-STYLE SMART FLASHCARDS + F56 CONFIDENCE CALIBRATION + F80 WALK MODE */}
        {mode === 'flashcards' && currentDeckCard && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534C] dark:text-[#A39E93]">
              <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                Smart Flashcards · {currentDeckCard.topicLabel}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (walkModeActive) {
                      setWalkModeActive(false);
                      setWalkStatus(null);
                      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                      }
                    } else {
                      setWalkModeActive(true);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                    walkModeActive
                      ? 'border-[#3A5F4C] bg-[#3A5F4C] text-white'
                      : 'border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[#1C1B19] dark:text-[#F0EDE6]'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{walkModeActive ? 'Stop Walk Mode' : 'Audio Walk Mode'}</span>
                </button>
                <span className="font-mono tabular-nums">
                  {(deckIdx % subject.flashcards.length) + 1} / {subject.flashcards.length} · [{currentDeckCard.sourceCitation}]
                </span>
              </div>
            </div>

            {walkStatus && (
              <div className="rounded border border-[#3A5F4C]/40 bg-[#F7F6F2] dark:bg-[#262420] px-3 py-1.5 text-[11px] font-mono text-[#3A5F4C] dark:text-[#86C79C]">
                Walk Mode · {walkStatus}
              </div>
            )}

            {/* F56 Confidence Calibration strip before flipping */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
                Before flipping — how sure?
              </span>
              {(
                [
                  { id: 'guess', label: 'Guess' },
                  { id: 'kind_of', label: 'Kind of' },
                  { id: 'sure', label: 'Sure' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setConfidencePick(opt.id);
                    setBlindSpotAlert(null);
                  }}
                  className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                    confidencePick === opt.id
                      ? 'border-[#1C1B19] bg-[#1C1B19] text-white dark:border-[#F0EDE6] dark:bg-[#F0EDE6] dark:text-[#161513]'
                      : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#161513] text-[#57534C] dark:text-[#A39E93]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {blindSpotAlert && (
              <div className="rounded-md border border-[#C62828]/50 dark:border-[#E05252]/50 bg-[#FDFCF9] dark:bg-[#262420] px-3.5 py-2 text-xs text-[#C62828] dark:text-[#E05252] font-medium">
                {blindSpotAlert}
              </div>
            )}

            <button
              key={`${currentDeckCard.id}-${deckFlipped ? 'back' : 'front'}`}
              type="button"
              onClick={() => setDeckFlipped((f) => !f)}
              className="w-full min-h-[160px] rounded-lg border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-6 text-left flex flex-col justify-between hover:border-[#1C1B19]/40 dark:hover:border-[#F0EDE6]/40 animate-card-flip"
            >
              <div className="text-[11px] font-mono uppercase text-[#57534C] dark:text-[#A39E93]">
                {deckFlipped ? 'Answer / Fachbegriffe' : 'Prompt (Tap to Flip)'}
              </div>
              <div className="text-lg font-semibold text-[#1C1B19] dark:text-[#F0EDE6] py-3">
                {deckFlipped
                  ? languageMode === 'de_only'
                    ? currentDeckCard.backDe
                    : currentDeckCard.backEn
                  : languageMode === 'de_only'
                  ? currentDeckCard.frontDe
                  : currentDeckCard.frontEn}
              </div>
              <div className="text-xs text-[#57534C] dark:text-[#A39E93]">
                Fachbegriffe: {currentDeckCard.fachbegriffe.join(' · ')}
              </div>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['shaky', 'solid', 'exam_ready'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      if (confidencePick === 'sure' && lvl === 'shaky') {
                        setBlindSpotAlert(
                          `Blind spot flagged on “${currentDeckCard.topicLabel}”: you felt Sure, then rated Shaky — keep this card in active review.`
                        );
                      } else {
                        setBlindSpotAlert(null);
                      }
                      onRateCardMastery(currentDeckCard.id, lvl);
                      setConfidencePick(null);
                      setDeckFlipped(false);
                      setDeckIdx((i) => i + 1);
                    }}
                    className={`px-3 py-1.5 rounded border text-xs font-medium capitalize transition-colors ${
                      lvl === 'exam_ready'
                        ? 'border-[#3A5F4C]/50 text-[#3A5F4C] dark:text-[#86C79C] bg-white dark:bg-[#161513] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
                        : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]'
                    }`}
                  >
                    {lvl.replace('_', '-')}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfidencePick(null);
                  setDeckFlipped(false);
                  setDeckIdx((i) => i + 1);
                }}
                className="px-3.5 py-1.5 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] text-xs font-semibold"
              >
                Next Card
              </button>
            </div>
          </div>
        )}

        {/* MODE 5: DRAG-AND-LABEL DIAGRAMS (SUBJECT-AWARE + IPAD APPLE PENCIL) */}
        {mode === 'diagrams' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  {languageMode === 'de_only' ? diagram.titleDe : diagram.titleEn}
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                  Select a label below and tap any blank box on the diagram (or drag on desktop), plus sketch notes below.
                </p>
              </div>
              <span className="font-mono text-xs text-[#57534C] dark:text-[#A39E93]">[{diagram.sourceCitation}]</span>
            </div>

            {/* Label Bank */}
            <div className="flex flex-wrap gap-2">
              {allDiagramChips.map((chip) => {
                const isUsed = Object.values(placedLabels).includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', chip)}
                    onClick={() => setSelectedLabelChip(chip === selectedLabelChip ? null : chip)}
                    className={`px-3 py-1.5 rounded border text-xs font-mono transition-colors ${
                      selectedLabelChip === chip
                        ? 'border-[#1C1B19] bg-[#1C1B19] text-white dark:border-[#F0EDE6] dark:bg-[#F0EDE6] dark:text-[#161513]'
                        : isUsed
                        ? 'border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-[#57534C] dark:text-[#A39E93] line-through'
                        : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#161513] text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6]'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            {/* Interactive SVG Diagram with Drop Targets */}
            <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#161513] p-4 relative">
              <svg viewBox="0 0 520 300" className="w-full max-w-[520px] mx-auto h-auto">
                {diagram.diagramType === 'flaschenzug' ? (
                  <>
                    {/* Support Beam */}
                    <line x1="120" y1="24" x2="380" y2="24" stroke="currentColor" strokeWidth="3" className="text-[#1C1B19] dark:text-[#F0EDE6]" />
                    {/* Fixed Pulley */}
                    <circle cx="250" cy="70" r="24" fill="#FFFFFF" stroke="#1C1B19" strokeWidth="2.2" />
                    <line x1="250" y1="24" x2="250" y2="70" stroke="currentColor" strokeWidth="2" className="text-[#1C1B19] dark:text-[#F0EDE6]" />
                    {/* Movable Pulley */}
                    <circle cx="250" cy="176" r="24" fill="#FFFFFF" stroke="#3B5B7A" strokeWidth="2.2" />
                    {/* Ropes */}
                    <line x1="226" y1="70" x2="226" y2="176" stroke="#3B5B7A" strokeWidth="2" />
                    <line x1="274" y1="70" x2="274" y2="176" stroke="#3B5B7A" strokeWidth="2" />
                    <line x1="274" y1="70" x2="365" y2="155" stroke="#C62828" strokeWidth="2.5" />
                    {/* Load Block */}
                    <rect x="220" y="216" width="60" height="36" rx="3" fill="#FFFFFF" stroke="#1C1B19" strokeWidth="2" />
                    <line x1="250" y1="200" x2="250" y2="216" stroke="currentColor" strokeWidth="2" className="text-[#1C1B19] dark:text-[#F0EDE6]" />
                  </>
                ) : (
                  <>
                    {/* Clean 4-stage Concept Flow Backbone for Biology, Math, German, English, History */}
                    <text
                      x="260"
                      y="24"
                      textAnchor="middle"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#8B6D38"
                    >
                      {subject.germanName.toUpperCase()} · CONCEPT SEQUENCE
                    </text>
                    <line x1="160" y1="82" x2="360" y2="82" stroke="#8B6D38" strokeWidth="1.5" strokeDasharray="4 4" />
                    <line x1="360" y1="95" x2="360" y2="180" stroke="#8B6D38" strokeWidth="1.5" strokeDasharray="4 4" />
                    <line x1="160" y1="192" x2="360" y2="192" stroke="#8B6D38" strokeWidth="1.5" strokeDasharray="4 4" />
                    <circle cx="160" cy="82" r="4" fill={subject.accentColor} />
                    <circle cx="360" cy="82" r="4" fill={subject.accentColor} />
                    <circle cx="360" cy="192" r="4" fill={subject.accentColor} />
                    <circle cx="160" cy="192" r="4" fill={subject.accentColor} />
                  </>
                )}

                {/* Interactive Drop Slots */}
                {diagram.slots.map((slot) => {
                  const placed = placedLabels[slot.id];
                  const isCorrect = placed === slot.correctLabel;
                  return (
                    <g
                      key={slot.id}
                      onClick={() => {
                        if (selectedLabelChip) {
                          setPlacedLabels((prev) => ({ ...prev, [slot.id]: selectedLabelChip }));
                          setSelectedLabelChip(null);
                          setDiagramChecked(false);
                        }
                      }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const label = e.dataTransfer.getData('text/plain');
                        if (label) {
                          setPlacedLabels((prev) => ({ ...prev, [slot.id]: label }));
                          setDiagramChecked(false);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        x={slot.x - 74}
                        y={slot.y - 14}
                        width="148"
                        height="26"
                        rx="4"
                        fill="#FFFFFF"
                        stroke={
                          diagramChecked
                            ? isCorrect
                              ? '#3A5F4C'
                              : '#C62828'
                            : placed
                            ? '#1C1B19'
                            : '#8B6D38'
                        }
                        strokeDasharray={placed ? undefined : '4 3'}
                        strokeWidth="1.5"
                      />
                      <text
                        x={slot.x}
                        y={slot.y + 3}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                        fill={
                          diagramChecked
                            ? isCorrect
                              ? '#3A5F4C'
                              : '#C62828'
                            : '#1C1B19'
                        }
                      >
                        {placed || 'Tap / Drop Label'}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="flex items-center justify-end gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => {
                    setPlacedLabels({});
                    setDiagramChecked(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B] text-xs text-[#57534C] dark:text-[#A39E93]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDiagramChecked(true)}
                  className="px-3.5 py-1.5 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] text-xs font-semibold"
                >
                  Check Labels
                </button>
              </div>
            </div>

            <PencilCanvas
              height={130}
              defaultColor="#C62828"
              backgroundStyle="grid"
              placeholderLabel={
                subject.id === 'physics'
                  ? 'Apple Pencil Vector Arrow Drawing Canvas (1 cm ≙ 10 N)'
                  : `Apple Pencil Sketchpad for ${subject.name} Diagrams & Labels`
              }
            />
          </div>
        )}

        {/* MODE 6: MISTAKE BOSS LOOP (WEAK SPOTS DECK) */}
        {mode === 'weak_spots' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                Mistake Boss Loop (Weak Spots Deck)
              </h2>
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                Missed Probe-LEK questions stay locked here until you defeat a fresh variation with new numbers or phrasing.
              </p>
            </div>

            <div className="space-y-3">
              {safeArray(subject.weakSpots).map((ws) => (
                <div
                  key={ws.id}
                  className={`rounded-md border p-4 space-y-2.5 ${
                    ws.cleared
                      ? 'border-[#3A5F4C]/40 bg-[#FDFCF9] dark:bg-[#262420] opacity-85'
                      : 'border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#1F1E1B]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#C62828] dark:text-[#E05252] px-1.5 py-0.5 rounded border border-[#C62828]/40 dark:border-[#E05252]/40 bg-[#FDFCF9] dark:bg-[#161513]">
                        {ws.korrekturzeichen}
                      </span>
                      <span className="text-[#57534C] dark:text-[#A39E93]">
                        From {ws.originExam} · Aufgabe {ws.aufgabeId}
                      </span>
                    </div>
                    {ws.cleared && (
                      <span className="inline-flex items-center gap-1 text-[#3A5F4C] dark:text-[#86C79C] font-semibold">
                        <Check className="w-3.5 h-3.5" />
                        Cleared
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-medium text-[#1C1B19] dark:text-[#F0EDE6]">
                    {languageMode === 'de_only' ? ws.variationPromptDe : ws.variationPromptEn}
                  </p>
                  <p className="text-[11px] text-[#57534C] dark:text-[#A39E93]">Hint: {ws.hint}</p>

                  {!ws.cleared && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <input
                        type="text"
                        value={bossInputs[ws.id] || ''}
                        onChange={(e) =>
                          setBossInputs((prev) => ({ ...prev, [ws.id]: e.target.value }))
                        }
                        placeholder="Type your full-point variation answer..."
                        aria-label={`Answer for weak spot ${ws.aufgabeId}`}
                        className="flex-1 min-w-[200px] px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#161513] text-xs font-mono text-[#1C1B19] dark:text-[#F0EDE6]"
                      />
                      {onUpdateWeakSpotVariation && (
                        <button
                          type="button"
                          disabled={bossRefreshingId === ws.id}
                          onClick={() => handleRefreshWeakSpotVariation(ws)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:border-[#1C1B19] dark:hover:border-[#F0EDE6] disabled:opacity-45"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{bossRefreshingId === ws.id ? 'Generating…' : 'New Variation'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCheckBossAnswer(ws.id, ws.expectedAnswerKey)}
                        className="px-3.5 py-1.5 rounded bg-[#C62828] dark:bg-[#E05252] text-white text-xs font-semibold hover:bg-[#A61E1E]"
                      >
                        Defeat Boss
                      </button>
                    </div>
                  )}

                  {bossFeedback[ws.id] && (
                    <p
                      className={`text-xs font-medium ${
                        bossFeedback[ws.id].startsWith('Boss defeated') ||
                        bossFeedback[ws.id].startsWith('Boss cleared')
                          ? 'text-[#3A5F4C] dark:text-[#86C79C]'
                          : 'text-[#C62828] dark:text-[#E05252]'
                      }`}
                    >
                      {bossFeedback[ws.id]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODE 7: 2-STEP HINT LADDER */}
        {mode === 'hint_ladder' && ladderCard && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                2-Step Hint Ladder (Guided Problem Solving)
              </h2>
              <span className="font-mono text-xs text-[#57534C] dark:text-[#A39E93]">[{ladderCard.sourceCitation}]</span>
            </div>
            <p className="text-base font-medium text-[#1C1B19] dark:text-[#F0EDE6]">
              {languageMode === 'de_only' ? ladderCard.frontDe : ladderCard.frontEn}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLadderStep(1)}
                className="px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
              >
                Step 1: Rule / Concept
              </button>
              <button
                type="button"
                onClick={() => setLadderStep(2)}
                className="px-3 py-1.5 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
              >
                Step 2: First Setup Step
              </button>
              <button
                type="button"
                onClick={() => setLadderStep(3)}
                className="px-3.5 py-1.5 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] text-xs font-semibold"
              >
                Step 3: Full Solution
              </button>
              <button
                type="button"
                onClick={() => {
                  setLadderIdx((i) => i + 1);
                  setLadderStep(0);
                }}
                className="ml-auto text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
              >
                Next Question →
              </button>
            </div>
            {ladderStep >= 1 && (
              <div className="rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-2 text-xs text-[#1C1B19] dark:text-[#F0EDE6]">
                <div>
                  <strong>Hint 1:</strong> {ladderCard.hint1De}
                </div>
                {ladderStep >= 2 && (
                  <div>
                    <strong>Hint 2:</strong> {ladderCard.hint2De}
                  </div>
                )}
                {ladderStep >= 3 && (
                  <div className="pt-2 border-t border-[#E6E3DC] dark:border-[#33302A] font-semibold">
                    Solution: {ladderCard.backDe}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* MODE 8: SILLY-ERROR BOOTCAMP (SUBJECT-AWARE 2-MIN RAPID FIRE) */}
        {mode === 'silly_bootcamp' && currentBootcampQ && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  {bootcampTitle}
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93]">{bootcampSubtitle}</p>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[#1C1B19] dark:text-[#F0EDE6]">
                <span>Score: {bootcampScore}</span>
                <span className="px-2.5 py-1 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] font-bold">
                  {Math.floor(bootcampSec / 60)}:{String(bootcampSec % 60).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBootcampSec(120);
                    setBootcampScore(0);
                    setBootcampRunning((r) => !r);
                  }}
                  className="px-3 py-1 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] font-sans font-semibold"
                >
                  {bootcampRunning ? 'Pause' : 'Start 2-Min Drill'}
                </button>
              </div>
            </div>

            <form
              onSubmit={handleBootcampSubmit}
              className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-5 space-y-3"
            >
              <div className="text-[11px] font-mono uppercase text-[#57534C] dark:text-[#A39E93]">
                {currentBootcampQ.category} Trap Drill
              </div>
              <div className="text-lg font-bold text-[#1C1B19] dark:text-[#F0EDE6] font-mono">
                {currentBootcampQ.prompt}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={bootcampInput}
                  onChange={(e) => setBootcampInput(e.target.value)}
                  placeholder="Type answer fast & press Enter..."
                  aria-label="Silly error drill answer"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#161513] font-mono text-sm text-[#1C1B19] dark:text-[#F0EDE6]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-[#C62828] dark:bg-[#E05252] text-white text-xs font-semibold"
                >
                  Check
                </button>
              </div>
              {bootcampStatus && (
                <div
                  className={`text-xs font-mono ${
                    bootcampStatus.startsWith('Correct')
                      ? 'text-[#3A5F4C] dark:text-[#86C79C]'
                      : 'text-[#C62828] dark:text-[#E05252]'
                  }`}
                >
                  {bootcampStatus}
                </div>
              )}
            </form>
          </div>
        )}

        {/* MODE 9: INTERACTIVE LAB (FORMULA PLAYGROUND FOR PHYSICS + F58/F60/F61/F89 ADDONS FOR ALL SUBJECTS) */}
        {mode === 'formula_playground' && (
          <div className="space-y-6">
            {subject.id === 'physics' && <FormulaPlayground />}
            <ActiveLabAddons subject={subject} languageMode={languageMode} />
          </div>
        )}

        {/* MODE 10: VOICE-TO-FLASHCARD BRAIN DUMP */}
        {mode === 'voice_dump' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                Voice-to-Flashcard Brain Dump (30-Sec Post-Class)
              </h2>
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                Record a quick note when the teacher drops a hint (“That will be on the LEK”). Automatically turns it into a flashcard and bumps LEK Predictor priority.
              </p>
            </div>

            <textarea
              rows={3}
              value={voiceTranscript}
              onChange={(e) => setVoiceTranscript(e.target.value)}
              aria-label="Post-class voice note transcript"
              className="w-full rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#161513] p-3 text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRecordingDump(true);
                  handleRecordAudioWithGemini(
                    (txt) => setVoiceTranscript(txt),
                    () => setRecordingDump(false)
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
              >
                <Mic className="w-3.5 h-3.5 text-[#C62828] dark:text-[#E05252]" />
                <span>{recordingDump ? 'Recording & Transcribing…' : 'Record Voice Note'}</span>
              </button>

              <button
                type="button"
                onClick={handleProcessVoiceDump}
                className="px-4 py-2 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] text-xs font-semibold hover:bg-[#33312E]"
              >
                File into {subject.name} + Create Flashcard + Bump Predictor
              </button>
            </div>

            {dumpSavedMsg && (
              <div className="rounded border border-[#3A5F4C]/40 bg-[#FDFCF9] dark:bg-[#262420] px-3.5 py-2.5 text-xs text-[#3A5F4C] dark:text-[#86C79C] flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{dumpSavedMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* MODE 11: WEIRD-BUT-STICKY MEMORY HOOKS */}
        {mode === 'memory_hooks' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                Weird-But-Sticky Memory Hooks (1-Sentence Mnemonics)
              </h2>
              <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                Short, memorable hooks anchored to your uploaded notes for formulas, dates, Biology terms, and rules.
              </p>
            </div>

            <form onSubmit={handleCreateMemoryHook} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={hookTerm}
                onChange={(e) => setHookTerm(e.target.value)}
                placeholder={hookPlaceholder}
                aria-label="Term for memory hook"
                className="flex-1 min-w-[220px] px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#161513] text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
              />
              <button
                type="submit"
                disabled={hookBusy}
                className="px-4 py-2 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] text-xs font-semibold"
              >
                {hookBusy ? 'Building…' : 'Build Sticky Hook'}
              </button>
            </form>

            <div className="space-y-2.5">
              {safeArray(subject.memoryHooks).map((mh) => (
                <div
                  key={mh.id}
                  className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">{mh.term}</span>
                    <span className="font-mono text-[10px] text-[#57534C] dark:text-[#A39E93]">[{mh.sourceCitation}]</span>
                  </div>
                  <p className="text-xs text-[#57534C] dark:text-[#A39E93] leading-relaxed">{mh.hook}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MODE 12: ORAL EXAM / MITARBEIT SIMULATOR */}
        {mode === 'oral_exam' && activeOral && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                  Oral Exam / Mitarbeit Simulator (3-Min Cold-Call)
                </h2>
                <p className="text-xs text-[#57534C] dark:text-[#A39E93]">
                  Practice answering real teacher cold-call questions clearly to boost your mündliche Note.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOralIdx((i) => i + 1);
                  setOralAnswer('');
                  setOralFeedback(null);
                }}
                className="text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
              >
                Next Cold-Call →
              </button>
            </div>

            <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-1">
              <div className="text-[11px] font-mono text-[#57534C] dark:text-[#A39E93]">
                {subject.teacherDna.teacherName} asks · [{activeOral.sourceCitation}]
              </div>
              <p className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
                {activeOral.promptDe}
              </p>
              {languageMode === 'en_de' && (
                <p className="text-xs text-[#57534C] dark:text-[#A39E93]">{activeOral.promptEn}</p>
              )}
            </div>

            <textarea
              rows={3}
              value={oralAnswer}
              onChange={(e) => setOralAnswer(e.target.value)}
              placeholder="Speak or type your spoken classroom answer..."
              aria-label="Oral exam response"
              className="w-full rounded border border-[#E6E3DC] dark:border-[#33302A] bg-white dark:bg-[#161513] p-3 text-xs text-[#1C1B19] dark:text-[#F0EDE6]"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  startWebSpeech(
                    (txt) => setOralAnswer((prev) => (prev ? `${prev} ${txt}` : txt)),
                    () => {}
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#E6E3DC] dark:border-[#33302A] bg-[#F7F6F2] dark:bg-[#262420] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6]"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Answer by Voice</span>
              </button>
              <button
                type="button"
                onClick={handleCheckOral}
                disabled={oralBusy}
                className="px-4 py-2 rounded bg-[#1C1B19] dark:bg-[#F0EDE6] text-white dark:text-[#161513] text-xs font-semibold disabled:opacity-45"
              >
                {oralBusy ? 'Evaluating…' : 'Evaluate Mitarbeit Response'}
              </button>
            </div>

            {oralFeedback && (
              <div className="rounded-md border border-[#E6E3DC] dark:border-[#33302A] bg-[#FDFCF9] dark:bg-[#262420] p-4 space-y-2 text-xs animate-ink-reveal">
                {oralFeedback.clarityFeedback && (
                  <p className="font-medium text-[#1C1B19] dark:text-[#F0EDE6]">{oralFeedback.clarityFeedback}</p>
                )}
                <div className="text-[#3A5F4C] dark:text-[#86C79C] font-semibold">
                  Used Fachbegriffe: {oralFeedback.nailed.join(', ') || 'None yet'}
                </div>
                {oralFeedback.missing.length > 0 && (
                  <div className="text-[#C62828] dark:text-[#E05252]">
                    Mention next time for top oral grade: {oralFeedback.missing.join(', ')}
                  </div>
                )}
                {oralFeedback.upgradeTip && (
                  <p className="text-[#57534C] dark:text-[#A39E93]">{oralFeedback.upgradeTip}</p>
                )}
                <div className="text-[#57534C] dark:text-[#A39E93] pt-1 border-t border-[#E6E3DC] dark:border-[#33302A]">
                  <strong>Model spoken answer: </strong>
                  {activeOral.modelAnswerDe}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
