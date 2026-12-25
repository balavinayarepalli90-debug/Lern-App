export type EditorialLang = 'en' | 'de';

export interface EditorialCopy {
  navStory: string;
  navFeatures: string;
  navFaq: string;
  btnSignIn: string;
  btnGoogleAuth: string;
  sideNavLabel: string;
  sideNavHint: string;
  authOr: string;
  toastGoogleAuth: string;
  btnSignUp: string;
  btnOpenApp: string;
  labelName: string;
  toastSignUp: string;
  toastOpenApp: string;
  heroBadge: string;
  heroPre: string;
  heroCircled: string;
  heroLine2: string;
  heroLine3: string;
  heroSub: string;
  stickyNote: string;
  storyEyebrow: string;
  storyTitle: string;
  beat1Pill: string;
  beat2Pill: string;
  beat3Pill: string;
  beat1Num: string;
  beat1Title: string;
  beat1Desc: string;
  beat2Num: string;
  beat2Title: string;
  beat2Desc: string;
  beat3Num: string;
  beat3Title: string;
  beat3Desc: string;
  meterLabel: string;
  scrubReply1: string;
  scrubReply2: string;
  toolsEyebrow: string;
  toolsPre: string;
  toolsHighlight: string;
  toolsPost: string;
  card1Tag: string;
  card1Title: string;
  card1Desc: string;
  tutorUserQ: string;
  tutorReplyPre: string;
  tutorTermLabel: string;
  tutorReplyMid: string;
  tutorFormulaLabel: string;
  tutorReplyEnd: string;
  popoverForce: string;
  popoverMass: string;
  btnSaveFlash: string;
  btnPinNote: string;
  kcLabel: string;
  btnCopy: string;
  card2Tag: string;
  card2Title: string;
  card2Desc: string;
  boardMode: string;
  btnReplay: string;
  boardForceLabel: string;
  card3Tag: string;
  card3Title: string;
  card3Desc: string;
  probeB1: string;
  probeB2: string;
  probeB3: string;
  paperHeader: string;
  paperQ1: string;
  paperA1: string;
  paperQ2: string;
  val1Big: string;
  val1Sub: string;
  val2Big: string;
  val2Sub: string;
  val3Big: string;
  val3Sub: string;
  val4Sub: string;
  faqTitle: string;
  footerDesc: string;
  footerCol1: string;
  footerCol2: string;
  footerCol3: string;
  footerGuest: string;
  footerTheme: string;
  footerNote: string;
  legalImpressum: string;
  legalPrivacy: string;
  legalPrivacySettings: string;
  modalSubtitle: string;
  labelEmail: string;
  labelPw: string;
  toastCopied: string;
  toastFlash: string;
  toastPin: string;
  toastSignIn: string;
  toastMiloHi: string;
  toastSoraHi: string;
  authMissingFields: string;
  authWorking: string;
  ribbonCoral: string[];
  ribbonDark: string[];
  faqs: Array<[string, string]>;
  navPlans: string;
  plansEyebrow: string;
  plansPre: string;
  plansHighlight: string;
  plansDesc: string;
  priceComingSoon: string;
  plansPreviewLabel: string;
  plansTryBtn: string;
  plansNote: string;
  tiers: Array<{
    id: 'desk' | 'focus' | 'scholar' | 'class';
    name: string;
    badge: string;
    accent: 'paper' | 'coral' | 'spark' | 'sage';
    desc: string;
    bullets: string[];
    previewTitle: string;
    previewSummary: string;
    previewChips: string[];
  }>;
}

