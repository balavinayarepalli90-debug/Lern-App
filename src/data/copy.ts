import type { LangMode } from "../types/subjects";

const COPY = {
  gapBanner: {
    en: "Source gap · Zellatmung is missing from your Biology notes",
    de: "Quellenlücke · Zellatmung fehlt in deinen Biologie-Notizen",
  },
  gapReason: {
    en: "Why it helps your grade: tests often pair this for comparisons.",
    de: "Warum es zählt: In LEKs wird das oft zum Vergleich gefragt.",
  },
  preview: { en: "Preview", de: "Vorschau" },
  add: { en: "Add", de: "Hinzufügen" },
  skip: { en: "Skip", de: "Überspringen" },
  previewWarning: {
    en: "This fill-in will not replace your teacher's wording.",
    de: "Diese Ergänzung ersetzt nicht die Formulierung der Lehrkraft.",
  },
  afterAdd: {
    en: "Added. Flashcards and tutor citations can now use this topic.",
    de: "Hinzugefügt. Karteikarten und Tutor können das Thema nutzen.",
  },
  noTrusted: {
    en: "This topic looks thin. No trusted fill-in is ready yet.",
    de: "Das Thema wirkt dünn. Keine geprüfte Quelle verfügbar.",
  },
  emptySources: {
    en: "Add your worksheet or board photo for grounded citations.",
    de: "Arbeitsblatt oder Tafelfoto hinzufügen für echte Belege.",
  },
  ungrounded: {
    en: "Not grounded yet. Add your notes for citations.",
    de: "Noch ohne Quellen. Notizen für Belege hinzufügen.",
  },
  aiCitation: { en: "AI-added source", de: "KI-ergänzte Quelle" },
  classmate: { en: "Classmate catch-up", de: "Mitschüler-Notiz" },
  yourStep: { en: "Your step", de: "Dein Schritt" },
  recap: { en: "Must-know · Add these to the Spickzettel", de: "Merksatz · Auf den Spickzettel" },
  sharePrivacy: {
    en: "Messages after this share are not included. Grades are not included.",
    de: "Spätere Nachrichten und Noten sind nicht enthalten.",
  },
  examLock: {
    en: "Hints and new sources stay closed until the paper is handed in.",
    de: "Tipps und neue Quellen bleiben bis zur Abgabe gesperrt.",
  },
  demo: {
    en: "Demo reply. Add an API key for live tutoring.",
    de: "Demo-Antwort. API-Schlüssel für Live-Tutoring ergänzen.",
  },
  timetableEmpty: {
    en: "Add this week's lessons so Practice today follows your day.",
    de: "Stundenplan eintragen, damit Üben zum Tag passt.",
  },
  searchEmpty: {
    en: "Nothing in your notes yet. Try a Fachbegriff from the sheet.",
    de: "Nichts gefunden. Versuche einen Fachbegriff vom Blatt.",
  },
} as const;

export type CopyKey = keyof typeof COPY;

export function t(key: CopyKey, lang: LangMode): string {
  return lang === "DE" ? COPY[key].de : COPY[key].en;
}
