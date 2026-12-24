export type AppLang = 'en' | 'de';

export type AppDictKey =
  | "addGradeBtn"
  | "addGradeSub"
  | "addGradeTitle"
  | "addTestBtn"
  | "addTestTitle"
  | "allFolders"
  | "allSubjects"
  | "askBtn"
  | "calAdd"
  | "calAllShownHint"
  | "calEmptyDay"
  | "calToday"
  | "cancelBtn"
  | "categoryLabel"
  | "chatHistory"
  | "clearChatBtn"
  | "clearHistBtn"
  | "closeBtn"
  | "composerPlaceholder"
  | "customWeightLabel"
  | "dateLabel"
  | "deleteBtn"
  | "deleteFolderBtn"
  | "exportBtn"
  | "globalSubjectCleared"
  | "globalSubjectToast"
  | "gradesEmpty"
  | "groupTools"
  | "heroGreeting"
  | "modeQuick"
  | "modeStep"
  | "navBoard"
  | "navFocus"
  | "navHome"
  | "navLibrary"
  | "navNotes"
  | "navPlan"
  | "navProbe"
  | "navQuiz"
  | "navSettings"
  | "navSpick"
  | "navTeacher"
  | "needsExam"
  | "newChat"
  | "newFolderBtn"
  | "newFolderTitle"
  | "noFoldersMsg"
  | "overallAvg"
  | "planClassDesc"
  | "planClassPill"
  | "planCurrentPill"
  | "planDeskDesc"
  | "planFocusDesc"
  | "planPopularPill"
  | "planPreviewPill"
  | "planPricePlaceholder"
  | "planScholarDesc"
  | "plansHeading"
  | "plansSub"
  | "plansTab"
  | "predicted"
  | "prepDesc"
  | "prepKicker"
  | "prepNextPreview"
  | "prepPlaceholderNote"
  | "prepPreviewBtn"
  | "prepResetBtn"
  | "prepStartBtn"
  | "prepStep1Meta"
  | "prepStep1Title"
  | "prepStep2Meta"
  | "prepStep2Title"
  | "prepStep3Meta"
  | "prepStep3Title"
  | "prepStep4Meta"
  | "prepStep4Title"
  | "prepStepsReady"
  | "prepTitle"
  | "prepToastPreview"
  | "previewSignIn"
  | "quickJump"
  | "quizModePractice"
  | "quizModePrep"
  | "recentHeading"
  | "resetAllBtn"
  | "resetWidgetsBtn"
  | "saveGradeBtn"
  | "saveBtn"
  | "calSaveBtn"
  | "gradeCatExam"
  | "gradeCatOral"
  | "gradeCatQuiz"
  | "gradeCatHomework"
  | "gradeCatCustom"
  | "gradeValue16"
  | "gradeValue015"
  | "folderNameLabel"
  | "folderCodeLabel"
  | "sbAutohide"
  | "sbDesc"
  | "sbIcons"
  | "sbLabel"
  | "sbPinned"
  | "secAppearTitle"
  | "secGradeTitle"
  | "secPrivacyTitle"
  | "signIn"
  | "signOut"
  | "subjectLabel"
  | "tabCalendar"
  | "tabGrades"
  | "tabTests"
  | "testsEmpty"
  | "testsPast"
  | "testsUpcoming"
  | "themeDark"
  | "themeLight"
  | "themeSystem"
  | "titleLabel"
  | "todayPlan"
  | "totalCredits"
  | "typeEvent"
  | "typeTest"
  | "unassignedLabel"
  | "uploadBtn"
  | "uploadModalTitle"
  | "wbClear"
  | "wbEraser"
  | "wbHand"
  | "wbHighlighter"
  | "wbPen"
  | "weekdays"
  | "widgetExam"
  | "widgetFocus"
  | "widgetRecent"
  | "widgetNote"
  | "widgetProgress"
  | "widgetSubject"
  | "tutorWeb"
  | "planDeskName"
  | "planFocusName"
  | "planScholarName"
  | "planClassName";