export const EDITORIAL_I18N: Record<EditorialLang, EditorialCopy> = {
  en: {
    navStory: 'How it works',
    navFeatures: 'Features',
    navFaq: 'Q&A',
    btnSignIn: 'Sign in',
    btnGoogleAuth: 'Sign in with Google',
    sideNavLabel: 'Menu',
    sideNavHint: 'Hover right edge',
    authOr: 'or',
    toastGoogleAuth: 'Connecting to Google Sign-In...',
    btnSignUp: 'Sign up',
    btnOpenApp: 'Open the App',
    labelName: 'Name',
    toastSignUp: 'Account created. Opening your Zeno desk.',
    toastOpenApp: 'Opening your Zeno workspace',
    heroBadge: 'For real school exams',
    heroPre: 'THE',
    heroCircled: 'CALM',
    heroLine2: 'WAY TO ACTUALLY',
    heroLine3: 'GET IT RIGHT.',
    heroSub:
      'Open tutor notes you can actually read, diagrams drawn stroke by stroke, and A4 Probe-LEKs with real red-ink margins.',
    stickyNote: 'No purple feeds. No streak panic. Just your next test.',
    storyEyebrow: 'Scroll to step through',
    storyTitle: 'How Zeno actually teaches.',
    beat1Pill: '01 Tutor',
    beat2Pill: '02 Board',
    beat3Pill: '03 Exam',
    beat1Num: 'Beat 01',
    beat1Title: 'Ask once, read clearly.',
    beat1Desc:
      'Open notebook replies with circled terms and folded Key Concept cards so your eyes never fight a wall of gray boxes.',
    beat2Num: 'Beat 02',
    beat2Title: 'Watch the sketch draw.',
    beat2Desc:
      'Keep scrolling to watch the pencil trace the block, coral force vector, and F = m · a stroke by stroke.',
    beat3Num: 'Beat 03',
    beat3Title: 'Test it on real paper.',
    beat3Desc:
      'Finish on an A4 Probe-LEK sheet with red-ink Korrekturrand ticks and a crisp point stamp when it counts.',
    meterLabel: 'Lesson progress',
    scrubReply1: 'More push means more acceleration. Keep an eye on ',
    scrubReply2: ' when opposite pulls cancel out.',
    toolsEyebrow: 'Try the pieces',
    toolsPre: 'Built like a',
    toolsHighlight: 'real desk,',
    toolsPost: 'not a feed.',
    card1Tag: 'Zeno Tutor',
    card1Title: 'Answers you actually want to read',
    card1Desc:
      'Tap underlined words for quick units, pin definitions straight to a Spickzettel, and copy serif formulas in one click.',
    tutorUserQ: "How does Newton's 2nd law work?",
    tutorReplyPre: 'Push harder and acceleration rises. Tap ',
    tutorTermLabel: 'net force',
    tutorReplyMid: ' or ',
    tutorFormulaLabel: 'mass',
    tutorReplyEnd: ' to check the units.',
    popoverForce:
      'Net force is the total push left after opposing forces cancel. Measured in Newtons (1 N = 1 kg·m/s²).',
    popoverMass:
      'Mass measures how strongly an object resists acceleration. Measured in kilograms (kg).',
    btnSaveFlash: 'Save to Flashcards',
    btnPinNote: 'Pin to Spickzettel',
    kcLabel: 'Key Concept',
    btnCopy: 'Copy',
    card2Tag: 'Live Whiteboard',
    card2Title: 'Stroke-by-stroke sketches',
    card2Desc:
      'Hit Replay to watch the coral pencil draw the whole physics diagram again.',
    boardMode: 'Physics sketch',
    btnReplay: 'Replay',
    boardForceLabel: 'Force F',
    card3Tag: 'Paper Probe-LEK',
    card3Title: 'Looks and prints like a real exam.',
    card3Desc:
      'No multiple-choice fluff. You write on hairline grid paper, keep a real Korrekturrand margin, and get a clean point stamp at the end.',
    probeB1: 'Stays crisp light paper when printing',
    probeB2: 'Red-ink ticks right next to each answer',
    probeB3: 'Distraction-free chrome during test mode',
    paperHeader: 'Probe-LEK · Physics',
    paperQ1: '1. State F = m · a in words.',
    paperA1: 'Force equals mass times acceleration.',
    paperQ2: '2. Compute F for m = 4 kg, a = 3 m/s².',
    val1Big: '10+ Subjects',
    val1Sub: 'Math, sciences, languages, history',
    val2Big: 'A4 Paper',
    val2Sub: 'Korrekturrand grid & clean print view',
    val3Big: 'Live Ink',
    val3Sub: 'Diagrams drawn step by step',
    val4Sub: 'One tap switches the whole desk',
    faqTitle: 'Q&A',
    footerDesc:
      'Calm study desk with Sunlit Coral warmth, real paper tests, and sketches drawn step by step.',
    footerCol1: 'Desk',
    footerCol2: 'Try it',
    footerCol3: 'Language',
    footerGuest: 'Open the App',
    footerTheme: 'Switch light / dark',
    footerNote: 'Built for calm exam prep in EN & DE',
    legalImpressum: 'Impressum',
    legalPrivacy: 'Privacy',
    legalPrivacySettings: 'Privacy settings',
    modalSubtitle: 'Sign in to sync your notes, or open the desk right away.',
    labelEmail: 'Email',
    labelPw: 'Password',
    toastCopied: 'Copied: F = m · a',
    toastFlash: 'Saved to Flashcards',
    toastPin: 'Pinned to Spickzettel',
    toastSignIn: 'Signed in. Opening your Zeno desk.',
    toastMiloHi: "Hi, I'm Milo!",
    toastSoraHi: "Hi, I'm Sora!",
    authMissingFields: 'Please enter both email and password.',
    authWorking: 'Working...',
    ribbonCoral: [
      'Mathematics',
      'Physics',
      'Biology',
      'Chemistry',
      'History',
      'English',
      'German',
      'French',
      'Geography',
    ],
    ribbonDark: [
      'Open Tutor Notes',
      'Stroke-by-Stroke Board',
      'A4 Probe-LEK',
      'Korrekturrand Ticks',
      'Zero Purple',
      'EN & DE',
      'Dark Mode',
    ],
    faqs: [
      [
        'How does Zeno Tutor explain?',
        'Answers sit directly on the open page with serif formulas and folded Key Concept cards. Tap underlined terms to inspect units or save them to flashcards.',
      ],
      [
        'Does the Whiteboard really draw live?',
        'Yes. It draws boxes, force arrows, labels, and equations step by step on a dot grid, and you can hit Replay anytime.',
      ],
      [
        'How does dark mode work when printing exams?',
        'Warm charcoal keeps late-night studying easy on your eyes, while every A4 Probe-LEK sheet still prints crisp on light paper.',
      ],
      [
        'Can I switch between English and German?',
        'Tap EN / DE in the side menu or footer to switch the entire page instantly, with no streaks or leaderboard clutter.',
      ],
    ],
    navPlans: 'Plans',
    plansEyebrow: 'Plans preview',
    plansPre: 'Simple',
    plansHighlight: 'tiers.',
    plansDesc:
      'A quiet look at how Zeno scales from a free study desk to school-safe classrooms. No checkout yet.',
    priceComingSoon: 'Price coming soon',
    plansPreviewLabel: 'Live tier preview',
    plansTryBtn: 'Try in Zeno',
    plansNote: 'All tiers are shown as a preview. Prices will appear here when billing launches.',
    tiers: [
      {
        id: 'desk',
        name: 'Desk',
        badge: 'Free starter',
        accent: 'paper',
        desc: 'Custom subject folders, local Notes & PDFs, basic AI chat, Calendar, Tests & Whiteboard.',
        bullets: [
          'Unlimited custom subject folders',
          'Local notes, PDFs & live Whiteboard',
          'Basic AI tutor & exam calendar',
        ],
        previewTitle: 'Desk: your free everyday study table',
        previewSummary:
          'Start immediately with local-first privacy, custom folders for every subject, open Tutor notes, and stroke-by-stroke Whiteboard sketches.',
        previewChips: ['Local Notes & PDFs', 'Basic AI Tutor', 'Live Whiteboard', 'Exam Calendar'],
      },
      {
        id: 'focus',
        name: 'Focus',
        badge: 'Most popular',
        accent: 'coral',
        desc: 'Unlimited uploads & silent AI database, Encyclopedia PDF page citations, A4 Spickzettel Studio, Grade & credit predictions.',
        bullets: [
          'Unlimited uploads & silent AI index',
          'Encyclopedia PDF #page=N citations',
          'A4 Spickzettel Studio & grade tracker',
        ],
        previewTitle: 'Focus: built for every weekly test',
        previewSummary:
          'Every uploaded worksheet and encyclopedia volume indexes silently so Zeno cites exact pages, builds printable A4 Spickzettel sheets, and tracks weighted grades.',
        previewChips: ['Unlimited Uploads', 'Encyclopedia #page=N', 'A4 Spickzettel Studio', 'Weighted Grade Forecast'],
      },
      {
        id: 'scholar',
        name: 'Scholar',
        badge: 'Exam prep',
        accent: 'spark',
        desc: 'Probe-LEK exam predictor & rubric grading, Teacher DNA patterns, unlimited multi-topic Whiteboard boards, priority tutor speed.',
        bullets: [
          'A4 Probe-LEK predictor & rubric grading',
          'Teacher DNA style calibration',
          'Multi-topic boards & priority tutor speed',
        ],
        previewTitle: 'Scholar: full exam calibration & A4 Probe-LEK',
        previewSummary:
          'Train on teacher-calibrated Probe-LEK sheets with red-ink Korrekturrand ticks, BE point stamps, unlimited Whiteboard boards, and faster AI responses.',
        previewChips: ['Probe-LEK Predictor', 'Teacher DNA', 'Unlimited Boards', 'Priority Tutor Speed'],
      },
      {
        id: 'class',
        name: 'Class',
        badge: 'School / Family',
        accent: 'sage',
        desc: 'Multi-student seats, shared subject folders, school-safe privacy controls (DSGVO Art. 8), teacher/parent overview.',
        bullets: [
          'Multi-student seats & shared folders',
          'DSGVO Art. 8 school-safe privacy',
          'Calm teacher & parent overview',
        ],
        previewTitle: 'Class: calm workspace for schools & families',
        previewSummary:
          'Share subject folders cleanly across a class or family with school-safe DSGVO Art. 8 privacy controls and a distraction-free progress overview.',
        previewChips: ['Multi-Student Seats', 'Shared Folders', 'DSGVO Art. 8 Safe', 'Teacher / Parent View'],
      },
    ],
  },
  de: {
    navStory: 'So geht es',
    navFeatures: 'Funktionen',
    navFaq: 'Q&A',
    btnSignIn: 'Anmelden',
    btnGoogleAuth: 'Mit Google anmelden',
    sideNavLabel: 'Menü',
    sideNavHint: 'Rechter Rand',
    authOr: 'oder',
    toastGoogleAuth: 'Verbindung zu Google Sign-In...',
    btnSignUp: 'Registrieren',
    btnOpenApp: 'App öffnen',
    labelName: 'Name',
    toastSignUp: 'Konto erstellt. Dein Zeno-Tisch wird geöffnet.',
    toastOpenApp: 'Zeno-Arbeitsbereich wird geöffnet',
    heroBadge: 'Für echte Klassenarbeiten',
    heroPre: '',
    heroCircled: 'RUHIGER',
    heroLine2: 'LERNEN. ENDLICH',
    heroLine3: 'VERSTEHEN.',
    heroSub:
      'Offene Tutor-Notizen, Schritt-für-Schritt-Skizzen und echte A4-Probe-LEKs mit rotem Korrekturrand.',
    stickyNote: 'Kein lila Feed. Kein Streak-Stress. Nur die nächste Arbeit.',
    storyEyebrow: 'Weiter scrollen',
    storyTitle: 'Wie Zeno wirklich erklärt.',
    beat1Pill: '01 Tutor',
    beat2Pill: '02 Tafel',
    beat3Pill: '03 Test',
    beat1Num: 'Schritt 01',
    beat1Title: 'Einmal fragen, klar lesen.',
    beat1Desc:
      'Offene Heftseiten mit eingekreisten Begriffen und gefalteten Merkkarten statt grauer Box-Wände.',
    beat2Num: 'Schritt 02',
    beat2Title: 'Live mitzeichnen lassen.',
    beat2Desc:
      'Scrolle weiter, damit der Stift Klotz, Kraftpfeil und F = m · a Strich für Strich zeichnet.',
    beat3Num: 'Schritt 03',
    beat3Title: 'Auf echtem Papier testen.',
    beat3Desc:
      'Beende das Thema auf einem A4-Bogen mit rotem Korrekturrand und sauberem Notenstempel.',
    meterLabel: 'Fortschritt',
    scrubReply1: 'Mehr Kraft bringt mehr Beschleunigung. Achte auf die ',
    scrubReply2: ', wenn Gegenkräfte wirken.',
    toolsEyebrow: 'Direkt testen',
    toolsPre: 'Wie ein',
    toolsHighlight: 'echter Tisch,',
    toolsPost: 'kein Feed.',
    card1Tag: 'Zeno Tutor',
    card1Title: 'Antworten, die man gern liest',
    card1Desc:
      'Tippe auf unterstrichene Wörter für Einheiten, pinne Merksätze auf den Spickzettel und kopiere Formeln sofort.',
    tutorUserQ: 'Wie funktioniert das 2. Newtonsche Gesetz?',
    tutorReplyPre: 'Mehr Kraft heißt mehr Beschleunigung. Tippe auf ',
    tutorTermLabel: 'Gesamtkraft',
    tutorReplyMid: ' oder ',
    tutorFormulaLabel: 'Masse',
    tutorReplyEnd: ' für die Einheiten.',
    popoverForce:
      'Die Gesamtkraft ist die verbleibende Kraft nach Ausgleich aller Gegenkräfte. Einheit: Newton (1 N = 1 kg·m/s²).',
    popoverMass:
      'Die Masse beschreibt, wie stark sich ein Körper einer Beschleunigung widersetzt. Einheit: Kilogramm (kg).',
    btnSaveFlash: 'In Karteikarten speichern',
    btnPinNote: 'Auf Spickzettel pinnen',
    kcLabel: 'Merksatz',
    btnCopy: 'Kopieren',
    card2Tag: 'Live Whiteboard',
    card2Title: 'Skizzen Strich für Strich',
    card2Desc:
      'Klicke auf Nochmal, damit der Stift die ganze Physik-Skizze erneut zeichnet.',
    boardMode: 'Physik-Skizze',
    btnReplay: 'Nochmal',
    boardForceLabel: 'Kraft F',
    card3Tag: 'Papier Probe-LEK',
    card3Title: 'Sieht aus und druckt wie echt.',
    card3Desc:
      'Kein Multiple-Choice-Kram. Du schreibst auf Kästchenpapier mit Korrekturrand und Punktestempel.',
    probeB1: 'Bleibt beim Ausdrucken klares helles Papier',
    probeB2: 'Rote Korrekturhaken direkt neben der Antwort',
    probeB3: 'Ruhige Ansicht ohne störende Leisten',
    paperHeader: 'Probe-LEK · Physik',
    paperQ1: '1. Formuliere F = m · a in Worten.',
    paperA1: 'Kraft ist gleich Masse mal Beschleunigung.',
    paperQ2: '2. Berechne F für m = 4 kg, a = 3 m/s².',
    val1Big: '10+ Fächer',
    val1Sub: 'Mathe, NaWi, Sprachen, Geschichte',
    val2Big: 'A4-Papier',
    val2Sub: 'Korrekturrand & saubere Druckansicht',
    val3Big: 'Live-Tinte',
    val3Sub: 'Skizzen Schritt für Schritt gezeichnet',
    val4Sub: 'Ein Tipp wechselt den ganzen Tisch',
    faqTitle: 'Q&A',
    footerDesc:
      'Ruhiger Lerntisch im Sunlit-Coral-Look mit echten Papier-Tests und Live-Skizzen.',
    footerCol1: 'Schreibtisch',
    footerCol2: 'Testen',
    footerCol3: 'Sprache',
    footerGuest: 'App öffnen',
    footerTheme: 'Hell / Dunkel wechseln',
    footerNote: 'Gemacht für ruhiges Lernen in DE & EN',
    legalImpressum: 'Impressum',
    legalPrivacy: 'Datenschutz',
    legalPrivacySettings: 'Datenschutz-Einstellungen',
    modalSubtitle: 'Melde dich an, um deine Notizen zu synchronisieren, oder öffne direkt den Tisch.',
    labelEmail: 'E-Mail',
    labelPw: 'Passwort',
    toastCopied: 'Kopiert: F = m · a',
    toastFlash: 'In Karteikarten gespeichert',
    toastPin: 'Auf Spickzettel gepinnt',
    toastSignIn: 'Angemeldet. Dein Zeno-Tisch wird geöffnet.',
    toastMiloHi: 'Hi, ich bin Milo!',
    toastSoraHi: 'Hi, ich bin Sora!',
    authMissingFields: 'Bitte gib E-Mail und Passwort ein.',
    authWorking: 'Wird geladen...',
    ribbonCoral: [
      'Mathematik',
      'Physik',
      'Biologie',
      'Chemie',
      'Geschichte',
      'Englisch',
      'Deutsch',
      'Französisch',
      'Erdkunde',
    ],
    ribbonDark: [
      'Offener Tutor',
      'Live Whiteboard',
      'A4 Probe-LEK',
      'Korrekturrand',
      'Kein Lila',
      'DE & EN',
      'Dark Mode',
    ],
    faqs: [
      [
        'Wie erklärt der Zeno Tutor?',
        'Antworten stehen offen auf der Seite mit Serif-Formeln und gefalteten Merkkarten. Tippe auf unterstrichene Begriffe für Einheiten oder Karteikarten.',
      ],
      [
        'Zeichnet das Whiteboard wirklich live?',
        'Ja. Klotz, Kraftpfeil, Beschriftung und Formel entstehen Strich für Strich auf dem Punktraster, mit Nochmal zum Wiederholen.',
      ],
      [
        'Was passiert im Dark Mode beim Drucken?',
        'Warmes Anthrazit schont abends die Augen, während jeder A4-Probe-LEK-Bogen beim Ausdrucken automatisch hell und sauber bleibt.',
      ],
      [
        'Kann ich zwischen Deutsch und Englisch wechseln?',
        'Ein Tipp auf DE / EN im Seitenmenü oder im Footer übersetzt die ganze Seite sofort, ohne Streak-Druck oder Bestenlisten.',
      ],
    ],
    navPlans: 'Pläne',
    plansEyebrow: 'Tarif-Vorschau',
    plansPre: 'Klare',
    plansHighlight: 'Stufen.',
    plansDesc:
      'Ein ruhiger Blick darauf, wie Zeno vom kostenlosen Lerntisch bis zur schulsicheren Klasse wächst. Noch kein Checkout.',
    priceComingSoon: 'Preis folgt in Kürze',
    plansPreviewLabel: 'Live-Stufen-Vorschau',
    plansTryBtn: 'In Zeno testen',
    plansNote: 'Alle Stufen sind eine Vorschau. Preise erscheinen hier, sobald die Abrechnung startet.',
    tiers: [
      {
        id: 'desk',
        name: 'Desk',
        badge: 'Basis',
        accent: 'paper',
        desc: 'Eigene Fachordner, lokale Notizen & PDFs, Basis-KI-Chat, Kalender, Tests & Whiteboard.',
        bullets: [
          'Beliebig viele eigene Fachordner',
          'Lokale Notizen, PDFs & Live Whiteboard',
          'Basis-KI-Tutor & Klausurkalender',
        ],
        previewTitle: 'Desk: dein kostenloser Lerntisch für jeden Tag',
        previewSummary:
          'Starte sofort lokal im Browser mit eigenen Fachordnern, offenen Tutor-Notizen und Schritt-für-Schritt-Skizzen auf dem Whiteboard.',
        previewChips: ['Lokale Notizen & PDFs', 'Basis-KI-Tutor', 'Live Whiteboard', 'Klausurkalender'],
      },
      {
        id: 'focus',
        name: 'Focus',
        badge: 'Beliebt',
        accent: 'coral',
        desc: 'Unbegrenzte Uploads & stille KI-Datenbank, Lexikon-PDF-Seitenzitate, A4 Spickzettel Studio, Noten- & Credit-Prognosen.',
        bullets: [
          'Unbegrenzte Uploads & stiller KI-Index',
          'Lexikon-PDF-Zitate mit #page=N',
          'A4 Spickzettel Studio & Notenprognose',
        ],
        previewTitle: 'Focus: gemacht für jede wöchentliche Arbeit',
        previewSummary:
          'Jedes hochgeladene Blatt und Lexikon indiziert still im Hintergrund, damit Zeno genaue Seiten zitiert, A4-Spickzettel erstellt und Noten gewichtet.',
        previewChips: ['Unbegrenzte Uploads', 'Lexikon #page=N', 'A4 Spickzettel Studio', 'Notenprognose'],
      },
      {
        id: 'scholar',
        name: 'Scholar',
        badge: 'Prüfung',
        accent: 'spark',
        desc: 'Probe-LEK-Vorhersage & Bewertungsraster, Teacher-DNA-Muster, unbegrenzte Whiteboard-Boards, höhere Tutor-Geschwindigkeit.',
        bullets: [
          'A4-Probe-LEK-Vorhersage & Bewertungsraster',
          'Teacher-DNA-Stilkalibrierung',
          'Unbegrenzte Boards & schneller Tutor',
        ],
        previewTitle: 'Scholar: volle Prüfungskalibrierung & A4-Probe-LEK',
        previewSummary:
          'Übe auf lehrer-kalibrierten Probe-LEK-Bögen mit rotem Korrekturrand, BE-Punktestempel, unbegrenzten Whiteboard-Boards und schnelleren KI-Antworten.',
        previewChips: ['Probe-LEK-Vorhersage', 'Teacher DNA', 'Unbegrenzte Boards', 'Schneller Tutor'],
      },
      {
        id: 'class',
        name: 'Class',
        badge: 'Schule / Familie',
        accent: 'sage',
        desc: 'Mehrere Schülerplätze, geteilte Fachordner, schulsicherer Datenschutz (DSGVO Art. 8), Lehrer-/Eltern-Übersicht.',
        bullets: [
          'Mehrere Plätze & geteilte Fachordner',
          'Schulsicherer Datenschutz (DSGVO Art. 8)',
          'Ruhige Lehrer- & Eltern-Übersicht',
        ],
        previewTitle: 'Class: ruhiger Arbeitsplatz für Schule & Familie',
        previewSummary:
          'Teile Fachordner sauber in der Klasse oder Familie mit schulsicherem DSGVO-Art.-8-Datenschutz und einer ruhigen Fortschrittsübersicht.',
        previewChips: ['Mehrere Plätze', 'Geteilte Ordner', 'DSGVO Art. 8 sicher', 'Lehrer- / Elternblick'],
      },
    ],
  },
};
