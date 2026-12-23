import type { SubjectHub } from '../types/study';
import { shouldRenderPhotosynthesisCard } from './tutorGuards';

export interface WavyTermEntry {
  term: string;
  definition: string;
}

export interface StructuredTutorReply {
  intro: string;
  keyDefinition: {
    title: string;
    body: string;
  };
  wordEquation?: {
    label: string;
    text: string;
  };
  formulaLine?: {
    label: string;
    text: string;
  };
  followUp?: string;
  wavyTerms: WavyTermEntry[];
  sourceLabel: string;
}

const KNOWN_TERMS: Record<string, string> = {
  chloroplasts: 'Tiny green food kitchens inside plant leaf cells where photosynthesis takes place.',
  chlorophyll: 'Green pigment inside chloroplasts that traps sunlight like a tiny solar panel.',
  glucose: 'Energy-rich sugar (C₆H₁₂O₆) produced by plants during photosynthesis.',
  photosynthesis: 'Process by which plants convert sunlight, water, and CO₂ into glucose and oxygen.',
  amylase: 'Enzyme in saliva that breaks starch down into simpler sugars at neutral pH.',
  pepsin: 'Protein-digesting enzyme active in the acidic stomach environment.',
  kapillaren: 'Microscopic thin-walled blood vessels where gas and nutrient exchange happens.',
  hämoglobin: 'Iron-rich protein in red blood cells that transports oxygen.',
  rechenweg: 'Full written step-by-step calculation required to secure partial credit.',
  antwortsatz: 'Complete concluding sentence stating the final value, unit, and context.',
  folgefehler: 'Follow-through credit when a valid method uses an earlier miscalculated value.',
  fachbegriff: 'Exact subject terminology expected by German Gymnasium grading rubrics.',
  federkonstante: 'Spring stiffness constant D = F / s, measured in N/m or N/cm.',
  flaschenzug: 'Pulley system reducing pulling force proportionally to supporting rope strands n.',
};

function dedupeTerms(entries: WavyTermEntry[], max?: number): WavyTermEntry[] {
  const seen = new Set<string>();
  const out: WavyTermEntry[] = [];
  for (const entry of entries) {
    const clean = entry.term.trim();
    const key = clean.toLowerCase();
    if (!clean || clean.length < 3 || seen.has(key)) continue;
    seen.add(key);
    out.push({ term: clean, definition: entry.definition });
  }
  return max === undefined ? out : out.slice(0, max);
}

function collectSubjectTerms(subject: SubjectHub): WavyTermEntry[] {
  const entries: WavyTermEntry[] = [];

  for (const card of subject.flashcards.slice(0, 16)) {
    const def = card.backEn || card.backDe;
    for (const raw of card.fachbegriffe.slice(0, 4)) {
      const cleaned = raw.replace(/\([^)]*\)/g, '').trim();
      if (cleaned.length >= 4 && cleaned.length <= 28) {
        entries.push({ term: cleaned, definition: def.slice(0, 180) });
      }
    }
  }

  for (const [term, definition] of Object.entries(KNOWN_TERMS)) {
    entries.push({ term, definition });
  }

  return dedupeTerms(entries);
}