const I18N = {
  "en": {
    "newChat": "New Chat",
    "navHome": "Tutor",
    "navLibrary": "Chat Library",
    "navNotes": "Notes & PDFs",
    "groupTools": "Study Tools",
    "navBoard": "Whiteboard",
    "navQuiz": "Quizzes & Cards",
    "navPlan": "Study Plan",
    "navSpick": "Spickzettel",
    "navFocus": "Focus Timer",
    "navProbe": "Probe-LEK",
    "navTeacher": "Teacher DNA",
    "navSettings": "Settings",
    "heroGreeting": "What are you up to?",
    "askBtn": "Ask",
    "recentHeading": "Recent threads",
    "todayPlan": "Today's plan",
    "quickJump": "Subjects"
  },
  "de": {
    "newChat": "Neuer Chat",
    "navHome": "Tutor",
    "navLibrary": "Chat-Verlauf",
    "navNotes": "Notizen & PDFs",
    "groupTools": "Lernwerkzeuge",
    "navBoard": "Whiteboard",
    "navQuiz": "Quiz & Karten",
    "navPlan": "Lernplan",
    "navSpick": "Spickzettel",
    "navFocus": "Fokus-Timer",
    "navProbe": "Probe-LEK",
    "navTeacher": "Teacher DNA",
    "navSettings": "Einstellungen",
    "heroGreeting": "Was steht heute an?",
    "askBtn": "Fragen",
    "recentHeading": "Letzte Chats",
    "todayPlan": "Heutiger Plan",
    "quickJump": "Fächer"
  }
} as const;

