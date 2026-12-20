import type { RealTeacherCardProfile } from '../types/study';

/**
 * Classroom-grounded Grade 8 Gymnasium Teacher DNA & Habits dataset.
 * Extracted from returned-paper patterns (strictly anonymized — zero student, school, class, or teacher PII).
 *
 * STRICT ATTRIBUTION RULE:
 * Teacher role label is set ONLY when printed or signed on the returned paper.
 * Otherwise `teacher` is null and the card displays the subject only.
 */

export const TEACHER_DNA_METADATA = {
  schema: 'lernheft-teacher-dna-v1',
  school: 'Gymnasium',
  klasse: 'Grade 8',
  student: '',
  builtFrom: '29 readable returned-paper photos (anonymized)',
  pdfAssetUrl: '/assets/aistudio/Lehrergewohnheiten_und_LEK-Predictor_9ee05d31.pdf',
  jsonAssetUrl: '/assets/aistudio/Lehrer-DNA_LEK-Predictor_6d1b8113.json',
  rule: 'Teacher label is shown only when a teacher signed or printed the paper. Otherwise teacher is null and the card displays the subject only.',
  emptyUploads:
    'Blank placeholder photos were skipped and not graded.',
  globalPredictorBanner:
    'Schreib den letzten Teil der Aufgabe hin, benutz das Wort aus dem Heft, und gib die kleine Kasse nicht her. Auf diesen Blättern entscheidet das die Note öfter als ein fehlendes Kapitel.',
  top3Habits: [
    {
      id: 'habit-last-part',
      titleDe: 'Den letzten Pflichtteil schreiben, bevor du abgibst.',
      titleEn: 'Write the final mandatory part before handing in.',
      detailDe:
        'Lies den Operator und zähle die Teile an den Fingern (zwei Protokolle, zwei Folgen, Rechenweg + Antwortsatz, Bitte + Gruß). Der teuerste Fehler in PB, Biologie, Mathe und WAT.',
      subjects: ['Politische Bildung', 'Biologie', 'Mathematik', 'WAT', 'Deutsch'],
      occurrences: 7,
    },
    {
      id: 'habit-class-word',
      titleDe: 'Das Wort aus dem Unterricht benutzen, nicht den Satz von zu Hause.',
      titleEn: 'Use exact class terminology & definitions, never everyday phrasing.',
      detailDe:
        'Definitionsaufgaben (WAT), Protokoll-Genauigkeit („3 Tropfen“ statt „etwas“) und Bio-Fachwörter („welche?“) prüfen das Heft-Wort. Kluge Alltagssätze geben oft 0 oder 0,5 P.',
      subjects: ['WAT', 'Biologie', 'Deutsch', 'Politische Bildung'],
      occurrences: 6,
    },
    {
      id: 'habit-small-change',
      titleDe:
        'Die kleine Kasse nicht hergeben: Einheit, Vorzeichen, Rundung, for/since, Rechtschreibung, Komma, genaue Zahl statt etwas.',
      titleEn:
        'Protect the "small change": units, signs, rounding, for/since, spelling, commas, exact numbers.',
      detailDe:
        'Entscheidet zwischen 2+ und 1 in Physik (19/20 vs. 19,5/20), zwischen Teilnote 3 und 5 in Deutsch, und hat im WAT die Rechtschreibzeile auf 0/1 gesetzt.',
      subjects: ['Physik', 'Mathematik', 'Deutsch', 'Englisch', 'WAT', 'Biologie'],
      occurrences: 9,
    },
  ],
  doNotWeight: [
    '„Super!“ neben einer 2 ist ein Lob für die Arbeit, keine Korrektur der Note (39,5/45 bleibt 2).',
    'Gedrucktes „Viel Erfolg“ auf dem Aufgabenblatt ist kein Korrekturkommentar.',
    'Ein Haken (✓) auf einer Teilaufgabe hebt die Gesamtnote nicht an.',
  ],
  crossSubjectWeights: [
    {
      signal: 'Zweiter Teil, letzte Folge, zweites Protokoll, Rechenweg, Antwortsatz',
      weight: 'sehr hoch',
      why: 'Hat aus einer möglichen 2 eine 5 gemacht, eine 8/8-Teilaufgabe nicht gerettet, und in Mathe/WAT die Schlusszeile gekostet.',
    },
    {
      signal: 'Fachwort statt Alltagswort, Zahl statt „etwas“',
      weight: 'hoch',
      why: 'Protokoll-Genauigkeit bleibt bei 0,5; Biologie schreibt „welche?“; WAT gibt 0 ohne Unterrichtsdefinition.',
    },
    {
      signal: 'Inhalt und Sprache getrennt simulieren (Zwei Kassen)',
      weight: 'hoch',
      why: 'Deutsch-Gesamt 3+ bei fachlicher Teilnote 2, weil Korrektheit 5 ist. WAT: Ausdruck 1/1, Rechtschreibung 0/1.',
    },
    {
      signal: 'Notenspiegel des Blattes, nicht weiche 90 % = 1',
      weight: 'hoch',
      why: 'Physik: 1 erst ab 19,5/20 (97,5 %). Mathematik: 1 erst ab 43,5/45 (96,7 %) und 72/75 (96 %).',
    },
    {
      signal: 'Skizze mit Lineal & Beschriftung, Pfeil mit Namen',
      weight: 'hoch (Bio & Physik)',
      why: 'Skizze 0 trotz sonst 2− im Bio-Protokoll. Kraftpfeil ohne Namen zählt in Physik nicht.',
    },
    {
      signal: 'Gliederung, Datum, farbige Selbstkontrolle (SOL)',
      weight: 'hoch (Mathe, SOL)',
      why: '1/4 Gliederung und 5/9 Kontrolle sind genau der Abstand zwischen 67,5 und der 1 ab 72.',
    },
    {
      signal: 'Lob, Smiley, „Super!“',
      weight: 'Gewicht 0',
      why: 'Steht neben einer 2. Ändert den gedruckten Notenspiegel nicht.',
    },
  ],
} as const;

