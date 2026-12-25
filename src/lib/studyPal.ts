/**
 * Zeno Study Pals: single source of truth for Milo & Sora.
 * Follows Milo_and_Sora_Character_Bible_and_Behavior_Spec.pdf (v1.0).
 * Transparent, watermark-free inline SVG parity across all 7 poses for Light & Dark Mode.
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
export const STUDY_PAL_CALM_KEY = 'zeno.studyPalCalmMode';
export const STUDY_PAL_CALM_CHANGE_EVENT = 'zeno:studyPalCalmModeChange';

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

export interface HomeNudgeInput {
  upcomingTest?: { title: string; daysUntil: number } | null;
  dueCards?: number;
}

/**
 * Concrete 1-line cramming nudge for Home: prioritizes next upcoming test,
 * then due flashcards, then Character Bible baseline greeting.
 */
export function getHomeStudyNudge(
  pal: StudyPalId,
  lang: StudyPalLang,
  input: HomeNudgeInput = {}
): string {
  const { upcomingTest, dueCards = 0 } = input;
  if (upcomingTest && upcomingTest.title.trim()) {
    const label = upcomingTest.title.trim();
    const d = Math.max(0, Math.round(upcomingTest.daysUntil));
    if (d === 0) {
      return lang === 'de' ? `${label} heute. Ruhig starten.` : `${label} today. Start calm.`;
    }
    if (d === 1) {
      return lang === 'de' ? `${label} morgen. Kurz wiederholen?` : `${label} tomorrow. Quick review?`;
    }
    return lang === 'de' ? `${label} in ${d} Tagen.` : `${label} in ${d} days.`;
  }
  if (dueCards > 0) {
    if (lang === 'de') {
      return dueCards === 1 ? '1 Karte fällig.' : `${dueCards} Karten fällig.`;
    }
    return dueCards === 1 ? '1 card due.' : `${dueCards} cards due.`;
  }
  return getStudyPalLine(pal, lang, 'greeting');
}

export function getQuizStreakNudge(
  pal: StudyPalId,
  lang: StudyPalLang,
  streak: number
): string {
  if (streak >= 2) {
    return lang === 'de'
      ? `${streak} in Folge. Ruhig weiter.`
      : `${streak} in a row. Steady pace.`;
  }
  return getStudyPalLine(pal, lang, 'quizWin');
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

export function readStoredCalmMode(): boolean {
  try {
    return localStorage.getItem(STUDY_PAL_CALM_KEY) === 'true';
  } catch {
    return false;
  }
}

export function persistCalmMode(calm: boolean): void {
  try {
    localStorage.setItem(STUDY_PAL_CALM_KEY, calm ? 'true' : 'false');
  } catch {
    /* private mode / quota */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STUDY_PAL_CALM_CHANGE_EVENT, { detail: { calm } }));
  }
}

export interface ResolvedPalAsset {
  src: string | null;
  kind: 'svg';
  isFallbackPose: boolean;
}

/**
 * Watermark-free, transparent inline SVG parity across all 7 poses for both Milo and Sora.
 * Avoids raster PNGs with opaque cream square backgrounds or corner watermarks.
 */
export function resolveStudyPalAsset(
  _pal: StudyPalId,
  _pose: StudyPalPose,
  _reducedMotion: boolean
): ResolvedPalAsset {
  return { src: null, kind: 'svg', isFallbackPose: false };
}