const EXTRA_I18N = {
  "en": {
    "chatHistory": "Chat History",
    "signIn": "Sign In",
    "signOut": "Sign out",
    "composerPlaceholder": "Ask across your notes, PDFs, or the web...",
    "modeStep": "Step-by-Step",
    "modeQuick": "Quick",
    "allFolders": "← All folders",
    "newFolderBtn": "+ New Folder",
    "deleteFolderBtn": "Delete folder",
    "uploadBtn": "+ Upload",
    "noFoldersMsg": "No folders yet. Create one for each subject you need.",
    "unassignedLabel": "Unassigned notes & PDFs",
    "wbHand": "Hand",
    "wbPen": "Pen",
    "wbHighlighter": "Highlighter",
    "wbEraser": "Eraser",
    "wbClear": "Clear",
    "tabCalendar": "Calendar",
    "tabTests": "Tests",
    "tabGrades": "Grades",
    "addGradeBtn": "+ Add Grade",
    "addGradeTitle": "Add grade",
    "addGradeSub": "Stored locally. Updates your weighted average and predicted grade automatically.",
    "saveGradeBtn": "Save grade",
    "saveBtn": "Save",
    "calSaveBtn": "Save",
    "gradeCatExam": "Written exam / LEK · 2.0",
    "gradeCatOral": "Oral / class · 1.5",
    "gradeCatQuiz": "Quiz / test · 1.0",
    "gradeCatHomework": "Homework / project · 0.5",
    "gradeCatCustom": "Custom weight",
    "gradeValue16": "Grade (1–6)",
    "gradeValue015": "Points (0–15)",
    "folderNameLabel": "Name",
    "folderCodeLabel": "Code",
    "gradesEmpty": "No grades yet. Tell Zeno in chat or add one here.",
    "overallAvg": "Overall average",
    "totalCredits": "Total credits",
    "predicted": "Prediction",
    "needsExam": "Needs 1 exam",
    "subjectLabel": "Subject",
    "titleLabel": "Title",
    "categoryLabel": "Category & weight",
    "customWeightLabel": "Custom weight (optional)",
    "dateLabel": "Date",
    "plansTab": "Plans",
    "plansHeading": "Plans",
    "plansSub": "Current preview: Desk. Plans and prices are coming soon. No checkout or billing yet.",
    "planCurrentPill": "Current preview",
    "planPopularPill": "Most popular",
    "planPreviewPill": "Preview tier",
    "planClassPill": "School / Family",
    "planPricePlaceholder": "Price coming soon",
    "planDeskDesc": "Custom subject folders, local Notes & PDFs, basic AI chat, Calendar, Tests & Whiteboard.",
    "planFocusDesc": "Unlimited uploads & silent AI database, Encyclopedia PDF page citations, A4 Spickzettel Studio, Grade & credit predictions.",
    "planScholarDesc": "Probe-LEK exam predictor & rubric grading, Teacher DNA patterns, unlimited multi-topic Whiteboard boards, priority tutor speed.",
    "planClassDesc": "Multi-student seats, shared subject folders, school-safe privacy controls (DSGVO Art. 8), teacher/parent overview.",
    "calToday": "Today",
    "calAdd": "+ Add",
    "typeEvent": "Event",
    "typeTest": "Test",
    "addTestBtn": "+ Add Test",
    "uploadModalTitle": "Upload & Index",
    "newFolderTitle": "New subject folder",
    "addTestTitle": "Add test",
    "sbPinned": "Pinned",
    "sbIcons": "Icons only",
    "sbAutohide": "Auto-hide",
    "sbLabel": "Sidebar behavior",
    "sbDesc": "Choose whether the desktop sidebar stays pinned, shows icons only, or auto-hides.",
    "themeSystem": "System",
    "themeLight": "Light",
    "themeDark": "Dark",
    "exportBtn": "Export settings JSON",
    "clearHistBtn": "Clear chat history",
    "resetWidgetsBtn": "Reset home widgets",
    "resetAllBtn": "Reset all defaults",
    "previewSignIn": "Preview Signed-In (Fresh Account)",
    "closeBtn": "Close",
    "cancelBtn": "Cancel",
    "deleteBtn": "Delete",
    "clearChatBtn": "Clear chat",
    "secGradeTitle": "Grade & School Profile",
    "secAppearTitle": "Appearance & Accessibility",
    "secPrivacyTitle": "Privacy & Data",
    "calEmptyDay": "Nothing planned for this day.",
    "testsEmpty": "No tests yet. Add one here or pick a day in Calendar.",
    "testsUpcoming": "Upcoming",
    "testsPast": "Past",
    "quizModePractice": "Practice",
    "quizModePrep": "Test Prep Plan",
    "prepKicker": "EXAM READINESS",
    "prepTitle": "Test Prep Plan",
    "prepDesc": "Four quiet steps to feel ready before your next test.",
    "prepNextPreview": "Next Test · Preview",
    "prepStepsReady": "{n} / 4 steps ready",
    "prepStep1Title": "Warm-Up Recall",
    "prepStep1Meta": "5 quick terms, ~3 min",
    "prepStep2Title": "Core Concepts Quiz",
    "prepStep2Meta": "8 mixed questions, ~6 min",
    "prepStep3Title": "Weak-Spot Review",
    "prepStep3Meta": "retries missed items, ~4 min",
    "prepStep4Title": "Mini Mock Test",
    "prepStep4Meta": "timed exam-style run, ~10 min",
    "prepStartBtn": "Start",
    "prepPreviewBtn": "Preview",
    "prepPlaceholderNote": "Preview plan placeholder",
    "prepResetBtn": "Reset checks",
    "prepToastPreview": "Previewing {step}",
    "allSubjects": "All subjects",
    "calAllShownHint": "All subjects shown",
    "globalSubjectToast": "Workspace set to {subject}",
    "globalSubjectCleared": "Showing all subjects",
    "weekdays": [
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun"
    ],
    "widgetExam": "Exam",
    "widgetFocus": "Focus",
    "widgetRecent": "Recent",
    "widgetNote": "Note",
    "widgetProgress": "Progress",
    "widgetSubject": "Subject",
    "tutorWeb": "Web",
    "planDeskName": "Desk",
    "planFocusName": "Focus",
    "planScholarName": "Scholar",
    "planClassName": "Class"
  },
  "de": {
    "chatHistory": "Chatverlauf",
    "signIn": "Anmelden",
    "signOut": "Abmelden",
    "composerPlaceholder": "Frag deine Notizen, PDFs oder das Web...",
    "modeStep": "Schritt für Schritt",
    "modeQuick": "Kurz",
    "allFolders": "← Alle Ordner",
    "newFolderBtn": "+ Neuer Ordner",
    "deleteFolderBtn": "Ordner löschen",
    "uploadBtn": "+ Hochladen",
    "noFoldersMsg": "Noch keine Ordner. Erstelle für jedes Fach einen eigenen Ordner.",
    "unassignedLabel": "Nicht zugeordnete Notizen & PDFs",
    "wbHand": "Hand",
    "wbPen": "Stift",
    "wbHighlighter": "Marker",
    "wbEraser": "Radierer",
    "wbClear": "Leeren",
    "tabCalendar": "Kalender",
    "tabTests": "Klausuren",
    "tabGrades": "Noten",
    "addGradeBtn": "+ Note hinzufügen",
    "addGradeTitle": "Note hinzufügen",
    "addGradeSub": "Lokal gespeichert. Aktualisiert Durchschnitt und Prognose automatisch.",
    "saveGradeBtn": "Note speichern",
    "saveBtn": "Speichern",
    "calSaveBtn": "Speichern",
    "gradeCatExam": "Schriftlich / LEK · 2,0",
    "gradeCatOral": "Mündlich / Klasse · 1,5",
    "gradeCatQuiz": "Quiz / Test · 1,0",
    "gradeCatHomework": "Hausaufgabe / Projekt · 0,5",
    "gradeCatCustom": "Eigenes Gewicht",
    "gradeValue16": "Note (1–6)",
    "gradeValue015": "Punkte (0–15)",
    "folderNameLabel": "Name",
    "folderCodeLabel": "Kürzel",
    "gradesEmpty": "Noch keine Noten. Sag es Zeno im Chat oder füge hier eine hinzu.",
    "overallAvg": "Gesamtschnitt",
    "totalCredits": "Leistungspunkte gesamt",
    "predicted": "Prognose",
    "needsExam": "1 Klausur offen",
    "subjectLabel": "Fach",
    "titleLabel": "Titel",
    "categoryLabel": "Kategorie & Gewicht",
    "customWeightLabel": "Eigenes Gewicht (optional)",
    "dateLabel": "Datum",
    "plansTab": "Pläne",
    "plansHeading": "Pläne",
    "plansSub": "Aktuelle Vorschau: Desk. Tarife und Preise folgen in Kürze. Noch kein Checkout und keine Abrechnung.",
    "planCurrentPill": "Aktuelle Vorschau",
    "planPopularPill": "Beliebt",
    "planPreviewPill": "Vorschau-Tarif",
    "planClassPill": "Schule / Familie",
    "planPricePlaceholder": "Preis folgt in Kürze",
    "planDeskDesc": "Eigene Fachordner, lokale Notizen & PDFs, Basis-KI-Chat, Kalender, Tests & Whiteboard.",
    "planFocusDesc": "Unbegrenzte Uploads & stille KI-Datenbank, Lexikon-PDF-Seitenzitate, A4 Spickzettel Studio, Noten- & Credit-Prognosen.",
    "planScholarDesc": "Probe-LEK-Vorhersage & Bewertungsraster, Teacher-DNA-Muster, unbegrenzte Whiteboard-Boards, höhere Tutor-Geschwindigkeit.",
    "planClassDesc": "Mehrere Schülerplätze, geteilte Fachordner, schulsicherer Datenschutz (DSGVO Art. 8), Lehrer-/Eltern-Übersicht.",
    "calToday": "Heute",
    "calAdd": "+ Neu",
    "typeEvent": "Termin",
    "typeTest": "Test",
    "addTestBtn": "+ Test hinzufügen",
    "uploadModalTitle": "Hochladen & Indizieren",
    "newFolderTitle": "Neuer Fachordner",
    "addTestTitle": "Test hinzufügen",
    "sbPinned": "Angeheftet",
    "sbIcons": "Nur Symbole",
    "sbAutohide": "Auto-Ausblenden",
    "sbLabel": "Seitenleiste",
    "sbDesc": "Lege fest, ob die Desktop-Seitenleiste offen bleibt, nur Symbole zeigt oder ausblendet.",
    "themeSystem": "System",
    "themeLight": "Hell",
    "themeDark": "Dunkel",
    "exportBtn": "Einstellungen exportieren",
    "clearHistBtn": "Chatverlauf leeren",
    "resetWidgetsBtn": "Startseiten-Widgets zurücksetzen",
    "resetAllBtn": "Alles zurücksetzen",
    "previewSignIn": "Angemeldet testen (Neues Konto)",
    "closeBtn": "Schließen",
    "cancelBtn": "Abbrechen",
    "deleteBtn": "Löschen",
    "clearChatBtn": "Chat leeren",
    "secGradeTitle": "Klasse & Schulprofil",
    "secAppearTitle": "Darstellung & Barrierefreiheit",
    "secPrivacyTitle": "Datenschutz & Daten",
    "calEmptyDay": "Für diesen Tag ist nichts geplant.",
    "testsEmpty": "Noch keine Tests. Füge hier einen hinzu oder wähle einen Tag im Kalender.",
    "testsUpcoming": "Bevorstehend",
    "testsPast": "Vergangen",
    "quizModePractice": "Üben",
    "quizModePrep": "Test-Lernplan",
    "prepKicker": "PRÜFUNGSVORBEREITUNG",
    "prepTitle": "Test-Lernplan",
    "prepDesc": "Vier ruhige Schritte für einen klaren Kopf vor dem nächsten Test.",
    "prepNextPreview": "Nächster Test · Vorschau",
    "prepStepsReady": "{n} / 4 Schritte bereit",
    "prepStep1Title": "Aufwärm-Abfrage",
    "prepStep1Meta": "5 schnelle Begriffe, ca. 3 Min.",
    "prepStep2Title": "Grundlagen-Quiz",
    "prepStep2Meta": "8 gemischte Fragen, ca. 6 Min.",
    "prepStep3Title": "Schwachstellen-Check",
    "prepStep3Meta": "wiederholt Fehler, ca. 4 Min.",
    "prepStep4Title": "Mini-Probetest",
    "prepStep4Meta": "zeitbegrenzter Durchlauf, ca. 10 Min.",
    "prepStartBtn": "Starten",
    "prepPreviewBtn": "Vorschau",
    "prepPlaceholderNote": "Vorschau des Lernplans",
    "prepResetBtn": "Zurücksetzen",
    "prepToastPreview": "Vorschau: {step}",
    "allSubjects": "Alle Fächer",
    "calAllShownHint": "Alle Fächer angezeigt",
    "globalSubjectToast": "Bereich auf {subject} gestellt",
    "globalSubjectCleared": "Alle Fächer angezeigt",
    "weekdays": [
      "Mo",
      "Di",
      "Mi",
      "Do",
      "Fr",
      "Sa",
      "So"
    ],
    "widgetExam": "Prüfung",
    "widgetFocus": "Fokus",
    "widgetRecent": "Zuletzt",
    "widgetNote": "Notiz",
    "widgetProgress": "Fortschritt",
    "widgetSubject": "Fach",
    "tutorWeb": "Web",
    "planDeskName": "Desk",
    "planFocusName": "Focus",
    "planScholarName": "Scholar",
    "planClassName": "Class"
  }
} as const;