export const REAL_TEACHER_PROFILES: Record<string, RealTeacherCardProfile> = {
  'physics-default': {
    id: 'physics-default',
    teacher: 'Physics Teacher',
    subject: 'Physik',
    nameOnPaper: true,
    gradesSeen: ['LEK 1 Mechanik 21/22, Note 2+', 'Test Kräfte 19/20, Note 2+'],
    highLikelihood:
      'Flaschenzug n, F, s. F = m·g mit richtiger Zehnerstelle. D = F/s aus der Tabelle. Kraftpfeile mit Namen. Resultierende als Satz.',
    medium:
      'Maßstab 1 N = 3 cm. Umrechnung N/g und N/kg. Zwei Kräfte: Betrag und Richtung.',
    wildcard:
      'Feste und lose Rolle im selben Bild, spart Kraft und lenkt um als zwei Eigenschaften.',
    traps: [
      '19/20 für eine 1 halten (Spiegel: Note 1 erst ab 19,5/20!)',
      'Faktor 10 oder 1000 daneben (Umrechnung N/g und N/kg)',
      'Pfeil an die falsche Eigenschaft bei fester/loser Rolle',
      '60 kg als 60 N statt 600 N (Faktor 10 bei F = m · g)',
      'Resultierende nicht beschriftet oder ohne Satz',
    ],
    freePoints: [
      'Erst die Zeichnung beschriften (n zählen), dann rechnen',
      'Zuordnung Feder-Sätze war voll (3/3)',
      'Benannte Alltags-Pfeile (Muskel-, Gewichts-, Federkraft) waren voll (3/3)',
    ],
    operators: ['Berechne', 'Ordne zu', 'Zeichne', 'Begründe'],
    curve:
      'Auf dem Kräfte-Test gedruckt: Note 1 ab 19,5/20 (97,5 %), Note 2 ab 16 (80 %), Note 3 ab 12 (60 %), Note 4 ab 9 (45 %), Note 5 ab 3,5 (17,5 %).',
    marginCodes: ['✓ pro Teilschritt', '0,5 Teilpunkte', 'F (Folgefehler)', 'Einheit!'],
    halfPointHabit:
      'Haken pro Teilschritt. Falsche Zahl wird ersetzt, der Weg bleibt. Folgefehler danach noch anrechenbar (z. B. 2,5/3 bei einer Umrechnung).',
    lastMandatoryPart: 'Einheit in Rechnung & Antwortsatz sowie der Satz zur Resultierenden.',
    nightBeforeSummary:
      'Erst beschriften, dann rechnen. n, F, s. F = m·g mit Faktor 10. D = F/s aus der Tabelle. Pfeilname. Resultierende als Satz. Einheiten. Zur 1 fehlt auf diesem Spiegel fast nichts — den einen Umrechnungsfehler suchen!',
    predictorDrills: [
      '60 kg in Newton (Falle: 60 N statt 600 N) — Folgefehler danach sauber anrechnen.',
      'Flaschenzug: erst n aus der Zeichnung zählen, dann F/n und s·n berechnen.',
      'Zwei Rollen: jede Eigenschaft („spart Kraft“, „lenkt um“) an eine eigene Box binden.',
      'Feder-Tabelle mit drei Messpaaren: D = F/s dreimal aus der Tabelle belegen.',
      'Fünf Kräfte umrechnen (1 N in g, 38,4 N in kg) — Faktor-1000-Check!',
      'Notenspiegel-Check: 19/20 = Note 2+ vs. 19,5/20 = Note 1.',
    ],
  },
  'math-default': {
    id: 'math-default',
    teacher: 'Math Teacher',
    subject: 'Mathematik',
    nameOnPaper: true,
    context: 'Klasse 7 → 8 (Cornelsen: Lineare Funktionen, Kreise/Winkel/Dreiecke, Rationale Zahlen)',
    gradesSeen: [
      'Klasse 7 Rationale Zahlen 39,5/45, Form 1,5/2, Note 2, „Super!“',
      'LEK 2 Lineare Funktionen 3/10 (Wertetabelle ✓, Punktprobe fehlte)',
      'LEK 3 Lineare Funktionen Aufgabe 1: 6/6 (Steigung, y-Achsenabschnitt, Nullstelle)',
      'LEK 4 Lineare Funktionen (BER-Flugzeug) 10/16, Note 3−',
      'SOL Mitarbeit 67,5/75 (3× SOL-Note 2), Gesamt 2,00',
    ],
    highLikelihood:
      'Lineare Funktionen komplett (f(x)=mx+n, Punktprobe als Satz, Nullstelle, h(t)=−300t+15.000 mit Rechenweg) UND Kreise/Winkel/Dreiecke (U=2πr, A=πr², Sektor α/360, Satz des Thales, Dreiecksungleichung a+b>c).',
    medium:
      'Passante/Tangente/Sekante, Winkelarten (0°–360°), α+β+γ=180°, besondere Dreiecke (gleichseitig/gleichschenklig/rechtwinklig), Koordinaten & Spiegelung, SOL-Form (Überschrift/Datum/farbige Kontrolle).',
    wildcard:
      'Graph und Rechnung fragen dasselbe (LEK 4) ODER Rückwärtsrechnen beim Kreis (r = √(A/π) aus A = 100 cm² ≈ 5,64 cm).',
    traps: [
      'Plus statt Minus bei einer sinkenden Größe (h(t) = −300t + 15.000; h(16) = 10.200 m, nicht −3.300)',
      'Punktprobe ohne Antwortsatz (LEK 2: 3/10 trotz richtiger Wertetabelle — y = 3,2·8 = 25,6 ≠ 5 ⇒ liegt nicht auf der Geraden!)',
      'Note 1 erst ab ~96–97 % erwarten (43,5/45 bzw. 72/75 — 39,5/45 ist Note 2 trotz „Super!“)',
      'Leere Kontrollkästchen auf dem Cornelsen-Bogen (A4 Kontrolle mit farbigem Stift 5/9) & fehlende Gliederung (D1: 1/4)',
      'Ergebnis nur vom Graphen abgelesen ohne Rechnung („Rechenweg?“ neben 9.150 m)',
      'Dreiecksungleichung nur einmal statt alle drei Summen prüfen (3, 4, 8 scheitert an 3 + 4 = 7 ≯ 8)',
    ],
    freePoints: [
      'Merkkästen (6/6), Basisaufgaben (15/15) & Fortgeschrittene (10/10) waren auf dem SOL-Bogen komplett voll',
      'Nullstelle mit Probe (LEK 3 Aufgabe 1: 6/6) und Wertetabelle (LEK 2: 4/4 Haken)',
      'Rechenweg neben jedes abgelesene Ergebnis schreiben + vollständiger Schlusssatz mit Einheit',
    ],
    operators: ['Berechne', 'Prüfe rechnerisch', 'Zeichne', 'Lies ab', 'Stelle die Gleichung auf'],
    curve:
      'Klasse 7: Note 1 nur 43,5–45/45 (96,7 %), Note 2 ab 36 (80 %). SOL: Note 1 ab 72/75 (96 %), Note 2 von 60–71,5. 67,5 ist 2,00. „Super!“ hebt die Note nicht an.',
    marginCodes: ['Rechenweg?', '0,5 Schritte', 'Vorzeichen gestrichen', 'Form 1,5/2', 'Kreis um Note'],
    halfPointHabit:
      '8,5 und 12,5 und 4,5 und 66,5. „Rechenweg?“ steht am Rand, wenn der Weg fehlt. Vorzeichen wird gestrichen, der folgende richtige Weg bleibt.',
    lastMandatoryPart: 'Gleichung → Einsetzen → Satz mit Einheit & Rundungsangabe (plus Überschrift/Datum/farbige Kontrolle im Heft).',
    nightBeforeSummary:
      'Vorzeichen sinkender Größen (−300t). Punktprobe mit Satz (25,6 ≠ 5). Jeder Ablesepunkt plus Rechenweg. Kreis (2πr, πr², α/360, Thales 90°) & Dreiecksungleichung (a+b>c). Im Heft: Überschrift, Datum, Stunde & farbig korrigieren. Note 1 erst ab ~96,5 %.',
    predictorDrills: [
      'BER-Flugzeug h(t) = 15.000 − 300t: h(16)=10.200 m, 3 km ⇒ t=40 min, 9.150 m ⇒ t=19,5 min mit Rechenweg.',
      'Punktprobe wie LEK 2: Prüfe P(8|5) für y = 3,2x (3,2·8 = 25,6 ≠ 5) und schreibe den Antwortsatz.',
      'Kreis rückwärts: Aus A = 100 cm² berechne r = √(100/π) ≈ 5,64 cm und Sektor A_α = (α/360)·πr².',
      'Dreiecksungleichung: Prüfe 3 cm, 4 cm, 8 cm vs. 3 cm, 4 cm, 5 cm und benenne die Dreiecksart.',
      'SOL-Formcheck: 66,5 + 1 Zusatz = 67,5 vs. 72 für Note 1 (D1 Gliederung 1/4 & A4 farbige Kontrolle 5/9 holen!).',
    ],
  },
  'german-default': {
    id: 'german-default',
    teacher: 'German Teacher',
    subject: 'Deutsch',
    nameOnPaper: true,
    context: 'Argumentieren (Debatte 34 P./Note 2, Blog, Brief-KA) & Fontane „Unterm Birnbaum“',
    gradesSeen: [
      'Debatte „Machen Smartphones einsam?“: 34 P. (80 %), Note 2 („vages Eingangsstatement“)',
      'KA Brief: Fachlich 60 %, Teilnote 2',
      'Ausdruck 11 Punkte, Teilnote 3 · Korrektheit 7 Punkte, Teilnote 5 → Gesamt 3+',
    ],
    highLikelihood:
      'Argumentieren nach 3-B-Regel (Behauptung, Begründung, Beispiel + Materialbezug M1–M3, Redemittel, Schluss mit Bitte) UND Fontane „Unterm Birnbaum“ (Innerer Monolog Ich-Form/Präsens, Charakterisierung, Dialog Geelhaar/Jeschke, Novellenmerkmale).',
    medium:
      'Redemittel aus dem Klassenblatt gezielt einsetzen („Ein weiterer wichtiger Aspekt ist…“, „daran anschließend…“), auktorialer Erzähler (LB S/125 Z. 50–55), Dialekt-Lautregeln (LB S/130).',
    wildcard:
      'Diagrammzahl aus M3 (166 Min / 278 Min) aktiv im Argument verwerten ODER Inneren Monolog von Abel durchgehend in Ich-Form & Präsens halten ohne „er“-Wechsel oder Englisch.',
    traps: [
      'Argument mit Beispiel, aber ohne Bezug (M1/M2) oder Wertung (oder vages Eingangsstatement in der Debatte)',
      '„das“ statt Konjunktion „dass“ („Ich hoffe, dass mein Plan funktioniert“) & kleingeschriebene Nomen (Zeit, Lehrer, Probleme)',
      'Doppelte Verben / Endungsfehler („hilft mir helfen“, „Er hat weiß“) ziehen Korrektheit in Teilnote 5',
      'Englische Ausrufe im deutschen Aufsatz („proud“, „LET’S GO“) & Wechsel von Ich-Form zu „er“ im Inneren Monolog',
      'Grußformel („Liebe Grüße“) ohne konkrete Bitte an die Schulleitung',
    ],
    freePoints: [
      'Einleitung mit Aufhänger, Leitfrage, Position, Überleitung war „gut“; Gliederung (2/2) & Lesbarkeit (1/1) voll',
      'Starke Gegenargumente (in Debatte & KA) + klare 3-B-Absätze (1 Idee + 1 konkretes Beispiel)',
      '5 Minuten Endkontrolle nur auf: das/dass, Nomen-Großschreibung, doppelte Verben & Redemittel',
    ],
    operators: [
      'argumentierender Brief',
      '3-B-Regel (BBB-3)',
      'Gegenargument & Entkräftung',
      'Materialbezug (M1–M3)',
      'Charakterisierung',
      'Innerer Monolog',
    ],
    curve:
      'Sprachbogen gedruckt: 15/14 = 1 (96 %), 13/12 = 2 (80 %), 11–9 = 3 (60 %), 8 = 4 (45 %), 7–3 = 5 (16 %). Debatte: 39=95%=1, 34=80%=2, 27=65%=3.',
    marginCodes: ['R Rechtschreibung', 'G Grammatik', 'A Ausdruck', 'Baustein-Namen am Rand', 'vages Eingangsstatement'],
    halfPointHabit:
      'Inhalt als Urteil pro Baustein (gut, noch gut, fehlt). Sprache in eigenen Tabellen (Ausdruck & Korrektheit getrennt).',
    lastMandatoryPart: 'Bitte an die Schulleitung plus Grußformel + expliziter Materialbezug (M1, M2, M3) — bzw. sauberer Schluss im Inneren Monolog.',
    nightBeforeSummary:
      'Randliste (Aufhänger, Leitfrage, Position, Arg 1+2 nach 3-B, Gegenargument+Entkräftung, M1/M2/M3, Bitte, Gruß). Redemittel statt „und“. End-Check: das/dass, Nomen groß, keine doppelten Verben, kein Englisch. Bei „Unterm Birnbaum“: Ich-Form + Präsens im Inneren Monolog, Dingsymbol Birnbaum, auktorialer Erzähler.',
    predictorDrills: [
      '3-B-Regel + Materialbezug: Argument 1 mit M1/M2 und Diagrammzahl aus M3 (166 Min / 278 Min) ausbauen.',
      'Sprach-Check (Korrektheit 5 → 3): Alle „das/dass“, kleingeschriebenen Nomen & doppelten Verben reparieren.',
      'Debatte-Eingangsstatement präzise formulieren (ohne „vages Eingangsstatement“) + Redemittel einbauen.',
      'Innerer Monolog von Abel Hradscheck (LB S/136–137): Ich-Form + Präsens halten, „er“-Wechsel & „LET’S GO“ streichen.',
      'Dialog Geelhaar & Mutter Jeschke: Planungstabelle & Jeschkes offene Antwort-Lücke ausformulieren.',
    ],
  },
  'german-reading': {
    id: 'german-reading',
    teacher: null,
    subject: 'Deutsch',
    nameOnPaper: false,
    context: 'Lektüretest „Unterm Birnbaum“ (Klasse 8 — kein Lehrername auf dem Blatt)',
    gradesSeen: ['Inhalt 4/5', 'Note 2', 'Weihnachten ebenfalls Note 2'],
    highLikelihood: 'Zehn Fehlstellen, jede mit einem kompletten richtigen Satz darunter.',
    medium: 'Nebenfiguren und das Geschäft: Angestellte, Laden, Gasthaus, Schulden, Möbel.',
    wildcard: 'Ein Satz, der grammatisch richtig klingt und sachlich falsch ist.',
    traps: [
      'Nur unterstreichen ohne ganzen richtigen Satz darunter (0 Punkte)',
      'Ein falsches Nomen (Ort, Person, Beruf) im sonst guten Satz',
      'Unleserliche Schrift oder Sprachfehler: Abzug bis −2 Punkte trotz richtigem Inhalt',
    ],
    freePoints: [
      'Kurze ganze Sätze, eine Verbesserung pro Kästchen',
      'Am Ende alle zehn Sätze einmal nur auf Namen prüfen: Abel, Ursel, Szulski, Jeschke, Birnbaum, Tschechin',
    ],
    operators: ['markiere', 'notiere die richtige Fassung'],
    curve: '10 Inhaltspunkte; Sprache und Schrift als Abzug bis −2 P., nicht als eigene Teilnote.',
    marginCodes: ['✓ pro Fassung', 'Einzelwort rot ersetzt', 'Abzug Sprache/Schrift bis −2'],
    halfPointHabit:
      'Haken für die Fassung, die den Inhalt trifft. Einzelne falsche Wörter werden rot ersetzt.',
    lastMandatoryPart: 'Unter jeder markierten Stelle ein vollständiger richtiger Satz mit Person, Ort und Handlung.',
    nightBeforeSummary:
      'Zehn Sätze, nicht zehn Striche. Person, Ort, Handlung. Namen noch einmal prüfen (Abel, Ursel, Szulski, Jeschke). Sauber lesbar schreiben.',
    predictorDrills: [
      'Falsche Aussage über den Birnbaum markieren UND ganzen Satz mit Person, Ort und Handlung darunter schreiben.',
      'Fehlertext-Check: zwei sachlich falsche Sätze erkennen, die grammatisch völlig korrekt klingen.',
    ],
  },
  'biology-protocols': {
    id: 'biology-protocols',
    teacher: 'Biology Teacher',
    subject: 'Biologie',
    nameOnPaper: true,
    context: 'Versuchsprotokolle (7 Abschnitte, 20 Punkte)',
    gradesSeen: [
      'Protokoll 1: Note 5 bei 8,5/20, nur 1 von 2 Protokollen abgegeben',
      'Protokoll 2: Note 2− bei 16,5/20, Skizze 0, Trennung 0',
    ],
    highLikelihood:
      'Vollständiges Protokoll: sieben Überschriften, echte Frage, begründete Vermutung, Vergleichsproben, nummerierte Schritte mit Zahlen, beschriftete Bleistift-Skizze, Tabelle, Beobachtung ohne Deutung.',
    medium:
      'Nachweis-Sätze aus dem Bogen (Fett und Papierfasern, Iod und Stärkeschraube). Fehlerquelle plus Verbesserung. Leitfragen einzeln.',
    wildcard:
      'Ein zweites, gleich gebautes Protokoll. Das fehlende zweite Produkt hat die Note auf 5 gezogen.',
    traps: [
      'Skizze ohne Lineal und Beschriftung ist 0, nicht 0,5',
      'Beobachtung und Deutung in einem Satz: Trennung 0',
      '„etwas“ statt einer Zahl („3 Tropfen“) kostet den Genauigkeits-Punkt',
      'Vermutung ohne Begründung ist „nicht vollständig“ und damit 0',
      'Ein fehlendes zweites Protokoll kippt die Note auf 5 (nicht nur −2 P.)',
    ],
    freePoints: [
      'Name, Datum, Titel und alle sieben Überschriften in Reihenfolge (1/1 P.)',
      'Präsens, sachlich, ohne „ich“ (Stil 1/1 P.)',
      'Vergleichsproben namentlich: Wasser, Stärkelösung, destilliertes Wasser',
    ],
    operators: [
      'Frage oder Auftrag',
      'Vermutung begründen',
      'Beobachtung von Deutung trennen',
      'Ergebnis bestätigt oder widerlegt die Vermutung',
    ],
    curve:
      'Kein gedruckter Spiegel. 8,5/20 plus fehlendes zweites Protokoll = Note 5. 16,5/20 mit zwei Nullen (Skizze 0, Trennung 0) = Note 2−.',
    marginCodes: ['0,5 Normalfall', '0 „nicht vollständig“', 'Trennung 0', 'Skizze 0'],
    halfPointHabit:
      '0,5 ist der Normalfall, sobald etwas dasteht. 0 nur, wenn die Zeile fehlt oder ausdrücklich „nicht vollständig“ ist (Skizze, Trennung, unbegründete Vermutung).',
    lastMandatoryPart: 'Fehlerquelle + konkrete Verbesserung, Vermutung ausdrücklich bestätigen/widerlegen, und BEIDE Protokolle abgeben.',
    nightBeforeSummary:
      'Zwei Protokolle. Sieben Überschriften. Frage mit Fragezeichen. Vermutung mit Weil. Vergleichsproben namentlich. Schritte mit Zahlen. Skizze Bleistift + Lineal. Tabelle. Beobachtung ohne Deutung. „3 Tropfen“, kein „etwas“, kein „ich“.',
    predictorDrills: [
      'Sieben Protokoll-Überschriften in exakter Reihenfolge notieren.',
      'Beobachtung und Deutung sauber in zwei getrennte Abschnitte trennen (sonst Trennung 0!).',
      'Alle „etwas“ und „ich“ im Protokoll durch Zahlen („3 Tropfen“) und sachliches Präsens ersetzen.',
      'Fettnachweis (Papierfasern) und Stärkenachweis (Iod lagert sich in Stärkeschraube ein) exakt formulieren.',
    ],
  },
  'biology-lek': {
    id: 'biology-lek',
    teacher: null,
    subject: 'Biologie',
    nameOnPaper: false,
    context: 'LEK Nährstoffe, Verdauung, Energiebedarf (kein Lehrername auf dem Blatt)',
    gradesSeen: ['29/30, Note 1 — Nährstoffe, Verdauung, Energiebedarf'],
    highLikelihood:
      'Nährstoff-Baustein-Paare, Weg der Stärke Station für Station, drei Umsätze mit Additionsformel, Schlüssel-Schloss als Form, Galle als Fläche.',
    medium:
      'Eine Zahl zur Oberfläche, wenn der Unterricht eine genannt hat. Stoff, der ins Blut geht, mit Namen.',
    wildcard: 'Alltagsbeispiel, das die Definition nicht ersetzt.',
    traps: [
      '„welche?“ an einem zu allgemeinen Wort (Alltagswort statt Fachbegriff)',
      'Kette abbrechen statt zu Ende führen (Fetttröpfchen → Fläche → Lipase → aufgenommene Energie)',
    ],
    freePoints: [
      'Jede Tabellenzelle einzeln (Kohlenhydrate–Einfachzucker, Eiweiße–Aminosäuren, Fette–Fettsäuren/Glycerin: 6/6)',
      'Jede Station des Fließdiagramms (Ort + Enzym)',
      'Definition fast wörtlich aus dem Heft (Grundumsatz + Leistungsumsatz = Gesamtumsatz)',
    ],
    operators: ['Nenne', 'Vervollständige', 'Definiere', 'Erkläre', 'Begründe'],
    curve: '29/30 = Note 1 auf diesem Blatt. Kein Lehrername gedruckt.',
    marginCodes: ['✓ pro Zelle/Station', 'welche?'],
    halfPointHabit: 'Fast nur Haken pro Zelle/Station. Ein weiches Alltagswort wird mit „welche?“ markiert.',
    lastMandatoryPart: 'Fachwort und Funktion im selben Satz; bei der Galle die ganze Kette bis zur Energie.',
    nightBeforeSummary:
      'Paare auswendig: Nährstoff & Baustein. Weg der Stärke in Stationen (Mund/Amylase → Speiseröhre/Magen ohne Verdauung → Zwölffingerdarm → Dünndarm/Zotten → Blut). Drei Umsätze + Formel. Schlüssel-Schloss als Form. Galle als Fläche.',
    predictorDrills: [
      'Drei Nährstoffe + Bausteine als Tabelle (jede Zelle einzeln prüfen).',
      'Fließdiagramm Stärke mit Enzym an jeder Station (auch: Speiseröhre/Magen verdauen keine Stärke).',
      'Fehlende Galle als volle 4er-Kette erklären: Tropfengröße → Oberfläche → Lipase → Energie.',
    ],
  },
  'civics-default': {
    id: 'civics-default',
    teacher: 'Civics Teacher',
    subject: 'Politische Bildung',
    nameOnPaper: true,
    context: 'Klassenarbeit Menschenrechte / Fall Anna',
    gradesSeen: [
      '23/27 Inhalt',
      'Sprache 2,5/3',
      'gesamt 25,5/30',
      'Note 2',
      'eine Teilaufgabe 8/8',
    ],
    highLikelihood:
      'Aufgabe zu Ende: Recht nennen, am Fall erklären, die verlangte Anzahl Folgen. Recht, Fall, Folge, zweite Folge.',
    medium:
      'Die Grenzformulierung: kulturelle oder religiöse Regeln gelten nicht, sobald sie Menschenrechte verletzen.',
    wildcard: 'Zwei Rechte kollidieren, und du sagst, welches nachgibt — und warum.',
    traps: [
      'Der letzte Teil der Aufgabe fehlt (nach der Erklärung aufgehört — kostet 4 P. trotz 8/8 vorn)',
      'Rechte aufzählen ohne Bezug auf den konkreten Fall',
      'Alltagswort statt exaktem Rechtsnamen',
      'Letzten Teil in einem Halbsatz verstecken statt als eigenen Absatz',
    ],
    freePoints: [
      'Ein vollständig beantworteter Teil wird voll gewertet (8/8), auch wenn woanders etwas fehlt',
      'Klare Absätze pro Operator',
      'Sprache war mild (−0,5 P.: 2,5/3) bei ganzen Sätzen & Artikeln',
    ],
    operators: ['Nenne', 'Erkläre', 'Beschreibe zwei Folgen'],
    curve: '25,5/30 = Note 2. Inhalt (23/27) und Sprache (2,5/3) stehen als getrennte Zeilen.',
    marginCodes: ['S Sprache', 'A Ausdruck', 'Rote Modellfrage über Lücke', '„Der letzte Teil der Aufgabe fehlt“'],
    halfPointHabit:
      'Fehlender Gedanke kostet stark, Sprache auf diesem Blatt mild (2,5/3). Die rote Modellfrage steht über der Lücke, die eigene Antwort bleibt stehen.',
    lastMandatoryPart: 'Die verlangte Anzahl Folgen (beide!) sowie die Grenzformel zu Kultur/Religion vs. Menschenrechten.',
    nightBeforeSummary:
      'Aufgabe zu Ende! Recht, Fall, erste Folge, zweite Folge in klaren Absätzen. Die Grenzformel parat haben: Regeln aus Kultur oder Religion enden dort, wo Menschenrechte verletzt werden.',
    predictorDrills: [
      'Fall in drei Absätzen: 1. Recht nennen, 2. am Fall erklären, 3. zwei konkrete Folgen getrennt ausformulieren.',
      'Grenzformel frei formulieren: religiöse/kulturelle Regeln gelten nicht weiter, sobald sie Menschenrechte verletzen.',
      'Rechtekollision: klar benennen, welches Recht nachgibt und warum (nicht „beide sind wichtig“).',
    ],
  },
  'wat-default': {
    id: 'wat-default',
    teacher: null,
    subject: 'WAT',
    nameOnPaper: false,
    context: 'LEK Währungen, Klasse 8 (kein Lehrername auf dem Blatt)',
    gradesSeen: ['8,5/12', 'Ausdruck 1/1', 'Rechtschreibung 0/1', 'Note 3'],
    highLikelihood:
      'Antwortsatz mit Ergebnis und „weil“. Zwei Rechnungen, die wirklich verglichen werden. Benanntes Runden.',
    medium:
      'Drei Jahreskurse als Richtung lesen: mehr oder weniger, und was das für die Person bedeutet.',
    wildcard: 'Definition von Währung aus dem Unterricht, abgefragt an einem aktuellen Beispiel (z. B. Bitcoin).',
    traps: [
      'Alltagsmeinung statt Definitionsmerkmale aus dem Unterricht ist 0 (Bitcoin-Aufgabe)',
      '„sehr hoch gerundet“ (z. B. 314,5 oder 329,5 auf 330/400 ohne ehrliche Rundung → f)',
      '„Ja“ am Satzanfang ohne „weil“-Begründung aus der Rechnung',
      'Rechtschreibung als eigene 0/1-Zeile (Ausdruck 1/1, Rechtschreibung 0/1)',
      'Ein kleines f am Satz nicht ignorieren, nur weil die Rechnung darüber einen Haken hat',
    ],
    freePoints: [
      'Jede Nebenrechnung hinschreiben (395,4 und 400 waren beide angehakt)',
      'Einheiten im Satz nennen (Euro, DKR)',
      'Letzten Satz laut prüfen: steht das Ergebnis drin + ein Weil-Grund aus der Rechnung?',
    ],
    operators: [
      'Erkläre nach der Definition aus dem Unterricht',
      'Berechne',
      'Begründe',
      'Runde sinnvoll',
      'Antwortsatz',
    ],
    curve: '8,5/12 = Note 3 auf diesem Blatt; Ausdruck (1/1) und Rechtschreibung (0/1) als getrennte Zeilen.',
    marginCodes: ['f fachlich falsch', 'R Sprache', '✓ an Nebenrechnung', '„sehr hoch gerundet“'],
    halfPointHabit: 'Rechnung und Antwortsatz sind zwei getrennte Urteile. 8,5 zeigt halbe Punkte.',
    lastMandatoryPart: 'Antwortsatz mit allen Ergebnissen + „weil“-Begründung aus der Rechnung.',
    nightBeforeSummary:
      'Letzter Satz jeder Aufgabe: Ergebnis plus „weil“. Rundung benennen (nicht um 15 Kronen verzerren). Definition aus dem Heft für „Währung“ wörtlich parat. Rechtschreibung am Ende separat prüfen (eigene 0/1-Zeile!).',
    predictorDrills: [
      'Bitcoin nach den drei Währungsmerkmalen aus dem Unterricht prüfen (keine Alltagsmeinung!).',
      '50 € × 6,29 = 314,50 DKR ehrlich runden und als Antwortsatz formulieren.',
      'Bankkurs-Begründung: „… weil die Bank beim Umtausch …“ statt nur das Produkt zu wiederholen.',
      'Drei Jahreskurse als Richtung deuten: „ist glücklicher/ärmer geworden, weil …“.',
    ],
  },
  'english-default': {
    id: 'english-default',
    teacher: null,
    subject: 'Englisch',
    nameOnPaper: false,
    context: 'Present perfect simple / progressive, for & since, deutsche Begründung (kein Lehrername)',
    gradesSeen: ['Deutsche Begründung 2/2', 'Keine Gesamtnote auf den Seiten'],
    highLikelihood:
      'Jede Lücke zweimal prüfen: erst have/has/been und simple oder progressive, dann for oder since. Danach zwei deutsche Begründungen.',
    medium:
      'Progressive für eine Handlung, die noch läuft. Simple für Ergebnis oder persönliche Erfahrung.',
    wildcard:
      'Ein Satz, in dem beides möglich wirkt — die Entscheidung hängt am Signalwort („for three hours“ vs. „since 1 pm“).',
    traps: [
      '„since“ bei einer Dauer (40 years, 2 hours 30 minutes, 4 days → immer „for“!)',
      'have/has am falschen Subjekt (z. B. „grandparents“ → have)',
      'Progressive ohne „been“ (nur das fehlende Wort wird ergänzt)',
      'Deutsche Begründung, die die Zeitform nicht nennt („weil es so ist“ = 0 P.)',
    ],
    freePoints: [
      'Beispielsätze auf dem Blatt als Schablone abschreiben & Signalwörter markieren',
      'Zwei feste deutsche Muster (2/2 P.): „angefangen und dauert noch“ vs. „Ergebnis oder persönliches Erlebnis“',
    ],
    operators: ['complete', 'for or since', 'explain in German'],
    curve:
      'Keine Gesamtnote auf dem Blatt — deshalb keine Note schätzen! Verbform-Fehler und for/since-Fehler getrennt zählen.',
    marginCodes: ['✓ pro Verb', 'since gestrichen → for', 'Verb einzeln ersetzt', 'Begründung 2/2'],
    halfPointHabit:
      'Falsches kleines Wort wird ersetzt, der Rest des Satzes bleibt. Verbform und for/since sind zwei getrennte Urteile.',
    lastMandatoryPart: 'Zwei deutsche Begründungssätze mit Zeitformname + Regel (Dauer vs. Ergebnis/Erlebnis).',
    nightBeforeSummary:
      'Zwei Durchgänge pro Lücke: 1. have/has/been + simple/progressive, 2. for (Dauer) vs. since (Startpunkt). Dann zwei deutsche Begründungen nach den zwei 2/2-Mustern.',
    predictorDrills: [
      'Acht Lücken: 4× Dauer (for 40 years, for 4 days) & 4× Startpunkt (since 10 am, since Monday).',
      'Subjekt-Check: have vs. has (grandparents → have been) und „been“ im Progressive nicht vergessen.',
      'Zwei deutsche Begründungen mit explizitem Zeitformnamen formulieren (2/2 P.).',
    ],
  },
};

