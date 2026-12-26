import { landingT, type LandingLang } from '../i18n/landingDict';

export type TutorTopicId = 'bio' | 'physics' | 'french';
export type TutorMode = 'socratic' | 'quick';
export type PoseId = 'idle' | 'thinking' | 'nailed' | 'hint';
export type PenId = 'charcoal' | 'coral' | 'highlighter';

export const POSE_ASSETS: Record<
  PoseId,
  { src: string; label: string; anim: string }
> = {
  idle: { src: '/assets/zeno/zeno-pose-idle.webp', label: 'idle', anim: 'anim-idle' },
  thinking: { src: '/assets/zeno/zeno-pose-thinking.webp', label: 'thinking', anim: 'anim-thinking' },
  nailed: { src: '/assets/zeno/zeno-pose-nailed.webp', label: 'nailed', anim: 'anim-nailed' },
  hint: { src: '/assets/zeno/zeno-pose-hint.webp', label: 'hint', anim: 'anim-hint' },
};

const POSE_BADGE_KEYS = {
  idle: 'poseBadgeIdle',
  thinking: 'poseBadgeThinking',
  nailed: 'poseBadgeNailed',
  hint: 'poseBadgeHint',
} as const;

export function poseBadgeLabel(lang: LandingLang, pose: PoseId): string {
  return landingT(lang, POSE_BADGE_KEYS[pose]);
}

export const POSE_COPY: Record<
  LandingLang,
  Record<PoseId, { title: string; copy: string; badge: string }>
> = {
  en: {
    idle: {
      title: 'Calm and ready',
      copy: 'Waiting quietly beside your open desk. Type a question whenever you want a second pair of eyes.',
      badge: 'IDLE',
    },
    thinking: {
      title: 'Reading carefully',
      copy: 'Checking your saved notes first, then matching the right page from your study encyclopedia.',
      badge: 'THINKING',
    },
    nailed: {
      title: 'Clean finish',
      copy: 'A calm nod when your answer clicks into place. Ready for the next concept whenever you are.',
      badge: 'NAILED IT',
    },
    hint: {
      title: 'One clear nudge',
      copy: 'Points straight toward the rule or pattern you need, without giving away the whole answer too early.',
      badge: 'HINT',
    },
  },
  de: {
    idle: {
      title: 'Ruhig und bereit',
      copy: 'Wartet ruhig neben deinem offenen Tisch. Tippe jederzeit eine Frage ein.',
      badge: 'BEREIT',
    },
    thinking: {
      title: 'Liest aufmerksam',
      copy: 'Prüft zuerst deine Notizen und sucht die passende Seite in deinem Lexikon.',
      badge: 'NACHDENKEN',
    },
    nailed: {
      title: 'Sauberer Abschluss',
      copy: 'Ein ruhiges Nicken, wenn die Antwort passt. Bereit für das nächste Thema.',
      badge: 'GESCHAFFT',
    },
    hint: {
      title: 'Ein klarer Hinweis',
      copy: 'Zeigt auf die Regel, die du brauchst, ohne die ganze Lösung zu verraten.',
      badge: 'HINWEIS',
    },
  },
};

export const TOPICS: Record<
  TutorTopicId,
  {
    subject: Record<LandingLang, string>;
    book: Record<LandingLang, string>;
    pose: PoseId;
    poseBadge: Record<LandingLang, string>;
    poseNote: Record<LandingLang, string>;
    socratic: Record<LandingLang, string>;
    quick: Record<LandingLang, string>;
  }
