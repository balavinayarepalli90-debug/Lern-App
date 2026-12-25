/**
 * Zeno Study Pals — Single source of truth for Milo & Sora.
 * Follows Milo_and_Sora_Character_Bible_and_Behavior_Spec.pdf (v1.0).
 */

export type StudyPalId = 'milo' | 'sora';

export type StudyPalPose =
  | 'waving'
  | 'thinking'
  | 'whiteboard'
  | 'celebrating'
  | 'grading'
  | 'reading'
  | 'peeking';

export type StudyPalLang = 'en' | 'de';

export type StudyPalCopyContext =
  | 'greeting'
  | 'hint'
  | 'encouragement'
  | 'quizWin'
  | 'mistake'
  | 'break'
  | 'emptyState'
  | 'gradeStrong'
  | 'gradeDeveloping'
  | 'gradeReview'
  | 'whiteboard'
  | 'reading'
  | 'loading';

export const STUDY_PAL_STORAGE_KEY = 'zeno.studyPal';
export const STUDY_PAL_CHANGE_EVENT = 'zeno:studyPalChange';

export const STUDY_PAL_META: Record<
  StudyPalId,
  {
    id: StudyPalId;
    name: string;
    trait: Record<StudyPalLang, string>;
    summary: Record<StudyPalLang, string>;
    accessoryLabel: Record<StudyPalLang, string>;
  }
> = {
  milo: {
    id: 'milo',
    name: 'Milo',
    trait: {
      en: 'Practical & dry-warm',
      de: 'Praktisch & ruhig-warm',
    },
    summary: {
      en: 'Grounded, tidy, and quietly encouraging. Notices the concrete next step.',
      de: 'Geerdet, aufgeräumt und ruhig ermutigend. Sieht den nächsten klaren Schritt.',
    },
    accessoryLabel: {
      en: 'Tilted Sunlit Coral beanie',
      de: 'Schräge Mütze in Sonnenkoralle',
    },
  },
  sora: {
    id: 'sora',
    name: 'Sora',
    trait: {
      en: 'Gentle & curious',
      de: 'Sanft & neugierig',
    },
    summary: {
      en: 'Observant, reassuring, and lightly inquisitive. Breaks big questions into small steps.',
      de: 'Aufmerksam, beruhigend und sanft neugierig. Teilt große Fragen in kleine Schritte.',
    },
    accessoryLabel: {
      en: 'Folded-ribbon bow & lashes',
      de: 'Gefaltete Schleife & feine Wimpern',
    },
  },
};

export const STUDY_PAL_COPY: Record<
  StudyPalId,
  Record<StudyPalCopyContext, Record<StudyPalLang, string>>
> = {
  milo: {
    greeting: {
      en: 'Ready when you are.',
      de: 'Bereit, wenn du es bist.',
    },
    hint: {
      en: 'Look at the units first.',
      de: 'Schau zuerst auf die Einheiten.',
    },
    encouragement: {
      en: 'Steady pace. One step at a time.',
      de: 'Ruhiges Tempo. Schritt für Schritt.',
    },
    quizWin: {
      en: 'Clean solve. Next one?',
      de: 'Sauber gelöst. Nächste?',
    },
    mistake: {
      en: 'Close. Check the sign on line two.',
      de: 'Knapp. Prüf das Vorzeichen in Zeile zwei.',
    },
    break: {
      en: 'Water break? Your desk can wait.',
      de: 'Kurz trinken? Der Tisch wartet.',
    },
    emptyState: {
      en: 'All caught up for today.',
      de: 'Für heute alles erledigt.',
    },
    gradeStrong: {
      en: 'Solid reasoning throughout.',
      de: 'Durchgehend stark begründet.',
    },
    gradeDeveloping: {
      en: 'Good base. Two spots to tighten.',
      de: 'Gute Basis. Zwei Stellen schärfen.',
    },
    gradeReview: {
      en: 'Good diagnostic. Pick one gap.',
      de: 'Guter Check. Eine Lücke aussuchen.',
    },
    whiteboard: {
      en: 'Sketch one step at a time.',
      de: 'Skizziere Schritt für Schritt.',
    },
    reading: {
      en: 'Quiet reading mode.',
      de: 'Ruhiger Lesemodus.',
    },
    loading: {
      en: 'Working through this now.',
      de: 'Ich gehe das kurz durch.',
    },
  },
  sora: {
    greeting: {
      en: 'Good to see you. Start small?',
      de: 'Schön, dich zu sehen. Klein anfangen?',
    },
    hint: {
      en: 'What if we isolate x first?',
      de: 'Was, wenn wir erst x freistellen?',
    },
    encouragement: {
      en: 'You are finding the rhythm.',
      de: 'Du kommst gut in den Rhythmus.',
    },
    quizWin: {
      en: 'Nice catch. That clicked fast.',
      de: 'Gut erkannt. Das saß schnell.',
    },
    mistake: {
      en: 'Not quite. Want a smaller hint?',
      de: 'Noch nicht ganz. Kleiner Tipp?',
    },
    break: {
      en: 'Stretch for two minutes.',
      de: 'Streck dich kurz zwei Minuten.',
    },
    emptyState: {
      en: 'Nothing queued. Quiet win.',
      de: 'Nichts offen. Ruhiger Erfolg.',
    },
    gradeStrong: {
      en: 'Very clear work from start to finish.',
      de: 'Sehr klar von Anfang bis Ende.',
    },
    gradeDeveloping: {
      en: 'Mostly there. Let us review one step.',
      de: 'Fast da. Ein Schritt lohnt sich nochmal.',
    },
    gradeReview: {
      en: 'Now we know where to start calmly.',
      de: 'Jetzt wissen wir, wo wir ruhig ansetzen.',
    },
    whiteboard: {
      en: 'One step per line works well.',
      de: 'Ein Schritt pro Zeile hilft.',
    },
    reading: {
      en: 'Take your time reading.',
      de: 'Lies in Ruhe weiter.',
    },
    loading: {
      en: 'Checking the details calmly.',
      de: 'Ich schaue mir das ruhig an.',
    },
  },
};

