#!/usr/bin/env node
/**
 * Build original AI encyclopedias for the Lernheft information check.
 * These volumes are authored reference cards, not extracts from the school PDFs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, 'data', 'encyclopedias');

function card(id, grade, titleDe, titleEn, definition, process, example, mistake, check) {
  return {
    id,
    text: [
      `${titleDe} (${titleEn}) ${id} ${grade}`,
      `DEFINITION  ${definition}`,
      `PROZESS / GLEICHUNG  ${process}`,
      `BEISPIEL  ${example}`,
      `TYPISCHE FEHLER  ${mistake}`,
      `QUICK CHECK  ${check}`,
    ].join('\n'),
  };
}

const volumes = [
  {
    subjectId: 'ai_foundations',
    code: 'AI-F',
    titleDe: 'KI-Enzyklopädie · Grundlagen',
    titleEn: 'AI Encyclopedia · Foundations',
    file: 'ai_foundations.json',
    cards: [
      card(
        'AI-01-01-01',
        'Einstieg',
        'Was künstliche Intelligenz ist',
        'What artificial intelligence is',
        'Künstliche Intelligenz bezeichnet Systeme, die aus Daten oder Regeln Muster erkennen und daraus Ausgaben erzeugen, die bei Menschen als intelligent gelten würden. Ein Taschenrechner rechnet zuverlässig, lernt aber nicht aus Beispielen. Ein KI-System kann dagegen aus vielen Beispielen eine Vorhersage ableiten.',
        'Eingabe → Modell oder Regelwerk → Ausgabe. Die Qualität hängt von Daten, Aufgabe und Prüfung ab, nicht vom Wort „intelligent“.',
        'Ein Spamfilter ordnet E-Mails als Spam oder Nicht-Spam ein, weil er zuvor viele gekennzeichnete Beispiele gesehen hat.',
        'Jede Software mit dem Etikett KI für verstehend oder unfehlbar zu halten. Viele Systeme sind enge Werkzeuge für eine Aufgabe.',
        'Warum ist ein Taschenrechner in der Regel keine KI? → Er folgt festen Rechenregeln und lernt nicht aus Beispielen.'
      ),
      card(
        'AI-01-01-02',
        'Einstieg',
        'Enge KI und allgemeine Ansprüche',
        'Narrow AI and general claims',
        'Heutige Systeme sind fast immer enge KI: Sie lösen eine begrenzte Aufgabe wie Übersetzen, Bilder sortieren oder Text fortsetzen. Allgemeine KI, die beliebige geistige Aufgaben auf menschlichem Niveau löst, ist kein gesicherter Stand der Schulpraxis und darf nicht als Tatsache behauptet werden.',
        'Aufgabe eingrenzen → Fähigkeiten prüfen → Grenzen benennen.',
        'Ein Modell kann einen Aufsatz sprachlich glätten und trotzdem eine historische Jahreszahl erfinden.',
        'Aus guter Sprache auf allgemeines Verständnis oder Bewusstsein zu schließen.',
        'Darf man aus flüssigem Text schließen, dass ein System die Welt versteht? → Nein. Flüssigkeit ist nicht dasselbe wie geprüftes Wissen.'
      ),
      card(
        'AI-01-02-01',
        'Grundlagen',
        'Daten, Merkmale und Labels',
        'Data, features, and labels',
        'Daten sind die Beispiele, aus denen ein System lernt oder mit denen es geprüft wird. Merkmale sind die messbaren Eigenschaften eines Beispiels. Ein Label ist die richtige Antwort, die beim überwachten Lernen mitgegeben wird.',
        'Rohdaten → Merkmale auswählen → Labels prüfen → erst dann trainieren.',
        'Für eine Hausaufgaben-Erkennung können Merkmale Dateiname, Fachbegriffe und Seitenüberschrift sein. Das Label wäre das richtige Schulfach.',
        'Unvollständige oder falsch beschriftete Daten als neutrale Wahrheit zu behandeln.',
        'Was fehlt einem Trainingsbeispiel ohne richtige Antwort? → Das Label.'
      ),
      card(
        'AI-01-02-02',
        'Grundlagen',
        'Algorithmus und Modell',
        'Algorithm and model',
        'Ein Algorithmus ist ein festes Verfahren mit klaren Schritten. Ein Modell ist das Ergebnis eines Lernverfahrens: Es enthält gelernte Parameter und liefert zu neuen Eingaben eine Ausgabe. Dieselbe Aufgabe kann mit Regeln oder mit einem gelernten Modell gelöst werden.',
        'Verfahren wählen → an Beispielen anpassen → an neuen Daten messen.',
        'Eine Wenn-dann-Regel „wenn das Wort Rechnung vorkommt, dann Fach Mathematik“ ist ein Algorithmus. Ein trainierter Klassifikator ist ein Modell.',
        'Modell und Trainingsdaten gleichzusetzen. Das Modell ist nicht die Datensammlung selbst.',
        'Was ist nach dem Training das gelernte Ergebnis? → Das Modell.'
      ),
      card(
        'AI-01-03-01',
        'Grundlagen',
        'Training und Inferenz',
        'Training and inference',
        'Training ist die Phase, in der Parameter anhand von Beispielen angepasst werden. Inferenz ist die spätere Nutzung: Das fertige Modell bekommt eine neue Eingabe und erzeugt eine Ausgabe, ohne dabei zwingend weiterzulernen.',
        'Trainingsdaten → Parameter anpassen → Modell einfrieren → neue Eingabe → Ausgabe.',
        'Ein Übersetzungsmodell wird einmal auf Satzpaaren trainiert. Wenn eine Schülerin später einen Satz eingibt, findet Inferenz statt.',
        'Zu glauben, jede einzelne Chat-Antwort trainiere das Modell automatisch weiter. Viele Anwendungen lernen aus einer einzelnen Unterhaltung nicht nach.',
        'Wie heißt die Nutzung eines fertigen Modells? → Inferenz.'
      ),
      card(
        'AI-01-03-02',
        'Grundlagen',
        'Regeln, Statistik und Lernen',
        'Rules, statistics, and learning',
        'KI ist kein einzelnes Verfahren. Manche Systeme folgen von Menschen geschriebenen Regeln. Andere schätzen Wahrscheinlichkeiten aus Daten. Wieder andere kombinieren beides. Die passende Methode hängt von der Aufgabe, der Datenmenge und dem nötigen Nachweis ab.',
        'Aufgabe klären → Regelwissen prüfen → Datenlage prüfen → Methode wählen.',
        'Eine Notengrenze „ab 80 Prozent Note 2“ ist eine Regel. Eine Prognose aus vielen früheren Arbeiten ist ein gelerntes Muster.',
        'Jede Statistik und jede Wenn-dann-Regel wahllos als KI zu bezeichnen oder KI nur mit neuronalen Netzen gleichzusetzen.',
        'Muss KI immer ein neuronales Netz sein? → Nein. Auch andere lernende oder regelbasierte Verfahren gehören zum Feld.'
      ),
      card(
        'AI-01-04-01',
        'Prüfung',
        'Genauigkeit reicht nicht',
        'Accuracy is not enough',
        'Eine hohe Trefferquote kann täuschen, besonders wenn eine Klasse selten ist. Für eine faire Prüfung braucht man getrennte Testdaten, passende Kennzahlen und Beispiele, in denen das System scheitert.',
        'Daten teilen → auf ungesehenen Fällen messen → Fehlerarten ansehen → erst dann urteilen.',
        'Wenn 95 von 100 Heftseiten Biologie sind, kann ein System immer „Biologie“ sagen und trotzdem 95 Prozent Genauigkeit erreichen.',
        'Eine einzige Prozentzahl ohne Testaufbau und ohne Fehlerbeispiele zu übernehmen.',
        'Warum kann 95 Prozent Genauigkeit wertlos sein? → Wenn die häufigste Antwort schon fast immer richtig ist.'
      ),
      card(
        'AI-01-04-02',
        'Prüfung',
        'Menschliche Aufsicht',
        'Human oversight',
        'KI-Ausgaben sind Vorschläge oder Hilfen, keine automatischen Entscheidungen über Menschen, solange eine verantwortliche Person sie nicht geprüft hat. In der Schule bleiben Lehrkraft und Lernende für Bewertung, Quellen und Folgen zuständig.',
        'Ausgabe erzeugen → mit Quelle oder Aufgabe vergleichen → Mensch entscheidet.',
        'Ein Tutor darf einen Lösungsweg vorschlagen. Die Note entsteht erst durch die fachliche Prüfung der Lehrkraft.',
        'Eine KI-Ausgabe ungeprüft als Note, Diagnose oder Tatsache weiterzugeben.',
        'Wer trägt die Verantwortung für eine ungeprüfte KI-Note? → Die Stelle, die sie verwendet, nicht das Modell.'
      ),
    ],
  },
  {
    subjectId: 'ai_learning',
    code: 'AI-L',
    titleDe: 'KI-Enzyklopädie · Lernen',
    titleEn: 'AI Encyclopedia · Learning',
    file: 'ai_learning.json',
    cards: [
      card(
        'AI-02-01-01',
        'Lernen',
        'Überwachtes Lernen',
        'Supervised learning',
        'Beim überwachten Lernen erhält das System Beispiele zusammen mit der richtigen Antwort. Es sucht einen Zusammenhang zwischen Eingabe und Label und wendet ihn später auf neue Eingaben an.',
        'Beispiele mit Labels → Modell anpassen → neue Eingabe ohne Label → Vorhersage.',
        'Fotos von Blättern mit dem Label „Ahorn“ oder „Eiche“ trainieren einen Klassifikator.',
        'Überwachtes Lernen mit bloßem Auswendiglernen der Trainingsbeispiele zu verwechseln. Ziel ist die Übertragung auf neue Fälle.',
        'Was braucht überwachtes Lernen zusätzlich zur Eingabe? → Das richtige Label.'
      ),
      card(
        'AI-02-01-02',
        'Lernen',
        'Klassifikation und Regression',
        'Classification and regression',
        'Klassifikation ordnet eine Eingabe einer Kategorie zu. Regression schätzt eine Zahl. Beide gehören oft zum überwachten Lernen, beantworten aber verschiedene Fragen.',
        'Frage stellen: Kategorie oder Zahl? → passende Ausgabe und passende Fehlermessung wählen.',
        '„Ist diese Mail Spam?“ ist Klassifikation. „Wie viele Minuten dauert der Lernweg?“ ist Regression.',
        'Eine Kategorie wie eine Messzahl zu behandeln oder umgekehrt eine Punktzahl als bloßes Ja/Nein auszugeben.',
        'Welche Aufgabe sagt eine Zahl voraus? → Regression.'
      ),
      card(
        'AI-02-02-01',
        'Lernen',
        'Training, Validierung und Test',
        'Training, validation, and test',
        'Trainingsdaten dienen dem Lernen. Validierungsdaten helfen bei der Auswahl von Einstellungen. Testdaten bleiben bis zur Schlussprüfung unberührt. Wer den Test schon beim Bauen benutzt, misst keinen ehrlichen Erfolg mehr.',
        'Daten trennen → nur mit Training lernen → mit Validierung wählen → einmal mit Test berichten.',
        'Von 100 Karteikarten dienen 70 dem Lernen, 15 der Einstellung und 15 der Schlussprüfung.',
        'Dieselben Beispiele zum Lernen und zum Abschlussbericht zu verwenden.',
        'Welche Daten dürfen die Schlussnote des Modells nicht beeinflussen? → Die Testdaten.'
      ),
      card(
        'AI-02-02-02',
        'Lernen',
        'Überanpassung und Unteranpassung',
        'Overfitting and underfitting',
        'Überanpassung heißt: Das Modell merkt sich Zufälle der Trainingsdaten und versagt bei neuen Daten. Unteranpassung heißt: Es ist zu grob und erkennt selbst die Trainingsmuster nicht.',
        'Trainingsfehler und Testfehler vergleichen. Kleiner Trainingsfehler plus großer Testfehler spricht für Überanpassung.',
        'Ein Modell erkennt jede Übungsaufgabe der eigenen Lehrkraft, scheitert aber an einer neuen Arbeit zum selben Thema.',
        'Nur den Trainingserfolg zu feiern.',
        'Woran erkennt man Überanpassung? → Gute Trainingsleistung, schwache Leistung auf neuen Daten.'
      ),
      card(
        'AI-02-03-01',
        'Lernen',
        'Datenleck',
        'Data leakage',
        'Ein Datenleck liegt vor, wenn beim Training Informationen einfließen, die bei der späteren Nutzung nicht verfügbar wären. Das Modell wirkt dann besser, als es im Einsatz sein kann.',
        'Prüfen, welche Angaben zur Vorhersagezeit wirklich bekannt sind → alles andere aus den Merkmalen entfernen.',
        'Wenn das Merkmal „Lehrkraft hat schon Note 1 eingetragen“ die Note vorhersagt, ist das kein Lernmodell, sondern ein Blick in die Lösung.',
        'Spalten zu behalten, die erst nach der gesuchten Antwort entstehen.',
        'Warum ist ein Datenleck gefährlich? → Die gemessene Leistung gilt im echten Einsatz nicht.'
      ),
      card(
        'AI-02-03-02',
        'Lernen',
        'Unüberwachtes Lernen und Clustering',
        'Unsupervised learning and clustering',
        'Beim unüberwachten Lernen gibt es keine vorgegebenen Labels. Clustering gruppiert Beispiele nach Ähnlichkeit. Die Gruppen sind ein Vorschlag, keine automatisch wahre Kategorie.',
        'Merkmale wählen → Ähnlichkeit messen → Gruppen bilden → Gruppen inhaltlich prüfen.',
        'Lernkarten können nach Wortschatz in Gruppen fallen, etwa Algebra und Geometrie, ohne dass diese Namen vorher eingegeben wurden.',
        'Cluster-Namen für bewiesene natürliche Arten zu halten, ohne die Merkmale zu prüfen.',
        'Gibt es beim Clustering vorher die richtigen Labels? → Nein.'
      ),
      card(
        'AI-02-04-01',
        'Netze',
        'Neuronales Netz in einem Satz',
        'A neural network in one sentence',
        'Ein neuronales Netz verknüpft viele einfache Rechenschritte in Schichten. Jede Schicht wandelt Zahlen um. Durch Training werden die Gewichte so verändert, dass die Ausgabe besser zu den Beispielen passt.',
        'Eingabezahlen → gewichtete Summen → Aktivierung → weitere Schicht → Ausgabe.',
        'Ein Bild wird in Pixelzahlen zerlegt. Frühe Schichten reagieren auf Kanten, spätere auf Formen, die Ausgabe nennt eine Klasse.',
        'Neuronen im Netz mit biologischen Nervenzellen gleichzusetzen. Die Namen sind Metaphern.',
        'Was wird beim Training eines Netzes vor allem angepasst? → Die Gewichte.'
      ),
      card(
        'AI-02-04-02',
        'Netze',
        'Präzision, Recall und Verwechslungsmatrix',
        'Precision, recall, and the confusion matrix',
        'Präzision fragt: Wenn das System eine Klasse meldet, wie oft stimmt das? Recall fragt: Wie viele der wirklich gesuchten Fälle findet es? Die Verwechslungsmatrix zeigt Treffer und beide Fehlerarten getrennt.',
        'Vorhersagen mit Labels vergleichen → richtig positiv, falsch positiv, falsch negativ zählen → Kennzahl zur Aufgabe wählen.',
        'Ein Filter, der fast nie „Plagiat“ sagt, kann hohe Präzision haben und trotzdem viele echte Fälle übersehen.',
        'Nur die Genauigkeit zu nennen, wenn die gesuchte Klasse selten oder besonders wichtig ist.',
        'Welche Kennzahl sinkt, wenn viele echte Fälle übersehen werden? → Der Recall.'
      ),
    ],
  },
  {
    subjectId: 'ai_generative',
    code: 'AI-G',
    titleDe: 'KI-Enzyklopädie · Generative KI',
    titleEn: 'AI Encyclopedia · Generative AI',
    file: 'ai_generative.json',
    cards: [
      card(
        'AI-03-01-01',
        'Generativ',
        'Generativ und unterscheidend',
        'Generative and discriminative',
        'Unterscheidende Systeme ordnen eine Eingabe einer Klasse oder einem Wert zu. Generative Systeme erzeugen neuen Inhalt wie Text, Bild oder Ton. Ein Sprachmodell ist generativ, wenn es eine Fortsetzung schreibt, statt nur ein Etikett zu vergeben.',
        'Frage klären: Einordnung oder Erzeugung? → Ausgabeform und Prüfverfahren daran ausrichten.',
        '„Ist dieser Satz Passiv?“ ist eine Einordnung. „Schreibe eine Erklärung des Passivs“ ist eine Erzeugung.',
        'Jede erzeugte Antwort für eine geprüfte Fachquelle zu halten.',
        'Was tut ein generatives System? → Es erzeugt neuen Inhalt.'
      ),
      card(
        'AI-03-01-02',
        'Generativ',
        'Tokens und Kontextfenster',
        'Tokens and context windows',
        'Sprachmodelle lesen Text nicht als ganze Sätze, sondern als Tokens, also Wortteile oder Zeichenfolgen. Das Kontextfenster begrenzt, wie viele Tokens für eine Antwort gleichzeitig berücksichtigt werden. Was außerhalb liegt, kann das Modell in diesem Schritt nicht sehen.',
        'Text → Tokens → nur der sichtbare Kontext → nächste Tokens.',
        'Ein langes Heft kann das Fenster sprengen. Dann fehlen frühere Seiten, auch wenn sie für die Frage wichtig sind.',
        'Anzunehmen, das Modell habe automatisch das ganze Buch gelesen, nur weil die Frage danach klingt.',
        'Was begrenzt, wie viel Text gleichzeitig einfließt? → Das Kontextfenster.'
      ),
      card(
        'AI-03-02-01',
        'Generativ',
        'Nächstes Token vorhersagen',
        'Predicting the next token',
        'Viele Sprachmodelle lernen, das nächste Token aus dem bisherigen Text zu schätzen. Eine Antwort entsteht, indem dieser Schritt wiederholt wird. Wahrscheinlichkeit ist nicht dasselbe wie Wahrheit.',
        'Bisheriger Text → Wahrscheinlichkeiten für das nächste Token → Token wählen → wiederholen.',
        'Nach „Die Hauptstadt von Frankreich ist“ ist „Paris“ wahrscheinlich. Bei einer seltenen Fachfrage kann ein plausibles, aber falsches Wort wahrscheinlicher wirken als die richtige Zahl.',
        'Eine wahrscheinliche Formulierung mit einem Beleg zu verwechseln.',
        'Lernt ein solches Modell ausdrücklich „wahr“ oder „falsch“ für jeden Satz? → Nein. Es schätzt passende Fortsetzungen.'
      ),
      card(
        'AI-03-02-02',
        'Generativ',
        'Prompt und Systemanweisung',
        'Prompt and system instruction',
        'Der Prompt ist die Aufgabe, die das Modell in diesem Schritt sieht. Eine Systemanweisung setzt Rahmen wie Sprache, Rolle und Grenzen. Ein klarer Prompt nennt Ziel, Material und gewünschte Form. Er ersetzt keine Quelle.',
        'Ziel nennen → erlaubtes Material nennen → Form nennen → Antwort gegen das Material prüfen.',
        '„Erkläre Fotosynthese in drei Sätzen und zitiere nur die Heftseite 4“ ist prüfbarer als „Schreib etwas zu Bio“.',
        'Zu glauben, ein höflicher oder langer Prompt mache eine Antwort automatisch richtig.',
        'Was gehört in einen prüfbaren Prompt? → Ziel, Material und Form.'
      ),
      card(
        'AI-03-03-01',
        'Generativ',
        'Halluzination',
        'Hallucination',
        'Eine Halluzination ist eine flüssig formulierte Aussage, die nicht durch die verfügbare Quelle oder durch nachprüfbare Fakten gedeckt ist. Dazu gehören erfundene Zitate, Seitenzahlen, Studien und Formeln. Der Fehler kann selbstsicher klingen.',
        'Aussage markieren → Quelle öffnen → nur übernehmen, was dort steht.',
        'Das Modell schreibt „siehe Biologie-Enzyklopädie S. 12“, obwohl auf Seite 12 ein anderes Thema steht.',
        'Eine Seitenzahl zu glauben, weil sie genau aussieht.',
        'Was ist eine Halluzination? → Eine unbelegte, aber flüssig formulierte Behauptung.'
      ),
      card(
        'AI-03-03-02',
        'Generativ',
        'Retrieval-Augmented Generation',
        'Retrieval-augmented generation',
        'Bei RAG sucht das System zuerst passende Stellen in einer Wissensbasis und gibt dem Modell nur diese Auszüge mit. Die Antwort soll sich auf die gefundenen Stellen stützen und sie zitieren. RAG verringert Erfindungen, beseitigt sie aber nicht.',
        'Frage → passende Seiten suchen → Auszüge in den Prompt → Antwort mit Zitat → Zitat prüfen.',
        'Für eine Frage zur Fotosynthese werden zuerst die Biologie-Seiten geladen. Eine Mathematik-Seite darf nicht als Beleg dienen.',
        'RAG für eine Garantie zu halten oder Treffer aus dem falschen Fach zu übernehmen.',
        'Was muss vor der RAG-Antwort passieren? → Passende Quellenstellen müssen gefunden und mitgegeben werden.'
      ),
      card(
        'AI-03-04-01',
        'Generativ',
        'Embeddings',
        'Embeddings',
        'Ein Embedding ist eine Zahlenliste, die Bedeutung oder Ähnlichkeit näherungsweise abbildet. Texte mit ähnlichem Inhalt liegen oft näher beieinander. Nähe ist ein Suchsignal, kein Beweis, dass zwei Aussagen dasselbe behaupten.',
        'Text → Embedding → ähnliche Einträge suchen → Treffer inhaltlich lesen.',
        '„lineare Funktion“ findet eher Seiten über Geraden als Seiten über Fotosynthese, wenn die Embeddings gut sind.',
        'Eine hohe Ähnlichkeit als fachliche Übereinstimmung zu werten, ohne den Text zu lesen.',
        'Ist ein nahes Embedding schon ein Beleg? → Nein. Der gefundene Text muss gelesen werden.'
      ),
      card(
        'AI-03-04-02',
        'Generativ',
        'Ausgaben gegen Quellen prüfen',
        'Checking outputs against sources',
        'Eine generative Antwort wird brauchbar, wenn zentrale Aussagen mit Heft, Buchseite oder Rechnung übereinstimmen. Prüfen heißt: Behauptung finden, Quelle öffnen, Abweichung notieren. Stil und Länge sind keine Prüfung.',
        'Aussagen zerlegen → jede prüfbare Aussage einer Quelle zuordnen → Abweichung oder Lücke markieren.',
        'Die Notiz sagt „Fotosynthese im Zellkern“. Die Enzyklopädie sagt Chloroplast. Die Prüfung muss den Widerspruch zeigen.',
        'Eine Antwort zu übernehmen, weil sie gut klingt oder weil sie die eigene Notiz wiederholt.',
        'Woran erkennt man eine geprüfte Antwort? → Ihre Kernaussagen stehen in der angegebenen Quelle.'
      ),
    ],
  },
  {
    subjectId: 'ai_ethics',
    code: 'AI-E',
    titleDe: 'KI-Enzyklopädie · Ethik',
    titleEn: 'AI Encyclopedia · Ethics',
    file: 'ai_ethics.json',
    cards: [
      card(
        'AI-04-01-01',
        'Ethik',
        'Verzerrung in Daten',
        'Bias in data',
        'Verzerrung entsteht, wenn Daten, Labels oder die Nutzung bestimmte Gruppen, Fächer oder Schreibweisen systematisch schlechter abbilden. Ein Modell kann diese Schieflage übernehmen und verstärken. Fairness beginnt mit der Frage, wen die Daten auslassen.',
        'Datenherkunft prüfen → Fehler nach Gruppen vergleichen → Einsatz begrenzen, wenn die Prüfung fehlt.',
        'Wenn Trainingshefte fast nur eine Schulform zeigen, kann die Rückmeldung für andere Schreibweisen schlechter werden.',
        'Ein Modell für neutral zu halten, nur weil es eine Maschine ist.',
        'Wo beginnt die Prüfung auf Verzerrung? → Bei der Herkunft und den Lücken der Daten.'
      ),
      card(
        'AI-04-01-02',
        'Ethik',
        'Privatsphäre und personenbezogene Daten',
        'Privacy and personal data',
        'Namen, Noten, Fotos, Stimmen und Gesundheitsangaben sind personenbezogen, wenn sie eine Person erkennen lassen. Solche Daten gehören nicht unbedacht in einen KI-Dienst. Für die Schule gilt: so wenig wie nötig, lokal wenn möglich, und nur mit passender Einwilligung.',
        'Erkennen, ob eine Person bestimmbar ist → Zweck prüfen → Datenmenge verringern → Weitergabe vermeiden.',
        'Ein Aufsatz mit vollem Namen und Adresse soll nicht in ein externes Modell kopiert werden, nur um Rechtschreibung zu prüfen.',
        'Anzunehmen, ein Chatfenster sei privat, nur weil kein Klassenkamerad zusieht.',
        'Darf ein Heft mit Klarnamen ungefragt in einen fremden KI-Dienst? → Nein.'
      ),
      card(
        'AI-04-02-01',
        'Ethik',
        'Einwilligung und schulische Nutzung',
        'Consent and school use',
        'Einwilligung heißt, dass eine Person verständlich weiß, welche Daten wohin gehen und wozu. Bei Kindern und Jugendlichen sind zusätzliche Schutzregeln zu beachten. Ein lokaler Abgleich mit dem eigenen Heft ist etwas anderes als das Senden an einen Cloud-Dienst.',
        'Zweck erklären → lokale und Cloud-Nutzung trennen → nur freigegebene Wege verwenden.',
        'Die Enzyklopädie-Prüfung darf Heftnotizen mit Buchseiten vergleichen. Das Senden derselben Notizen an einen externen Dienst braucht eine eigene Freigabe.',
        'Eine allgemeine App-Nutzung als Erlaubnis für jede Cloud-KI zu deuten.',
        'Reicht das Öffnen der App als Einwilligung für Cloud-KI? → Nein. Zweck und Weg müssen klar freigegeben sein.'
      ),
      card(
        'AI-04-02-02',
        'Ethik',
        'Transparenz und Erklärung',
        'Transparency and explanation',
        'Transparenz heißt, erkennbar zu machen, dass KI beteiligt war, welche Quellen benutzt wurden und wo Unsicherheit bleibt. Eine Erklärung muss zur Aufgabe passen. „Das Modell hat es gesagt“ ist keine fachliche Begründung.',
        'KI-Hilfe kennzeichnen → Quelle nennen → Unsicherheit offenlassen.',
        'Eine Tutor-Antwort zitiert „Biologie-Enzyklopädie S. 41“ und sagt, welche Aussage dort steht.',
        'Quellen zu erfinden oder die KI-Hilfe zu verschweigen, wenn eine Leistung bewertet wird.',
        'Was gehört zu einer transparenten KI-Hilfe? → Kennzeichnung, Quelle und erkennbare Unsicherheit.'
      ),
      card(
        'AI-04-03-01',
        'Ethik',
        'Verantwortung bleibt beim Menschen',
        'Responsibility stays with people',
        'Wer eine KI-Ausgabe verwendet, bleibt für die Entscheidung verantwortlich. Das gilt für Noten, Empfehlungen und Veröffentlichungen. Ein Modell kann keine Verantwortung übernehmen, weil es keine Person ist.',
        'Ausgabe prüfen → Entscheidung treffen → Entscheidung begründen können.',
        'Wenn eine App einen Text als Plagiat markiert, muss ein Mensch den Vergleich selbst nachvollziehen, bevor eine Folge entsteht.',
        'Die Schuld für eine falsche Entscheidung allein dem Werkzeug zuzuschieben.',
        'Kann ein Modell die Verantwortung für eine Note tragen? → Nein.'
      ),
      card(
        'AI-04-03-02',
        'Ethik',
        'Deepfakes und Medienkompetenz',
        'Deepfakes and media literacy',
        'Ein Deepfake ist ein täuschend echtes Bild, Video oder eine Stimme, die mit KI erzeugt oder verändert wurde. Echtheit lässt sich nicht am ersten Eindruck festmachen. Herkunft, Quelle und unabhängige Bestätigung zählen mehr als die Bildschärfe.',
        'Quelle suchen → zweite unabhängige Stelle prüfen → bei Zweifel nicht weiterverbreiten.',
        'Ein Video zeigt eine bekannte Person mit einer Aussage, die in keiner seriösen Quelle steht. Dann ist Zurückhaltung nötig.',
        'Ein Medium für echt zu halten, weil Gesicht und Stimme vertraut wirken.',
        'Was prüft man bei einem verdächtigen Video zuerst? → Herkunft und eine zweite unabhängige Quelle.'
      ),
      card(
        'AI-04-04-01',
        'Ethik',
        'Urheberrecht und Trainingsdaten',
        'Copyright and training data',
        'Texte, Bilder und Musik können urheberrechtlich geschützt sein, auch wenn ein Modell daraus gelernt hat. Für die Schule heißt das: fremde Werke nicht ungefragt vervielfältigen und KI-Ausgaben nicht als eigene Prüfungsleistung ausgeben, wenn eigene Leistung verlangt ist.',
        'Herkunft des Materials klären → erlaubte Nutzung prüfen → eigene Leistung kennzeichnen.',
        'Eine KI-Zusammenfassung eines geschützten Kapitels ersetzt nicht die Angabe der Quelle und ist nicht automatisch frei verwendbar.',
        'Alles, was ein Modell ausgibt, für gemeinfrei zu halten.',
        'Ist eine KI-Ausgabe automatisch frei von fremden Rechten? → Nein.'
      ),
      card(
        'AI-04-04-02',
        'Ethik',
        'Risiko statt Werbeversprechen',
        'Risk instead of marketing claims',
        'Regeln wie der EU AI Act ordnen Anwendungen nach Risiko, nicht nach Werbesprache. Ein Chat zum Üben von Vokabeln ist etwas anderes als ein System, das über Prüfung, Zugang oder Bewertung von Menschen mitentscheidet. Je höher das Risiko, desto strenger müssen Aufsicht, Dokumentation und menschliche Kontrolle sein. Das ist eine Lernorientierung, keine Rechtsberatung.',
        'Einsatz beschreiben → mögliche Folgen für Menschen prüfen → passende Aufsicht festlegen.',
        'Ein Vokabeltrainer und ein System, das Abschlussnoten vorschlägt, dürfen nicht gleich behandelt werden.',
        'Jedes KI-Werkzeug gleich harmlos oder gleich verboten zu nennen.',
        'Wonach richtet sich eine Risikoordnung? → Nach dem Einsatz und den Folgen für Menschen.'
      ),
    ],
  },
];

function buildBook(volume) {
  const pages = [
    {
      page: 1,
      cardIds: [],
      text: [
        'LERNHEFT · EIGENE REFERENZ · RAG-READY',
        `${volume.titleDe}`,
        `${volume.titleEn}`,
        'Original encyclopedia written for the Lernheft information check.',
        'Jede Karte ist eine eigene Seite mit stabiler ID, Definition, Beispiel, typischem Fehler und Quick Check.',
        'Diese Bände sind keine Auszüge aus den hochgeladenen Schulfach-PDFs.',
      ].join('\n'),
    },
    {
      page: 2,
      cardIds: volume.cards.map((entry) => entry.id),
      text: [
        'INHALT · CONTENTS',
        `${volume.titleDe}`,
        ...volume.cards.map((entry, index) => `${entry.id}  Seite ${index + 3}`),
        'Nutzung: Die Informationsprüfung sucht nur im aktiven Fach. KI-Bände werden nur bei Fach KI geladen.',
      ].join('\n'),
    },
    ...volume.cards.map((entry, index) => ({
      page: index + 3,
      cardIds: [entry.id],
      text: entry.text,
    })),
  ];

  return {
    subjectId: volume.subjectId,
    code: volume.code,
    titleDe: volume.titleDe,
    titleEn: volume.titleEn,
    sourceFile: `${volume.code}_Encyclopedia_Original_RAG.md`,
    pageCount: pages.length,
    cardCount: volume.cards.length,
    pages,
  };
}

fs.mkdirSync(outDir, { recursive: true });
const indexPath = path.join(outDir, 'index.json');
const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
const kept = (index.subjects || []).filter((entry) => !String(entry.subjectId).startsWith('ai_'));

for (const volume of volumes) {
  const book = buildBook(volume);
  fs.writeFileSync(path.join(outDir, volume.file), JSON.stringify(book), 'utf8');
  kept.push({
    subjectId: book.subjectId,
    code: book.code,
    titleDe: book.titleDe,
    titleEn: book.titleEn,
    sourceFile: book.sourceFile,
    pageCount: book.pageCount,
    cardCount: book.cardCount,
    file: volume.file,
  });
  console.log(`${book.code}: ${book.pageCount} pages, ${book.cardCount} cards -> ${volume.file}`);
}

index.subjects = kept;
fs.writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`, 'utf8');