> = {
  bio: {
    subject: { en: 'Biology · Auto-detected', de: 'Biologie · Auto-erkannt' },
    book: { en: 'Biology preview (illustrative)', de: 'Biologie-Vorschau (Beispiel)' },
    pose: 'hint',
    poseBadge: { en: 'Hint Pose', de: 'Hinweis-Pose' },
    poseNote: {
      en: 'Leading with the key concept before asking your next check question.',
      de: 'Startet mit dem Kernkonzept, bevor die nächste Kontrollfrage kommt.',
    },
    socratic: {
      en: "<strong>Let's trace it step by step:</strong><ol><li>Plants absorb light energy through chlorophyll in their leaves.</li><li>Water from the roots and carbon dioxide from the air combine inside chloroplasts.</li><li>What useful sugar do they produce, and which gas is released?</li></ol>",
      de: '<strong>Schritt für Schritt:</strong><ol><li>Pflanzen nehmen Lichtenergie über Chlorophyll in den Blättern auf.</li><li>Wasser und CO2 verbinden sich in Chloroplasten.</li><li>Welchen Zucker und welches Gas entstehen?</li></ol>',
    },
    quick: {
      en: '<strong>Photosynthesis</strong> converts sunlight, water, and carbon dioxide into glucose and oxygen: <code>6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂</code>.',
      de: '<strong>Fotosynthese</strong> wandelt Licht, Wasser und CO2 in Glukose und Sauerstoff um.',
    },
  },
  physics: {
    subject: { en: 'Physics · Auto-detected', de: 'Physik · Auto-erkannt' },
    book: { en: 'Physics preview (illustrative)', de: 'Physik-Vorschau (Beispiel)' },
    pose: 'thinking',
    poseBadge: { en: 'Thinking Pose', de: 'Denk-Pose' },
    poseNote: {
      en: 'Checking the formula triangle and matching units before showing the shortcut.',
      de: 'Prüft die Formeldreieck-Logik und Einheiten vor der Abkürzung.',
    },
    socratic: {
      en: "<strong>Start with the relationship:</strong><ol><li>Voltage (V) pushes current (I) through resistance (R).</li><li>If resistance doubles while voltage stays the same, what happens to current?</li><li>Rearrange <code>V = I × R</code> to solve for your missing value.</li></ol>",
      de: '<strong>Start mit der Beziehung:</strong><ol><li>Spannung (U) treibt Strom (I) durch Widerstand (R).</li><li>Was passiert mit I, wenn R verdoppelt wird?</li><li>Stelle <code>U = R · I</code> nach der gesuchten Größe um.</li></ol>',
    },
    quick: {
      en: "<strong>Ohm's Law:</strong> <code>V = I × R</code>, where V is voltage (volts), I is current (amps), and R is resistance (ohms).",
      de: '<strong>Ohmsches Gesetz:</strong> <code>U = R · I</code> (U in Volt, I in Ampere, R in Ohm).',
    },
  },
  french: {
    subject: { en: 'French · Auto-detected', de: 'Französisch · Auto-erkannt' },
    book: { en: 'French preview (illustrative)', de: 'Französisch-Vorschau (Beispiel)' },
    pose: 'nailed',
    poseBadge: { en: 'Nailed It Pose', de: 'Geschafft-Pose' },
    poseNote: {
      en: 'Spotted the auxiliary verb pattern cleanly. Ready to try a sentence.',
      de: 'Das Hilfsverb-Muster ist klar. Bereit für einen eigenen Satz.',
    },
    socratic: {
      en: '<strong>Build the past tense in two moves:</strong><ol><li>Pick the helper verb in present tense: usually <code>avoir</code>, or <code>être</code> for motion verbs.</li><li>Add the past participle.</li><li>Example: try putting <em>parler</em> into the <em>je</em> form.</li></ol>',
      de: '<strong>Passé composé in zwei Schritten:</strong><ol><li>Hilfsverb <code>avoir</code> oder <code>être</code> im Präsens wählen.</li><li>Partizip Perfekt anhängen.</li><li>Beispiel: <em>Je parle</em> → <em>J\'ai parlé</em>.</li></ol>',
    },
    quick: {
      en: '<strong>Passé composé:</strong> <code>subject + avoir/être + past participle</code>. Example: <em>J\'ai parlé</em> (I spoke) or <em>Je suis allé(e)</em> (I went).',
      de: '<strong>Passé composé:</strong> <code>Subjekt + avoir/être + Partizip Perfekt</code>. Beispiel: <em>J\'ai parlé</em>.',
    },
  },
};

export const TUTOR_CHIPS = [
  'Explain Photosynthesis',
  "Ohm's Law formula",
  'Passé composé rules',
];

export function detectTopic(text: string): TutorTopicId {
  const q = text.toLowerCase();
  if (q.includes('ohm') || q.includes('volt') || q.includes('circuit') || q.includes('phys')) return 'physics';
  if (q.includes('pass') || q.includes('french') || q.includes('compos') || q.includes('verb')) return 'french';
  return 'bio';
}

export function answerHeroQuery(
  raw: string,
  lang: LandingLang,
): { subject: string; answer: string } | null {
  const q = raw.trim();
  if (!q) return null;
  const low = q.toLowerCase();
  const isDe = lang === 'de';
  let subj = isDe ? 'Allgemein' : 'General';
  let ans = isDe
    ? 'Zeno hat deine Frage erkannt. In der App durchsucht es zuerst deine Notizen und PDFs und erklärt es Schritt für Schritt.'
    : 'Zeno picked up your question. Inside the app, it checks your notes and PDFs first and walks through it step by step.';

  if (/ohm|volt|strom|circuit|phys|kraft/.test(low)) {
    subj = isDe ? 'Physik · #page=88' : 'Physics · #page=88';
    ans = isDe
      ? 'Ohmsches Gesetz: U = R · I. Stell nach I = U / R um und rechne mA vorher in A um.'
      : "Ohm's Law: U = R · I. Rearrange to I = U / R and convert mA to A before dividing.";
  } else if (/photo|foto|cell|zelle|bio|pflanze/.test(low)) {
    subj = isDe ? 'Biologie · #page=42' : 'Biology · #page=42';
    ans = isDe
      ? 'Pflanzen wandeln Licht, Wasser und CO2 in Glukose und Sauerstoff um. Der wichtigste Ort ist der Chloroplast.'
      : 'Plants convert light, water, and CO2 into glucose and oxygen inside chloroplasts.';
  } else if (/math|mathe|equation|gleichung|bruch|linear|quad/.test(low)) {
    subj = isDe ? 'Mathe · #page=104' : 'Math · #page=104';
    ans = isDe
      ? 'Forme Schritt für Schritt um: zuerst Klammern lösen, dann gleiche Terme zusammenfassen und nach x auflösen.'
      : 'Solve step by step: clear fractions or brackets first, combine like terms, then isolate x.';
  } else if (/pass|être|avoir|franz|french/.test(low)) {
    subj = isDe ? 'Französisch · #page=19' : 'French · #page=19';
    ans = isDe
      ? 'Passé composé = avoir/être im Präsens + Partizip Perfekt. Bewegungsverben wie aller nehmen être.'
      : 'Passé composé = present tense of avoir/être + past participle. Motion verbs like aller take être.';
  } else if (/deutsch|german|erörterung|gedicht|aufsatz/.test(low)) {
    subj = isDe ? 'Deutsch · #page=12' : 'German · #page=12';
    ans = isDe
      ? 'Gliedere sauber in Einleitung, These, Argument mit Beleg, Gegenargument und klares Fazit.'
      : 'Structure clearly: short intro, thesis, evidence-backed arguments, counterargument, and crisp conclusion.';
  }

  return { subject: subj, answer: ans };
}