/**
 * Printed German grading tables from returned Grade 8 Gymnasium papers.
 */
export const PHYSICS_CURVE_TABLE = [
  { note: 1, minPercent: 97.5, label: 'Sehr gut (ab 19,5/20)' },
  { note: 2, minPercent: 80, label: 'Gut (ab 16/20)' },
  { note: 3, minPercent: 60, label: 'Befriedigend (ab 12/20)' },
  { note: 4, minPercent: 45, label: 'Ausreichend (ab 9/20)' },
  { note: 5, minPercent: 17.5, label: 'Mangelhaft (ab 3,5/20)' },
  { note: 6, minPercent: 0, label: 'Ungenügend' },
];

export const MATH_CURVE_TABLE = [
  { note: 1, minPercent: 96.0, label: 'Sehr gut (ab 43,5/45 bzw. 72/75)' },
  { note: 2, minPercent: 80, label: 'Gut (ab 36/45 bzw. 60/75)' },
  { note: 3, minPercent: 60, label: 'Befriedigend (ab 27/45)' },
  { note: 4, minPercent: 45, label: 'Ausreichend' },
  { note: 5, minPercent: 20, label: 'Mangelhaft' },
  { note: 6, minPercent: 0, label: 'Ungenügend' },
];

export const DEUTSCH_SPRACHBOGEN_TABLE = [
  { note: 1, minPercent: 93.3, label: 'Sehr gut (15–14 P.)' },
  { note: 2, minPercent: 80, label: 'Gut (13–12 P.)' },
  { note: 3, minPercent: 60, label: 'Befriedigend (11–9 P.)' },
  { note: 4, minPercent: 45, label: 'Ausreichend (8 P.)' },
  { note: 5, minPercent: 16, label: 'Mangelhaft (7–3 P.)' },
  { note: 6, minPercent: 0, label: 'Ungenügend (2–1 P.)' },
];

export interface ImportedTeacherDnaPayload {
  schema?: string;
  school?: string;
  class?: string;
  student?: string;
  builtFrom?: string;
  top3Habits?: string[];
  doNotWeight?: string[];
  profiles?: Array<{
    id: string;
    teacher: string | null;
    subject: string;
    nameOnPaper: boolean;
    context?: string;
    gradesSeen?: string[];
    highLikelihood?: string;
    medium?: string;
    wildcard?: string;
    traps?: string[];
    freePoints?: string[];
    operators?: string[];
    curve?: string;
    marginCodes?: string[];
    halfPointHabit?: string;
  }>;
}