const WIDGET_LABEL_KEYS: Record<string, AppDictKey> = {
  exam: 'widgetExam',
  focus: 'widgetFocus',
  recent: 'widgetRecent',
  note: 'widgetNote',
  progress: 'widgetProgress',
  subject: 'widgetSubject',
};

export function widgetLabel(lang: AppLang, id: string): string {
  const key = WIDGET_LABEL_KEYS[id];
  return key ? t(lang, key) : id;
}

type DictValue = string | readonly string[];

export const APP_DICT: Record<AppLang, Record<string, DictValue>> = {
  en: { ...I18N.en, ...EXTRA_I18N.en },
  de: { ...I18N.de, ...EXTRA_I18N.de },
};

export function t(
  lang: AppLang,
  key: AppDictKey,
  vars?: Record<string, string | number>
): string {
  const l = lang === 'de' ? 'de' : 'en';
  const raw = APP_DICT[l][key] ?? APP_DICT.en[key];
  if (raw === undefined) return key;
  let s = Array.isArray(raw) ? raw.join(', ') : String(raw);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.split('{' + k + '}').join(String(v));
    }
  }
  return s;
}

export function weekdaysShort(lang: AppLang): string[] {
  const w = APP_DICT[lang].weekdays;
  return Array.isArray(w)
    ? w.map(String)
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
}