export const MINI_FOLDER_COLORS = ['#F06449', '#4A6FA5', '#3B7D6D', '#F4B942', '#6B655F'];

export const UNLOCK_CHIPS: { min: number; label: Record<LandingLang, string> }[] = [
  { min: 1, label: { en: 'Whiteboard', de: 'Whiteboard' } },
  { min: 3, label: { en: 'Quizzes', de: 'Tests' } },
  { min: 5, label: { en: 'Study Plan', de: 'Lernplan' } },
  { min: 7, label: { en: 'Spickzettel', de: 'Spickzettel' } },
  { min: 8, label: { en: 'Probe-LEK', de: 'Probe-LEK' } },
  { min: 9, label: { en: 'Teacher DNA', de: 'Teacher DNA' } },
];

export const SWATCHES = [
  { hex: '#FFF8F0', name: 'Butter Cream' },
  { hex: '#292524', name: 'Warm Charcoal' },
  { hex: '#F06449', name: 'Sunlit Coral' },
  { hex: '#F4B942', name: 'Warm Spark' },
  { hex: '#FFFFFF', name: 'Card Surface' },
  { hex: '#F7EFE4', name: 'Subtle Linen' },
  { hex: '#6B655F', name: 'Muted Stone' },
  { hex: '#EAE2D8', name: 'Hairline Sand' },
];

export const PEN_STYLES: Record<PenId, { color: string; width: number; alpha: number }> = {
  charcoal: { color: '#292524', width: 3.2, alpha: 1 },
  coral: { color: '#F06449', width: 4, alpha: 1 },
  highlighter: { color: '#F4B942', width: 16, alpha: 0.36 },
};

export function whiteboardTopicCard(
  raw: string,
  lang: LandingLang,
): { title: string; bullets: string[] } {
  const lower = raw.toLowerCase();
  const defaultBullets =
    lang === 'de'
      ? [
          'Notiere zuerst die Hauptformel oder Regel.',
          'Skizziere Pfeile, wie die Teile zusammenhängen.',
          'Prüfe Einheiten oder Grenzfälle am Ende.',
        ]
      : [
          'Write down the main formula or rule first.',
          'Sketch arrows showing how the parts connect.',
          'Verify units or edge cases before finishing.',
        ];

  if (lower.includes('photo')) {
    return {
      title: lang === 'de' ? 'Fotosynthese' : 'Photosynthesis',
      bullets:
        lang === 'de'
          ? [
              'Eingaben: Licht, Wasser (H2O), Kohlendioxid (CO2).',
              'Läuft in Chloroplasten über Chlorophyll.',
              'Ausgaben: Glukose und Sauerstoff (O2).',
            ]
          : [
              'Inputs: sunlight, water (H2O), carbon dioxide (CO2).',
              'Runs inside leaf chloroplasts via chlorophyll.',
              'Outputs: glucose and oxygen (O2).',
            ],
    };
  }
  if (lower.includes('ohm') || lower.includes('circuit')) {
    return {
      title: lang === 'de' ? 'Ohmsches Gesetz' : "Ohm's Law",
      bullets:
        lang === 'de'
          ? ['U = R * I (Volt = Ohm * Ampere).', 'mA vor dem Teilen in A umrechnen.', 'Dreieck zeichnen: U oben, R und I unten.']
          : ['U = R * I (Volts = Ohms * Amps).', 'Convert mA to A before dividing.', 'Draw the triangle: U on top, R and I below.'],
    };
  }
  if (lower.includes('quad')) {
    return {
      title: lang === 'de' ? 'Quadratische Formel' : 'Quadratic Formula',
      bullets:
        lang === 'de'
          ? ['Normalform: ax^2 + bx + c = 0.', 'Diskriminante: D = b^2 - 4ac.', 'Zwei reelle Lösungen, wenn D > 0.']
          : ['Standard form: ax^2 + bx + c = 0.', 'Discriminant: D = b^2 - 4ac.', 'Two real roots when D > 0.'],
    };
  }
  return { title: raw, bullets: defaultBullets };
}