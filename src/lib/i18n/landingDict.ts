export type LandingLang = 'en' | 'de';

export type LandingDictKey =
  | 'aboutCardBody'
  | 'aboutCardTitle'
  | 'aboutDesc'
  | 'aboutLabel'
  | 'aboutTitle'
  | 'askZeno'
  | 'asset1Desc'
  | 'asset1Title'
  | 'asset2Desc'
  | 'asset2Title'
  | 'asset3Desc'
  | 'asset3Title'
  | 'asset4Desc'
  | 'asset4Title'
  | 'asset5Desc'
  | 'asset5Title'
  | 'asset6Desc'
  | 'asset6Title'
  | 'authNote'
  | 'authWelcomeBack'
  | 'authWelcomeCreate'
  | 'planComingSoonNote'
  | 'brandDesc'
  | 'brandLabel'
  | 'brandTitle'
  | 'builderBody'
  | 'builderTitle'
  | 'classBadge'
  | 'classDesc'
  | 'clearCanvas'
  | 'cmpColAspect'
  | 'cmpColGeneric'
  | 'cmpDesc'
  | 'cmpLabel'
  | 'cmpR1Gen'
  | 'cmpR1Label'
  | 'cmpR1Zeno'
  | 'cmpR2Gen'
  | 'cmpR2Label'
  | 'cmpR2Zeno'
  | 'cmpR3Gen'
  | 'cmpR3Label'
  | 'cmpR3Zeno'
  | 'cmpR4Gen'
  | 'cmpR4Label'
  | 'cmpR4Zeno'
  | 'cmpTitle'
  | 'cmpZenoCol'
  | 'compDesc'
  | 'compLabel'
  | 'compTitle'
  | 'createAccount'
  | 'ctaBrand'
  | 'ctaTutor'
  | 'ctaWb'
  | 'deskBadge'
  | 'deskDesc'
  | 'emailLabel'
  | 'emailPlaceholder'
  | 'flowDesc'
  | 'flowLabel'
  | 'flowS1Desc'
  | 'flowS1Num'
  | 'flowS1Title'
  | 'flowS2Desc'
  | 'flowS2Num'
  | 'flowS2Title'
  | 'flowS3Desc'
  | 'flowS3Num'
  | 'flowS3Title'
  | 'flowTitle'
  | 'focusBadge'
  | 'focusDesc'
  | 'folderAddBtn'
  | 'folderAddSave'
  | 'folderCountLabel'
  | 'folderInputPlaceholder'
  | 'foldersDesc'
  | 'foldersTitle'
  | 'footerCopy'
  | 'footerDatenschutz'
  | 'footerImpressum'
  | 'footerPrivacySettings'
  | 'googleBtn'
  | 'gradeDesc'
  | 'gradeTitle'
  | 'gradeWord'
  | 'heroCapsuleText'
  | 'heroCopy'
  | 'heroEyebrow'
  | 'heroTitle'
  | 'miniGradesDesc'
  | 'miniGradesMeta'
  | 'miniGradesTitle'
  | 'modeQuick'
  | 'modeStep'
  | 'navAbout'
  | 'navBoard'
  | 'navBrand'
  | 'navCompanion'
  | 'navOpenApp'
  | 'closeDialog'
  | 'continueGuest'
  | 'navPlans'
  | 'navTutor'
  | 'noteBottom'
  | 'noteTop'
  | 'orDivider'
  | 'passLabel'
  | 'pillar1'
  | 'pillar2'
  | 'pillar3'
  | 'planClass'
  | 'planDesk'
  | 'planFocus'
  | 'planScholar'
  | 'plansDesc'
  | 'plansLabel'
  | 'plansTitle'
  | 'poseHintDesc'
  | 'poseHintTitle'
  | 'poseIdleDesc'
  | 'poseIdleTitle'
  | 'poseNailedDesc'
  | 'poseNailedTitle'
  | 'poseThinkingDesc'
  | 'poseThinkingTitle'
  | 'priceComingSoon'
  | 'prin1'
  | 'prin2'
  | 'prin3'
  | 'scholarBadge'
  | 'scholarDesc'
  | 'signIn'
  | 'themeDark'
  | 'themeLight'
  | 'toastCleared'
  | 'toastCopied'
  | 'tutorDesc'
  | 'tutorLabel'
  | 'tutorPlaceholder'
  | 'tutorTitle'
  | 'wbCaption'
  | 'wbDesc'
  | 'wbLabel'
  | 'wbPlaceholder'
  | 'wbTitle'
  | 'yourNotes'
  | 'sourceWeb'
  | 'closeReply'
  | 'sendQuestion'
  | 'gradePhysLine'
  | 'gradeBioLine'
  | 'gradePhysBadge'
  | 'gradeBioBadge'
  | 'folderMath'
  | 'folderBiology'
  | 'folderGerman'
  | 'folderHistory'
  | 'chipPhotosynthesis'
  | 'chipOhm'
  | 'chipPasse'
  | 'flowChipNotes'
  | 'flowChipPdf'
  | 'flowChipTest'
  | 'flowChipAudio'
  | 'flowChipMath'
  | 'flowChipPhys'
  | 'flowChipBio'
  | 'flowChipAiIndex'
  | 'flowChipPageRef'
  | 'flowChipWhiteboard'
  | 'flowChipSpickzettel'
  | 'flowChipGrades'
  | 'wbAskTopicLabel'
  | 'poseBadgeIdle'
  | 'poseBadgeThinking'
  | 'poseBadgeNailed'
  | 'poseBadgeHint'
  | 'penCharcoal'
  | 'penCoral'
  | 'penHighlighter';