export function formatStructuredTutorReply(params: {
  question: string;
  rawReply: string;
  subject: SubjectHub;
  citations: string[];
  engine: 'gemini' | 'local';
  languageMode?: 'en_de' | 'de_only';
}): StructuredTutorReply {
  const { question, rawReply, subject, citations, engine, languageMode } = params;
  const isDe = languageMode === 'de_only';
  const qLower = question.toLowerCase();
  const sourceLabel = citations[0]
    ? citations[0].replace(/^\[|\]$/g, '')
    : subject.sources[0]?.shortCitation || `${subject.name} Notes`;

  // Photosynthesis showcase ONLY when biology is active and the question asks for it
  if (
    engine === 'local' &&
    shouldRenderPhotosynthesisCard(question, subject.id, subject.germanName)
  ) {
    if (isDe) {
      return {
        intro:
          'Bei der Photosynthese wandeln Pflanzen Sonnenlicht in gespeicherte chemische Energie um. Sie findet in den Chloroplasten statt und nutzt Wasser sowie Kohlenstoffdioxid.',
        keyDefinition: {
          title: 'Merksatz',
          body: 'Pflanzenzellen nutzen Lichtenergie, um Wasser (H₂O) und CO₂ in Glukose (Traubenzucker) umzuwandeln und Sauerstoff (O₂) freizusetzen.',
        },
        wordEquation: {
          label: 'Wortgleichung',
          text: 'Kohlenstoffdioxid + Wasser + Lichtenergie → Glukose + Sauerstoff',
        },
        formulaLine: {
          label: 'Reaktionsgleichung',
          text: '6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂',
        },
        followUp:
          'Zuerst fängt das grüne Chlorophyll das Sonnenlicht wie ein kleines Solarpanel ein. Danach verbindet sich Wasser aus den Wurzeln mit CO₂ aus der Luft zu Glukose.',
        wavyTerms: [
          {
            term: 'Chloroplasten',
            definition: 'Grüne Zellorganellen in Pflanzenblättern, in denen die Photosynthese abläuft.',
          },
          {
            term: 'Chlorophyll',
            definition: 'Grüner Blattfarbstoff in den Chloroplasten, der Lichtenergie aufnimmt.',
          },
          {
            term: 'Glukose',
            definition: 'Energiereicher Traubenzucker (C₆H₁₂O₆), den Pflanzen bei der Photosynthese bilden.',
          },
        ],
        sourceLabel: `${subject.germanName}-Notizen`,
      };
    }

    return {
      intro:
        'Photosynthesis is how plants turn sunlight into stored energy. It takes place inside chloroplasts and uses water plus carbon dioxide.',
      keyDefinition: {
        title: 'Key Definition',
        body: 'Cells use sunlight to convert water and CO₂ into glucose (plant food) and release fresh oxygen.',
      },
      wordEquation: {
        label: 'Overall reaction',
        text: 'carbon dioxide + water + sunlight → glucose + oxygen',
      },
      formulaLine: {
        label: 'Chemical formula',
        text: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂',
      },
      followUp:
        'First, green chlorophyll traps sunlight like a tiny solar panel. Next, water from the roots combines with air to build glucose.',
      wavyTerms: [
        { term: 'chloroplasts', definition: KNOWN_TERMS.chloroplasts },
        { term: 'chlorophyll', definition: KNOWN_TERMS.chlorophyll },
        { term: 'glucose', definition: KNOWN_TERMS.glucose },
      ],
      sourceLabel: `${subject.name} Notes`,
    };
  }

  // General structured reply for live Gemini responses and all other subject queries
  const cleanedLines = rawReply
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const matchedCard = subject.flashcards.find(
    (c) =>
      qLower.includes(c.topicLabel.toLowerCase().slice(0, 6)) ||
      c.fachbegriffe.some((f) => qLower.includes(f.toLowerCase().slice(0, 5)))
  );
  // Never fall back to flashcards[0] (often a graded Protokoll) when nothing matched

  const firstSourcePage = subject.sources[0]?.pages[0];
  const primaryFormula = firstSourcePage?.formulas?.[0];
  const secondaryFormula = firstSourcePage?.formulas?.[1];

  const intro = cleanedLines[0] || rawReply.trim() || `Here is a grounded note from your ${subject.name} unit (${subject.unitName}).`;
  const keyBody =
    cleanedLines.length >= 2
      ? cleanedLines.slice(1, 3).join(' ')
      : matchedCard?.backEn || matchedCard?.backDe || firstSourcePage?.excerptEn || rawReply;

  const followUp =
    cleanedLines.length >= 4
      ? cleanedLines.slice(3).join(' ')
      : `Exam reminder: tie your answer to exact class terms from ${sourceLabel} and write one complete closing sentence.`;

  const isPhysicsOrMath = subject.id === 'physics' || subject.id === 'math';
  const wordEquation = primaryFormula
    ? {
        label: isPhysicsOrMath ? 'Core relationship' : 'Key rule',
        text: primaryFormula,
      }
    : undefined;
  const formulaLine = secondaryFormula
    ? {
        label: isPhysicsOrMath ? 'Formula check' : 'Quick structure',
        text: secondaryFormula,
      }
    : undefined;

  const candidateTerms = collectSubjectTerms(subject);
  const fullTextLower = `${intro} ${keyBody} ${followUp}`.toLowerCase();
  const matchedTerms = candidateTerms.filter((entry) =>
    fullTextLower.includes(entry.term.toLowerCase())
  );

  return {
    intro,
    keyDefinition: {
      title: 'Key Definition',
      body: keyBody.slice(0, 320),
    },
    wordEquation,
    formulaLine,
    followUp,
    wavyTerms: matchedTerms.slice(0, 4),
    sourceLabel,
  };
}
