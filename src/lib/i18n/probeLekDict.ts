import type { LanguageMode } from '../../types/study';

export function getProbeLekStrings(languageMode: LanguageMode) {
  const isDe = languageMode === 'de_only';
  const L = (en: string, de: string) => (isDe ? de : en);

  return {
    isDe,
    L,

    myTeacher: L('My Teacher', 'Mein Lehrer'),
    standard: L('Standard', 'Standard'),
    cleanSheet: L('Clean Sheet', 'Leeres Blatt'),
    moreActions: L('More Actions', 'Weitere Aktionen'),
    moreActionsMenuLabel: L('More Probe-LEK actions', 'Weitere Probe-LEK-Aktionen'),

    a4FrameOn: L('✓ A4 Paper Frame (ON)', '✓ A4-Papierrahmen (AN)'),
    a4FrameToggle: L('Toggle A4 Paper Frame', 'A4-Papierrahmen umschalten'),
    printRealA4: L('Print Real A4 Sheet', 'Echtes A4-Blatt drucken'),
    testBlankGuard: L('Test Blank-Answer Guard (0.0 P.)', 'Leerfeld-Wächter testen (0,0 P.)'),
    generateNewProbeLek: L('Generate New Probe-LEK', 'Neue Probe-LEK erzeugen'),
    strictExamTimerLock: L('Strict Exam Mode (Timer Lock)', 'Strict-Exam-Modus (Timer-Sperre)'),
    photoAutoStitcher: L('Photo Auto-Stitcher', 'Foto-Auto-Stitcher'),
    cleanSharePrint: L('Clean Share Print (Redacted)', 'Sauberer Teilen-Druck (geschwärzt)'),
    printCompletePack: L('Print Complete Pack (A4)', 'Komplettpaket drucken (A4)'),

    dismiss: L('Dismiss', 'Schließen'),

    cleanMarkedSheet: L('Clean Marked Sheet', 'Sauberes korrigiertes Blatt'),
    rawPhotoPins: L('Raw Photo + Pins', 'Rohfoto + Markierungen'),
    sheetViewAria: L('Sheet view mode', 'Blattansicht'),

    coherenceGateTitle: L(
      'Coherence Gate: Verified prerequisite -> rule -> application logic',
      'Kohärenz-Gate: Voraussetzung → Regel → Anwendung geprüft'
    ),
    coherenceGateOk: L('Coherence Gate OK', 'Kohärenz-Gate OK'),
    reviewVariation: L('Review Variation', 'Variante prüfen'),
    clickRedMarkHint: L(
      'Click any red underline or margin mark to inspect fix',
      'Rote Unterstreichung oder Randmarke anklicken, um die Korrektur zu prüfen'
    ),

    myTeacherStyle: L('My Teacher Style', 'Mein-Lehrer-Stil'),
    standardRubric: L('Standard Rubric', 'Standard-Rubrik'),
    blankGuard: L('Blank Guard', 'Leerfeld-Wächter'),
    keineNote: 'Keine Note',

    stitchedBookletHint: (pageCount: number) =>
      L(
        `Stitched Booklet (${pageCount} pages upright) · Tap any red margin pin to open its note`,
        `Zusammengefügtes Heft (${pageCount} Seiten aufrecht) · Rote Randmarke antippen für die Notiz`
      ),

    operatorsCoach: (operator: string) =>
      L(`Operatoren-Coach (${operator}):`, `Operatoren-Coach (${operator}):`),

    hidePencilScratchpad: L('Hide Pencil Scratchpad', 'Kritzelblock ausblenden'),
    practiceCorrection: L('Practice Correction with Stylus / Mouse', 'Korrektur üben mit Stift / Maus'),
    rewriteAufgabe: (aufgabeId: string) =>
      L(`Rewrite Aufgabe ${aufgabeId} cleanly`, `Aufgabe ${aufgabeId} sauber neu schreiben`),

    allowFolgefehler: L(
      'Allow Folgefehler partial credit (+1.0 P. for right reasoning)',
      'Folgefehler-Teilpunkte (+1,0 P. bei richtiger Begründung)'
    ),
    gradeFullExam: (maxPts: string) => L(`Grade Full Exam (${maxPts} P.)`, `Gesamtklausur benoten (${maxPts} P.)`),
    scratchPad: L('Scratch Pad (Ink / Red Pen)', 'Kritzelblock (Tinte / Rotstift)'),
    inkPen: L('Ink', 'Tinte'),
    redPen: L('Red Pen', 'Rotstift'),
    onePageSpickzettel: (subjectName: string, unitName: string) =>
      L(
        `1-Page Spickzettel - ${subjectName} (${unitName})`,
        `1-Seiten-Spickzettel – ${subjectName} (${unitName})`
      ),
    zweiKassen: (contentLabel: string) =>
      L(`Two buckets (${contentLabel})`, `Zwei Kassen (${contentLabel})`),

    redPenNote: (taskId: string) => L(`Aufgabe ${taskId} · Red-Pen Note`, `Aufgabe ${taskId} · Rotstift-Notiz`),
    folgefehlerCredit: L('Folgefehler Credit', 'Folgefehler-Punkte'),
    fullCredit: L('Full Credit', 'Volle Punkte'),
    whatWentWrong: L('What went wrong: ', 'Was schiefging: '),
    fullPointVersion: L('Full-Point Version', 'Vollpunkte-Version'),
    ruleToRemember: L('Rule to remember: ', 'Regel merken: '),

    countryGradeCard: L('Country Grade Card', 'Länder-Notenkarte'),
    unanswered: L('Unanswered', 'Unbeantwortet'),

    qualitativeNoticeFallback: L(
      'English Grade 8 rule: Inhalt, Sprache & Sprachmittlung stay separate (no overall numeric grade).',
      'Englisch Klasse 8: Inhalt, Sprache und Sprachmittlung bleiben getrennt (keine Gesamtzahlnote).'
    ),
    topGradeAchieved: (country: string, isDeCountry: boolean) =>
      L(
        `Top ${isDeCountry ? 'German Note 1' : `${country} grade`} achieved`,
        isDeCountry ? 'Beste deutsche Note 1 erreicht' : `Beste ${country}-Note erreicht`
      ),
    gapToNextGrade: L('Gap to next better grade:', 'Abstand zur nächsten besseren Note:'),

    gradeCurveStrictness: L('Grade Curve Strictness', 'Notenkurven-Strenge'),
    topGradeAtLeast: (pct: number) => L(`Top grade ≥ ${pct}%`, `Bestnote ab ${pct}%`),
    mildCurve: L('Mild (80%)', 'Mild (80 %)'),
    standardCurve: L('Standard (88%)', 'Standard (88 %)'),
    strictCurve: L('Strict (95%+)', 'Strikt (95 %+)'),

    sillyMistakeGuard: L('Silly-Mistake Guard', 'Flüchtigkeits-Wächter'),
    sillyMistakeSub: L('Units, AS!, rounding', 'Einheiten, AS!, Runden'),
    conceptGaps: L('Concept Gaps', 'Konzept-Lücken'),
    conceptGapsSub: L('Core method/facts', 'Kernmethode/Fakten'),

    whatIfSimulator: L('“What If I Fix This?” Simulator', '„Was wäre wenn ich das korrigiere?“-Simulator'),
    whatIfSimulatorHint: L(
      'Tick any red deduction to preview your updated points and grade live.',
      'Rote Abzüge ankreuzen, um Punkte und Note live vorherzusehen.'
    ),
    noTasksToSimulate: L(
      'No answered tasks to simulate yet - enter answers in Strict Exam Mode first.',
      'Noch keine beantworteten Aufgaben – zuerst im Strict-Exam-Modus Antworten eintragen.'
    ),
    zeroDeductions: L('Zero deductions on this paper - clean full score!', 'Keine Abzüge auf diesem Blatt – volle Punktzahl!'),
    simulatedResult: (country: string) => L(`Simulated Result (${country})`, `Simuliertes Ergebnis (${country})`),
    pointsRecovered: (pts: string, fromLabel: string, toLabel: string, gradeChanged: boolean) =>
      gradeChanged
        ? L(
            `+${pts} P. recovered → Climbs from ${fromLabel} to ${toLabel}`,
            `+${pts} P. zurück → Steigt von ${fromLabel} auf ${toLabel}`
          )
        : L(`+${pts} P. recovered`, `+${pts} P. zurückgewonnen`),

    busyGenerating: L(
      'Generating coherence-checked Probe-LEK from your notes & Teacher DNA...',
      'Kohärenz-geprüfte Probe-LEK aus Notizen & Lehrer-DNA wird erzeugt...'
    ),
    busyGrading: L('Grading answers with Teacher DNA rules...', 'Antworten werden nach Lehrer-DNA-Regeln benotet...'),
    noticeFreshExam: L(
      'Fresh Probe-LEK generated and verified against the Coherence Gate.',
      'Neue Probe-LEK erzeugt und am Kohärenz-Gate geprüft.'
    ),
    noticeLocalFallback: L('Generated local Probe-LEK fallback.', 'Lokale Probe-LEK-Fallback erzeugt.'),
    strictExamNeedsTasks: L(
      'Strict Exam Mode needs real tasks and a duration above 0 minutes. Generate a Probe-LEK first.',
      'Strict-Exam-Modus braucht echte Aufgaben und eine Dauer über 0 Minuten. Bitte zuerst eine Probe-LEK erzeugen.'
    ),
    blankGuardTriggered: (totalMax: string, gradeLabel: string) =>
      L(
        `Strict blank-answer guard triggered: 0.0 / ${totalMax} P. (${gradeLabel}).`,
        `Strenger Leerfeld-Wächter ausgelöst: 0,0 / ${totalMax} P. (${gradeLabel}).`
      ),
    habitReminderFallback: L(
      'Read each Operator verb and verify units before handing in.',
      'Jeden Operator lesen und Einheiten vor der Abgabe prüfen.'
    ),
    scannedPageReady: (fileName: string) =>
      L(
        `Scanned handwritten page "${fileName}" ready for Auto-Stitch & mapping.`,
        `Gescannte Handschriftenseite „${fileName}" bereit für Auto-Stitch & Zuordnung.`
      ),

    breathIn: L('Breathe in slowly (4s)', 'Langsam einatmen (4 s)'),
    breathHold: L('Hold gently (2s)', 'Sanft halten (2 s)'),
    breathOut: L('Exhale slowly (4s)', 'Langsam ausatmen (4 s)'),

    strictExamTitle: (minutes: number) =>
      L(`Strict Exam Mode (Paper Lock · ${minutes} Minutes)`, `Strict-Exam-Modus (Papiersperre · ${minutes} Min.)`),
    strictExamIntro: L(
      'Hides hints, flashcards, Grounded Sources, and AI Tutor behind a real timer until you submit.',
      'Blendet Hinweise, Karten, Quellen und KI-Tutor hinter einem echten Timer bis zur Abgabe.'
    ),
    preExamReminder: L('Pre-Exam Reminder (Top Cross-Subject Habits)', 'Vor-Klausur-Erinnerung (Top-Gewohnheiten)'),
    preTaskRubric: L('Pre-Task Rubric', 'Aufgaben-Rubrik'),
    preExamReset30: L('30s Pre-Exam Reset', '30-s-Vor-Klausur-Reset'),
    momentumOpener60: L('60s Momentum Opener', '60-s-Momentum-Starter'),
    lockPaperStart: L('Lock Paper & Start Timer', 'Blatt sperren & Timer starten'),

    rubricPreviewTitle: L('Pre-Task Rubric Preview - How Points Are Won', 'Rubrik-Vorschau – So holst du Punkte'),
    close: L('Close', 'Schließen'),
    rubricFallbackTip: L('Write clear conclusion / units', 'Klares Fazit / Einheiten angeben'),

    breathResetTitle: L('30-Second Pre-Exam Reset', '30-Sekunden-Vor-Klausur-Reset'),
    done: L('Done', 'Fertig'),
    momentumTitle: L('60-Second Momentum Opener (Mastered Topic)', '60-Sekunden-Momentum (Beherrschtes Thema)'),
    checkQuickAnswer: L('Check Quick Answer', 'Kurzantwort prüfen'),
    momentumReady: (backDe: string) =>
      L(`${backDe} - You know this. Ready to start!`, `${backDe} – Das sitzt. Bereit zum Start!`),

    paperLockActive: L('Paper Lock Active · Hints & Notes Hidden', 'Papiersperre aktiv · Hinweise ausgeblendet'),
    unlock: L('Unlock', 'Entsperren'),
    submitRedPenGrade: L('Submit & Red-Pen Grade', 'Abgeben & Rotstift benoten'),

    activeFocus: (aufgabeId: string) => L(`Active focus: Aufgabe ${aufgabeId}`, `Aktiver Fokus: Aufgabe ${aufgabeId}`),
    operatorsCoachShort: L('Operatoren-Coach:', 'Operatoren-Coach:'),
    optionalSketch: (aufgabeId: string) =>
      L(
        `Optional Stylus / Mouse sketch/working for Aufgabe ${aufgabeId}`,
        `Optionale Skizze/Rechnung (Stift/Maus) für Aufgabe ${aufgabeId}`
      ),
    uploadPhotosInstead: L('Upload Paper Photos Instead', 'Stattdessen Papierfotos hochladen'),
    finishRedPenGrader: L('Finish & Run Red-Pen Grader', 'Fertig & Rotstift-Bewertung starten'),

    stitcherTitle: L(
      'Multi-Page Photo Auto-Stitcher & Answer Mapping',
      'Mehrseiten-Foto-Auto-Stitcher & Antwort-Zuordnung'
    ),
    stitcherIntro: L(
      'Upload 3–4 finished pages in any order. Auto-rotates sideways shots, orders by page/Aufgabe, and maps answers into digital task boxes.',
      '3–4 fertige Seiten in beliebiger Reihenfolge hochladen. Dreht Queraufnahmen, sortiert nach Seite/Aufgabe und ordnet Antworten den digitalen Feldern zu.'
    ),
    addExamPhotos: L('Add Exam Photos', 'Klausurfotos hinzufügen'),
    autoRotateStitch: L('Auto-Rotate & Stitch Booklet', 'Auto-Drehen & Heft zusammenfügen'),
    detectedPage: (page: number) => L(`Detected S. ${page}`, `Erkannt S. ${page}`),
    slotRotation: (slot: number, deg: number) => L(`Slot #${slot} · ${deg}°`, `Platz #${slot} · ${deg}°`),
    rotate: L('Rotate', 'Drehen'),
    stitchReady: (count: number) =>
      L(
        `Booklet aligned (Pages 1–${count} upright & ordered). Ready to map into Aufgabe boxes.`,
        `Heft ausgerichtet (Seiten 1–${count} aufrecht & sortiert). Bereit zur Zuordnung in Aufgabenfelder.`
      ),
    stitchClickFirst: L(
      'Click “Auto-Rotate & Stitch Booklet” to straighten sideways shots before grading.',
      '„Auto-Drehen & Heft zusammenfügen“ klicken, um Queraufnahmen vor der Bewertung zu richten.'
    ),
    mapAndGrade: L('Map Answers & Open Red-Pen Grader', 'Antworten zuordnen & Rotstift-Bewertung öffnen'),

    redPenClickTitle: (korrekturzeichen: string, penaltyFormatted: string) =>
      L(
        `${korrekturzeichen} (${penaltyFormatted} P.) - Click for red-pen note`,
        `${korrekturzeichen} (${penaltyFormatted} P.) – Rotstift-Notiz öffnen`
      ),
    answerAria: (aufgabeId: string) =>
      L(`Answer for Aufgabe ${aufgabeId}`, `Antwort für Aufgabe ${aufgabeId}`),
    printAnswerKey: (examTitle: string) =>
      L(`Answer Key - ${examTitle}`, `Lösungsschlüssel – ${examTitle}`),
  };
}