export type LandingStrings = Record<LandingDictKey, string>;

export const LANDING_DICT: Record<LandingLang, LandingStrings> = {
  en: {
    aboutCardBody: "Most study apps feel like arcades full of popups, coin shops, and blinking reminders. Zeno takes the opposite route: warm cream paper, readable contrast, and clear explanations anchored to your actual subjects.",
    aboutCardTitle: "Built for focus, not dopamine loops.",
    aboutDesc: "Why we traded noisy dashboards for quiet paper, honest citations, and a study desk that stays out of your way.",
    aboutLabel: "About Zeno",
    aboutTitle: "Calm tools for real schoolwork.",
    askZeno: "Ask Zeno",
    asset1Desc: "Primary wordmark emblem in Warm Charcoal and Sunlit Coral on cream paper.",
    asset1Title: "Folded-Ribbon Z (Light)",
    asset2Desc: "Inverted Butter Cream and Sunlit Coral mark tailored for dark surfaces.",
    asset2Title: "Folded-Ribbon Z (Dark)",
    asset3Desc: "Four-shape tilted squircle with cream pill eyes and folded coral ribbon.",
    asset3Title: "App Icon & Avatar",
    asset4Desc: "Standing companion illustration with flowing scarf for hero and empty states.",
    asset4Title: "Full-Body Character",
    asset5Desc: "Cleanly sliced IDLE, THINKING, NAILED IT, and HINT poses for companion states.",
    asset5Title: "4-Pose Expression Sheet",
    asset6Desc: "Secondary editorial mark pairing angular charcoal facets with a coral ribbon.",
    asset6Title: "Geometric Fox Emblem",
    authNote: "Continue to sign in with Google or email. Guest study stays on this device until you sign in.",
    authWelcomeBack: "Welcome back",
    authWelcomeCreate: "Create your Zeno account",
    planComingSoonNote: "Plans and prices are coming soon. No billing or checkout yet.",
    brandDesc: "Cleanly cropped, background-removed, and paired with the Sunlit Coral color tokens. Click any swatch below to copy its hex value.",
    brandLabel: "Identity System",
    brandTitle: "All six Zeno brand assets.",
    builderBody: "Started as a personal side project by an 8th-grade student builder who wanted one calm workspace to organize notes, sketch formulas, and prepare for exams without fighting cluttered study tools.",
    builderTitle: "Built by a student",
    classBadge: "School / Family",
    classDesc: "Multi-student seats, shared subject folders, school-safe privacy controls (DSGVO Art. 8), teacher/parent overview.",
    clearCanvas: "Clear canvas",
    cmpColAspect: "Aspect",
    cmpColGeneric: "Regular AI Chatbot",
    cmpDesc: "Built specifically around real classes, notes, and quiet focus instead of generic chat threads.",
    cmpLabel: "Why Zeno",
    cmpR1Gen: "Answers one prompt with no memory of your class folders.",
    cmpR1Label: "Context",
    cmpR1Zeno: "Reads your uploaded notes, PDFs, and subject folders first.",
    cmpR2Gen: "Generic paragraphs with no book or page anchor.",
    cmpR2Label: "Citations",
    cmpR2Zeno: "Direct #page=N references linked to your study material.",
    cmpR3Gen: "Cannot track weighted rubrics or exam standing.",
    cmpR3Label: "Grades",
    cmpR3Zeno: "Tracks German 1 to 6 or 0 to 15 pts with weighted credits and predictions.",
    cmpR4Gen: "Long noisy walls of text, or gamified apps full of XP spam.",
    cmpR4Label: "Focus & Tone",
    cmpR4Zeno: "Calm sunlit paper, zero XP noise, and adapts from Grade 1 to 13.",
    cmpTitle: "Regular AI chatbot vs. Zeno.",
    cmpZenoCol: "Zeno",
    compDesc: "No loud popups or distractions. Zeno responds to every moment in a study session with subtle motion and clear body language.",
    compLabel: "Expressive Mascot",
    compTitle: "Four quiet states for real studying.",
    createAccount: "Create Account",
    ctaBrand: "View Brand Kit",
    ctaTutor: "Explore Auto Tutor",
    ctaWb: "Try the mini Whiteboard",
    deskBadge: "Free starter",
    deskDesc: "Custom subject folders, local Notes & PDFs, basic AI chat, Calendar, Tests & Whiteboard.",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    flowDesc: "Drop in a worksheet, PDF, or rough note once. Zeno turns it into organized study tools without extra setup.",
    flowLabel: "How Zeno Works",
    flowS1Desc: "Upload class sheets, pasted notes, recordings, links, or exam pages in one calm modal.",
    flowS1Num: "Step 01",
    flowS1Title: "Drop a PDF, note, or test",
    flowS2Desc: "Notes and PDFs land in clean rounded subject folders. Extra media indexes silently in the background for Zeno AI.",
    flowS2Num: "Step 02",
    flowS2Title: "Auto-sorted & silently indexed",
    flowS3Desc: "Get step-by-step answers anchored to your pages, draggable Whiteboard cards, A4 Spickzettel sheets, and weighted grade predictions.",
    flowS3Num: "Step 03",
    flowS3Title: "Out comes your full study desk",
    flowTitle: "One upload. Your whole desk.",
    focusBadge: "Most popular",
    focusDesc: "Unlimited uploads & silent AI database, Encyclopedia PDF page citations, A4 Spickzettel Studio, Grade & credit predictions.",
    folderAddBtn: "+ New Folder",
    folderAddSave: "Add",
    folderCountLabel: "{n} folders",
    folderInputPlaceholder: "e.g. Chemistry, History, Thesis...",
    foldersDesc: "Create as many folders as you need. Start with a clean slate and add a folder for every subject, exam, or project.",
    foldersTitle: "Unlimited Custom Folders",
    footerCopy: "Sunlit Coral Identity Showcase",
    footerDatenschutz: "Datenschutz",
    footerImpressum: "Impressum",
    footerPrivacySettings: "Privacy Settings",
    googleBtn: "Continue with Google",
    gradeDesc: "Tools scale calmly with your grade, with manual overrides anytime.",
    gradeTitle: "Grade 1 to 13 Smart Unlocks",
    gradeWord: "Grade",
    heroCapsuleText: "Explain Ohm's Law, step by step...",
    heroCopy: "Meet Zeno. Built for quiet focus, instant subject clarity, and thoughtful feedback that feels like a sharp study partner sitting beside you.",
    heroEyebrow: "Sunlit Coral Identity",
    heroTitle: "Your calm, smart <span class=\"accent\">study desk.</span>",
    miniGradesDesc: "Log a grade in chat or Study Plan. Written exams (2.0×), oral (1.5×), quizzes (1.0×), and homework (0.5×) weight automatically.",
    miniGradesMeta: "Example preview",
    miniGradesTitle: "Grades & Weighted Credits Preview",
    modeQuick: "Quick Answer",
    modeStep: "Step-by-Step",
    navAbout: "About",
    navBoard: "Whiteboard",
    navBrand: "Brand Kit",
    navCompanion: "Companion",
    navOpenApp: "Open Study Desk",
    closeDialog: "Close dialog",
    continueGuest: "Continue as Guest",
    navPlans: "Plans",
    navTutor: "Auto Tutor",
    noteBottom: "4 expressive poses",
    noteTop: "Auto subject detection",
    orDivider: "or",
    passLabel: "Password",
    pillar1: "Warm paper palette",
    pillar2: "Zero clutter",
    pillar3: "Light and dark ready",
    planClass: "Class",
    planDesk: "Desk",
    planFocus: "Focus",
    planScholar: "Scholar",
    plansDesc: "A quiet look at how Zeno will scale from a free study desk to school-safe classrooms. Prices will appear here when ready.",
    plansLabel: "Plans Preview",
    plansTitle: "Simple tiers. No checkout yet.",
    poseHintDesc: "Gentle nudge in the right direction",
    poseHintTitle: "Hint",
    poseIdleDesc: "Steady presence on an open desk",
    poseIdleTitle: "Idle",
    poseNailedDesc: "Warm nod when you crack it",
    poseNailedTitle: "Nailed It",
    poseThinkingDesc: "Checking your notes and pages",
    poseThinkingTitle: "Thinking",
    priceComingSoon: "Price coming soon",
    prin1: "<strong>Zero XP spam:</strong> No loud leaderboards, streaks pressure, or distracting rewards.",
    prin2: "<strong>Local-first privacy:</strong> Settings and study preferences stay cleanly on your device in this preview.",
    prin3: "<strong>Built around your classes:</strong> Create as many folders as you need for every subject, exam, or project with clear rubric-style exam prep.",
    scholarBadge: "Exam prep",
    scholarDesc: "Probe-LEK exam predictor & rubric grading, Teacher DNA patterns, unlimited multi-topic Whiteboard boards, priority tutor speed.",
    signIn: "Sign In",
    themeDark: "Dark",
    themeLight: "Light",
    toastCleared: "Whiteboard cleared",
    toastCopied: "Copied",
    tutorDesc: "Type a question or tap a prompt chip below. Zeno senses the subject, checks your notes first, and shifts pose naturally as it explains.",
    tutorLabel: "Companion UX Preview",
    tutorPlaceholder: "Ask anything: Explain Photosynthesis, Ohm's Law...",
    tutorTitle: "One calm input bar. Any subject.",
    wbCaption: "Draw freely with mouse, trackpad, or touch. Paper stays locked to #FFF8F0 across both themes.",
    wbDesc: "Even in dark mode, the study whiteboard stays on sunlit cream paper so formulas, diagrams, and quick notes feel natural.",
    wbLabel: "Scratchpad Surface",
    wbPlaceholder: "Type Photosynthesis, Ohm's Law, Quadratic...",
    wbTitle: "True warm paper, day or night.",
    yourNotes: "Your Notes",
    sourceWeb: "Web",
    closeReply: "Close reply",
    sendQuestion: "Send question",
    gradePhysLine: "Ohm's Law LEK (2.0 cr)",
    gradeBioLine: "Photosynthesis Oral (1.5 cr)",
    gradePhysBadge: "Note 2 ↑",
    gradeBioBadge: "Note 1 →",
    folderMath: "Math",
    folderBiology: "Biology",
    folderGerman: "German",
    folderHistory: "History",
    chipPhotosynthesis: "Explain Photosynthesis",
    chipOhm: "Ohm's Law formula",
    chipPasse: "Passé composé rules",
    flowChipNotes: "Notes",
    flowChipPdf: "PDF",
    flowChipTest: "Test",
    flowChipAudio: "Audio",
    flowChipMath: "MATH",
    flowChipPhys: "PHYS",
    flowChipBio: "BIO",
    flowChipAiIndex: "AI Index",
    flowChipPageRef: "#page=N",
    flowChipWhiteboard: "Whiteboard",
    flowChipSpickzettel: "Spickzettel",
    flowChipGrades: "Grades",
    wbAskTopicLabel: "Ask a topic on the whiteboard",
    poseBadgeIdle: "IDLE",
    poseBadgeThinking: "THINKING",
    poseBadgeNailed: "NAILED IT",
    poseBadgeHint: "HINT",
    penCharcoal: "Charcoal",
    penCoral: "Coral",
    penHighlighter: "Highlighter",
  },
  de: {
    aboutCardBody: "Viele Lern-Apps wirken wie Spielhallen voller Popups, Münzen und blinkender Erinnerungen. Zeno geht den ruhigen Weg: warmes Cremepapier, guter Kontrast und klare Erklärungen passend zu deinen Fächern.",
    aboutCardTitle: "Gemacht für Fokus, nicht für Dopamin-Schleifen.",
    aboutDesc: "Warum wir laute Dashboards gegen ruhiges Papier, ehrliche Quellen und einen Lerntisch getauscht haben, der nicht stört.",
    aboutLabel: "Über Zeno",
    aboutTitle: "Ruhige Werkzeuge für echte Schularbeit.",
    askZeno: "Zeno fragen",
    asset1Desc: "Primäres Wortmarken-Symbol in Warm Charcoal und Sunlit Coral auf Cremepapier.",
    asset1Title: "Gefaltetes Band-Z (Hell)",
    asset2Desc: "Invertierte Butter Cream und Sunlit Coral Marke für dunkle Flächen.",
    asset2Title: "Gefaltetes Band-Z (Dunkel)",
    asset3Desc: "Leicht gedrehtes Squircle mit cremefarbenen Pill-Augen und Korallenband.",
    asset3Title: "App-Icon & Avatar",
    asset4Desc: "Stehende Begleiter-Illustration mit Schal für Hero und leere Zustände.",
    asset4Title: "Ganzkörper-Charakter",
    asset5Desc: "Sauber getrennte Posen: IDLE, THINKING, NAILED IT und HINT.",
    asset5Title: "4-Posen-Ausdrucksbogen",
    asset6Desc: "Sekundäres Editorial-Symbol aus klaren Anthrazitflächen mit Korallenband.",
    asset6Title: "Geometrisches Fuchs-Emblem",
    authNote: "Weiter zur Anmeldung mit Google oder E-Mail. Gastlernen bleibt auf diesem Gerät, bis du dich anmeldest.",
    authWelcomeBack: "Willkommen zurück",
    authWelcomeCreate: "Erstelle dein Zeno-Konto",
    planComingSoonNote: "Tarife und Preise folgen in Kürze. Noch keine Abrechnung und kein Checkout.",
    brandDesc: "Sauber freigestellt und abgestimmt auf die Sunlit Coral Farbwerte. Klicke auf eine Farbkachel, um den Hex-Wert zu kopieren.",
    brandLabel: "Identitätssystem",
    brandTitle: "Alle sechs Zeno-Markenassets.",
    builderBody: "Entstanden als persönliches Nebenprojekt eines Schülers der 8. Klasse, der sich einen ruhigen Arbeitsplatz zum Notizen ordnen, Formeln skizzieren und Lernen gewünscht hat.",
    builderTitle: "Von einem Schüler gebaut",
    classBadge: "Schule / Familie",
    classDesc: "Mehrere Schülerplätze, geteilte Fachordner, schulsicherer Datenschutz (DSGVO Art. 8), Lehrer-/Eltern-Übersicht.",
    clearCanvas: "Fläche leeren",
    cmpColAspect: "Aspekt",
    cmpColGeneric: "Normaler KI-Chatbot",
    cmpDesc: "Speziell gebaut für echte Fächer, Notizen und ruhigen Fokus statt beliebiger Chatverläufe.",
    cmpLabel: "Warum Zeno",
    cmpR1Gen: "Beantwortet eine Frage ohne Wissen über deine Fachordner.",
    cmpR1Label: "Kontext",
    cmpR1Zeno: "Liest zuerst deine Notizen, PDFs und Fachordner.",
    cmpR2Gen: "Allgemeine Texte ohne Buch- oder Seitenbezug.",
    cmpR2Label: "Quellen",
    cmpR2Zeno: "Direkte #page=N Verweise auf dein Lernmaterial.",
    cmpR3Gen: "Kein Überblick über Gewichtungen oder Klausurstand.",
    cmpR3Label: "Noten",
    cmpR3Zeno: "Trackt Noten 1 bis 6 oder 0 bis 15 Pkt. mit Credits und Prognosen.",
    cmpR4Gen: "Lange Textwände oder überladene Apps voller XP-Spam.",
    cmpR4Label: "Fokus & Stil",
    cmpR4Zeno: "Ruhiges Cremepapier, null XP-Lärm, passt sich Klasse 1 bis 13 an.",
    cmpTitle: "Normaler KI-Chatbot vs. Zeno.",
    cmpZenoCol: "Zeno",
    compDesc: "Keine lauten Popups oder Ablenkungen. Zeno reagiert in jedem Moment einer Lernsession mit feiner Bewegung und klarer Körpersprache.",
    compLabel: "Ausdrucksstarkes Maskottchen",
    compTitle: "Vier ruhige Zustände für echtes Lernen.",
    createAccount: "Konto erstellen",
    ctaBrand: "Marken-Kit ansehen",
    ctaTutor: "Auto-Tutor testen",
    ctaWb: "Mini-Whiteboard testen",
    deskBadge: "Basis",
    deskDesc: "Eigene Fachordner, lokale Notizen & PDFs, Basis-KI-Chat, Kalender, Tests & Whiteboard.",
    emailLabel: "E-Mail",
    emailPlaceholder: "du@beispiel.de",
    flowDesc: "Lade ein Arbeitsblatt, PDF oder eine Notiz einmal hoch. Zeno macht daraus sofort geordnete Lernwerkzeuge.",
    flowLabel: "So funktioniert Zeno",
    flowS1Desc: "Lade Blätter, Notizen, Aufnahmen, Links oder Testseiten in einem ruhigen Fenster hoch.",
    flowS1Num: "Schritt 01",
    flowS1Title: "PDF, Notiz oder Test ablegen",
    flowS2Desc: "Notizen und PDFs landen in sauberen abgerundeten Fachordnern. Medien indizieren still im Hintergrund für Zeno KI.",
    flowS2Num: "Schritt 02",
    flowS2Title: "Automatisch sortiert & still indiziert",
    flowS3Desc: "Schritt-für-Schritt-Antworten mit Seitenzitat, Whiteboard-Karten, A4-Spickzettel und gewichtete Notenprognosen.",
    flowS3Num: "Schritt 03",
    flowS3Title: "Heraus kommt dein ganzer Lerntisch",
    flowTitle: "Ein Upload. Dein ganzer Lerntisch.",
    focusBadge: "Beliebt",
    focusDesc: "Unbegrenzte Uploads & stille KI-Datenbank, Lexikon-PDF-Seitenzitate, A4 Spickzettel Studio, Noten- & Credit-Prognosen.",
    folderAddBtn: "+ Neuer Ordner",
    folderAddSave: "Hinzufügen",
    folderCountLabel: "{n} Ordner",
    folderInputPlaceholder: "z.B. Chemie, Geschichte, Projekt...",
    foldersDesc: "Erstelle so viele Ordner, wie du brauchst. Starte leer und leg für jedes Fach, jede Prüfung oder jedes Projekt einen eigenen Ordner an.",
    foldersTitle: "Beliebig viele eigene Ordner",
    footerCopy: "Sunlit Coral Identitäts-Vorschau",
    footerDatenschutz: "Datenschutz",
    footerImpressum: "Impressum",
    footerPrivacySettings: "Datenschutzeinstellungen",
    googleBtn: "Mit Google fortfahren",
    gradeDesc: "Werkzeuge wachsen ruhig mit deiner Klasse mit, jederzeit manuell anpassbar.",
    gradeTitle: "Klasse 1 bis 13 Smart-Unlocks",
    gradeWord: "Klasse",
    heroCapsuleText: "Erkläre Ohmsches Gesetz Schritt für Schritt...",
    heroCopy: "Lerne Zeno kennen. Entwickelt für ruhigen Fokus, sofortige Klarheit im Fach und hilfreiches Feedback wie ein guter Lernpartner neben dir.",
    heroEyebrow: "Sunlit Coral Identität",
    heroTitle: "Dein ruhiger, smarter <span class=\"accent\">Lerntisch.</span>",
    miniGradesDesc: "Trage Noten im Chat oder Lernplan ein. Klausuren (2,0×), mündlich (1,5×), Tests (1,0×) und Hausaufgaben (0,5×) zählen automatisch.",
    miniGradesMeta: "Beispiel-Vorschau",
    miniGradesTitle: "Noten & gewichtete Credits Vorschau",
    modeQuick: "Kurze Antwort",
    modeStep: "Schritt für Schritt",
    navAbout: "Über uns",
    navBoard: "Whiteboard",
    navBrand: "Marken-Kit",
    navCompanion: "Begleiter",
    navOpenApp: "Lernplatz öffnen",
    closeDialog: "Dialog schließen",
    continueGuest: "Als Gast fortfahren",
    navPlans: "Pläne",
    navTutor: "Auto-Tutor",
    noteBottom: "4 ausdrucksstarke Posen",
    noteTop: "Auto-Facherkennung",
    orDivider: "oder",
    passLabel: "Passwort",
    pillar1: "Warme Papierfarben",
    pillar2: "Null Ablenkung",
    pillar3: "Hell- & Dunkelmodus",
    planClass: "Class",
    planDesk: "Desk",
    planFocus: "Focus",
    planScholar: "Scholar",
    plansDesc: "Ein ruhiger Blick darauf, wie Zeno vom kostenlosen Lerntisch bis zur schulsicheren Klasse wächst. Preise erscheinen hier, sobald sie feststehen.",
    plansLabel: "Tarif-Vorschau",
    plansTitle: "Klare Stufen. Noch kein Checkout.",
    poseHintDesc: "Sanfter Stups in die richtige Richtung",
    poseHintTitle: "Hinweis",
    poseIdleDesc: "Ruhige Präsenz am offenen Tisch",
    poseIdleTitle: "Bereit",
    poseNailedDesc: "Warmer Nicken-Moment",
    poseNailedTitle: "Geschafft",
    poseThinkingDesc: "Prüft deine Notizen und Seiten",
    poseThinkingTitle: "Nachdenken",
    priceComingSoon: "Preis folgt in Kürze",
    prin1: "<strong>Kein XP-Spam:</strong> Keine lauten Ranglisten, kein Streak-Druck und keine störenden Belohnungen.",
    prin2: "<strong>Local-First-Datenschutz:</strong> Einstellungen und Lernpräferenzen bleiben in dieser Vorschau direkt auf deinem Gerät.",
    prin3: "<strong>Passend zu deinen Fächern:</strong> Erstelle so viele Ordner, wie du brauchst, für jedes Fach, jede Prüfung oder jedes Projekt.",
    scholarBadge: "Prüfung",
    scholarDesc: "Probe-LEK-Vorhersage & Bewertungsraster, Teacher-DNA-Muster, unbegrenzte Whiteboard-Boards, höhere Tutor-Geschwindigkeit.",
    signIn: "Anmelden",
    themeDark: "Dunkel",
    themeLight: "Hell",
    toastCleared: "Whiteboard geleert",
    toastCopied: "Kopiert",
    tutorDesc: "Tippe eine Frage ein oder wähle einen Vorschlag. Zeno erkennt das Fach, prüft zuerst deine Notizen und wechselt beim Erklären passend die Pose.",
    tutorLabel: "Begleiter-Vorschau",
    tutorPlaceholder: "Frag alles: Erkläre Fotosynthese, Ohmsches Gesetz...",
    tutorTitle: "Eine ruhige Eingabezeile. Jedes Fach.",
    wbCaption: "Frei zeichnen mit Maus, Trackpad oder Touch. Das Papier bleibt in beiden Themes auf #FFF8F0.",
    wbDesc: "Selbst im Dunkelmodus bleibt das Whiteboard auf hellem Cremepapier, damit Formeln, Skizzen und schnelle Notizen natürlich wirken.",
    wbLabel: "Skizzenfläche",
    wbPlaceholder: "Thema eingeben: Fotosynthese, Ohmsches Gesetz…",
    wbTitle: "Echtes warmes Papier, Tag und Nacht.",
    yourNotes: "Deine Notizen",
    sourceWeb: "Web",
    closeReply: "Antwort schließen",
    sendQuestion: "Frage senden",
    gradePhysLine: "Ohmsches Gesetz LEK (2,0 Cr)",
    gradeBioLine: "Fotosynthese mündlich (1,5 Cr)",
    gradePhysBadge: "Note 2 ↑",
    gradeBioBadge: "Note 1 →",
    folderMath: "Mathe",
    folderBiology: "Biologie",
    folderGerman: "Deutsch",
    folderHistory: "Geschichte",
    chipPhotosynthesis: "Erkläre Fotosynthese",
    chipOhm: "Formel Ohmsches Gesetz",
    chipPasse: "Regeln passé composé",
    flowChipNotes: "Notizen",
    flowChipPdf: "PDF",
    flowChipTest: "Klausur",
    flowChipAudio: "Aufnahme",
    flowChipMath: "MATHE",
    flowChipPhys: "PHYS",
    flowChipBio: "BIO",
    flowChipAiIndex: "KI-Index",
    flowChipPageRef: "#page=N",
    flowChipWhiteboard: "Whiteboard",
    flowChipSpickzettel: "Spickzettel",
    flowChipGrades: "Noten",
    wbAskTopicLabel: "Thema auf dem Whiteboard eingeben",
    poseBadgeIdle: "BEREIT",
    poseBadgeThinking: "NACHDENKEN",
    poseBadgeNailed: "GESCHAFFT",
    poseBadgeHint: "HINWEIS",
    penCharcoal: "Kohle",
    penCoral: "Koralle",
    penHighlighter: "Textmarker",
  },
};

export function landingT(lang: LandingLang, key: LandingDictKey): string {
  return LANDING_DICT[lang][key] ?? LANDING_DICT.en[key] ?? key;
}

export function landingFormat(lang: LandingLang, key: LandingDictKey, vars: Record<string, string | number>): string {
  let s = landingT(lang, key);
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