export function getStudyPalLine(
  pal: StudyPalId,
  lang: StudyPalLang,
  context: StudyPalCopyContext
): string {
  return STUDY_PAL_COPY[pal][context][lang];
}

export function getStudyPalGradeLine(
  pal: StudyPalId,
  lang: StudyPalLang,
  percent: number
): string {
  if (percent >= 85) return getStudyPalLine(pal, lang, 'gradeStrong');
  if (percent >= 55) return getStudyPalLine(pal, lang, 'gradeDeveloping');
  return getStudyPalLine(pal, lang, 'gradeReview');
}

export function readStoredStudyPal(): StudyPalId {
  try {
    return localStorage.getItem(STUDY_PAL_STORAGE_KEY) === 'sora' ? 'sora' : 'milo';
  } catch {
    return 'milo';
  }
}

export function persistStudyPal(pal: StudyPalId): void {
  try {
    localStorage.setItem(STUDY_PAL_STORAGE_KEY, pal);
  } catch {
    /* private mode / quota */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STUDY_PAL_CHANGE_EVENT, { detail: { pal } }));
  }
}

export interface ResolvedPalAsset {
  src: string | null;
  kind: 'gif' | 'png' | 'svg';
  isFallbackPose: boolean;
}

const MILO_GIFS: Partial<Record<StudyPalPose, string>> = {
  peeking: '/assets/study-pals/milo/milo_peeking.gif',
  reading: '/assets/study-pals/milo/milo_reading.gif',
};

const MILO_PNGS: Record<StudyPalPose, string> = {
  waving: '/assets/study-pals/milo/Milo_01_Waving.png',
  thinking: '/assets/study-pals/milo/Milo_02_Thinking.png',
  whiteboard: '/assets/study-pals/milo/Milo_03_Whiteboard.png',
  celebrating: '/assets/study-pals/milo/Milo_04_Celebrating.png',
  grading: '/assets/study-pals/milo/Milo_05_Grading.png',
  reading: '/assets/study-pals/milo/Milo_06_Reading.png',
  peeking: '/assets/study-pals/milo/Milo_07_Peeking.png',
};

const SORA_GIFS: Partial<Record<StudyPalPose, string>> = {
  peeking: '/assets/study-pals/sora/sora_peeking.gif',
  reading: '/assets/study-pals/sora/sora_reading.gif',
};

const SORA_PNGS: Partial<Record<StudyPalPose, string>> = {
  reading: '/assets/study-pals/sora/Sora_06_Reading.png',
  peeking: '/assets/study-pals/sora/Sora_07_Peeking.png',
};

/**
 * Deterministic 4-step fallback chain per Character Bible Section 04:
 * 1. Looping GIF (if motion allowed & uploaded)
 * 2. Static PNG (if reduced motion or no GIF)
 * 3. Nearest Pose PNG (for pending Sora poses per Bible p.8-9)
 * 4. Inline SVG (for waving/celebrating pending Sora poses or error fallback)
 */
export function resolveStudyPalAsset(
  pal: StudyPalId,
  pose: StudyPalPose,
  reducedMotion: boolean
): ResolvedPalAsset {
  if (pal === 'milo') {
    if (!reducedMotion && MILO_GIFS[pose]) {
      return { src: MILO_GIFS[pose]!, kind: 'gif', isFallbackPose: false };
    }
    return { src: MILO_PNGS[pose], kind: 'png', isFallbackPose: false };
  }

  // Sora
  if (!reducedMotion && SORA_GIFS[pose]) {
    return { src: SORA_GIFS[pose]!, kind: 'gif', isFallbackPose: false };
  }
  if (SORA_PNGS[pose]) {
    return { src: SORA_PNGS[pose]!, kind: 'png', isFallbackPose: false };
  }
  // Pending Sora poses fallback per Character Bible pages 8-9:
  // Sora_01_Waving -> Inline SVG wave silhouette
  // Sora_04_Celebrating -> Inline SVG + Warm Spark ring
  // Sora_02_Thinking / Sora_05_Grading -> Sora_06_Reading.png
  // Sora_03_Whiteboard -> Sora_07_Peeking.png
  if (pose === 'thinking' || pose === 'grading') {
    return { src: SORA_PNGS.reading!, kind: 'png', isFallbackPose: true };
  }
  if (pose === 'whiteboard') {
    return { src: SORA_PNGS.peeking!, kind: 'png', isFallbackPose: true };
  }
  return { src: null, kind: 'svg', isFallbackPose: true };
}