export type ProbeLekStrings = ReturnType<typeof getProbeLekStrings>;

export function getStrictExamPlaceholder(subjectId: string, languageMode: LanguageMode): string {
  const { L } = getProbeLekStrings(languageMode);
  const id = subjectId.toLowerCase();
  if (id === 'biology') {
    return 'Fachbegriffe nennen -> Struktur & Funktion verknüpfen -> Beispiel / Organ nennen -> Antwortsatz...';
  }
  if (id === 'german') {
    return 'Einleitung / Behauptung -> Begründung ("weil...") -> Beispiel oder Textstelle (S. ..., Z. ...) -> Fazit...';
  }
  if (id === 'english') {
    return L(
      'Topic sentence -> Evidence / example -> Check tense (for/since, Past Perfect) -> Concluding sentence...',
      'Topic sentence -> Beleg/Beispiel -> Zeitform prüfen (for/since, Past Perfect) -> Schlusssatz...'
    );
  }
  if (id === 'history' || id === 'politische_bildung') {
    return 'These / Einordnung -> Belege & Fachbegriffe -> Abwägung -> Begründetes Urteil...';
  }
  return L(
    'Geg: ... / Formula: ... / Rechnung mit Einheit / Antwort: ...',
    'Geg: ... / Formel: ... / Rechnung mit Einheit / Antwort: ...'
  );
}