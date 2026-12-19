# Ergebnisbericht P2 (Auftrag PA-1)

**Status: VORLÄUFIG.** Alle Zahlen in diesem Bericht stammen aus echten, ausgeführten Messungen. Sie wurden aber in einer
**Sandbox** (Linux-Testumgebung) gemessen, **nicht auf Gerät A**. Die Korrektheits-, Genauigkeits- und Speicherergebnisse sind
unabhängig vom Gerät. Die Leistungswerte und die Blockade der Oberfläche sind erst mit der Messung auf Gerät A verbindlich
(Anleitung: `prototypes/p2-manifold/README.md`).

## 1. Frage und Ziel

Führt Manifold möbeltypische Boolesche Operationen (Vereinigung der Bretter, Wandöffnungen, Bohrungen, Schnitt mit einer
Dachschräge) im Browser schnell und robust genug aus? Maßstab ist 6.2.1 der Architektur v0.4.1.

## 2. Aufbau und verwendete Bibliotheken

manifold-3d 4.0.0 (WebAssembly), three 0.187.0 (nur Testseite), vite 8.4.4, vitest 5.1.2, TypeScript 6.0.3, pnpm 12.30.1,
Node 22.24. Die Versionen sind festgelegt (ADR-0001). Aufbau: Referenzfälle (`src/referenz.ts`), Serie A (`src/serieA.ts`),
Leistungs- und Speichermessung (`src/bench.ts`, `src/memory.ts`), Urteilsregel als Code (`src/rating.ts`, mit Grenzwerttests).

## 3. Messgerät

Sandbox: Linux-VM, Intel Xeon (2,1 bis 2,3 GHz), **1 Kern**, 3,9 GB Arbeitsspeicher, Node 22.24, kein Browser, keine Grafikkarte.
Das Protokoll für Gerät A (`docs/messprotokolle/geraet-a.md`) ist noch **leer**.

## 4. Ergebnisse (Sandbox, drei Läufe, Median)

| Prüfpunkt                           | Wert                                | Urteil nach 6.2.1 |
| ----------------------------------- | ----------------------------------- | ----------------- |
| Referenzfaelle                      | 12 von 12 gueltig                   | Go                |
| Serie A (1000 Operationen)          | 0 ungueltig (0 erkannt, 0 still)    | Go                |
| Genauigkeit (Volumen)               | 0,00000 % groesste Abweichung       | Go                |
| Dauer 1000 Dreiecke                 | Median 1,6 ms, p95 1,7 ms           | Go                |
| Dauer 10000 Dreiecke                | Median 9,1 ms, p95 10,2 ms          | Go                |
| Dauer 20000 Dreiecke                | Median 16,7 ms, p95 19,2 ms         | Go                |
| Vereinigung der 44 Bretter          | Median 7,3 ms                       | Go                |
| Blockade der Oberflaeche            | nur im Browser auf Geraet A messbar | nicht gemessen    |
| Speicherzuwachs (1.000 Operationen) | 0,3 MB                              | Go                |

Gesamturteil: Go (vorläufig)

| Referenzfall                        | Status           | Abweichung | Dreiecke | Dauer (ms) |
| ----------------------------------- | ---------------- | ---------- | -------- | ---------- |
| schrank-44-bretter-vereinigung      | gültig (NoError) | 4.7e-16    | 734      | 56,7       |
| bretter-reihe-10-buendig            | gültig (NoError) | 0.0e+0     | 76       | 5,8        |
| wand-tuer-fenster-buendig           | gültig (NoError) | 0.0e+0     | 48       | 1,0        |
| wand-tuer-fenster-ueberstand        | gültig (NoError) | 0.0e+0     | 48       | 3,5        |
| brett-20-bohrungen-buendig          | gültig (NoError) | 0.0e+0     | 2652     | 57,4       |
| brett-20-bohrungen-durchgehend      | gültig (NoError) | 0.0e+0     | 2652     | 36,7       |
| halbraumschnitt-dachschraege-35grad | gültig (NoError) | 7.1e-16    | 16       | 0,6        |
| zwei-quader-vereinigung             | gültig (NoError) | 0.0e+0     | 36       | 0,3        |
| zwei-quader-differenz               | gültig (NoError) | 0.0e+0     | 24       | 0,2        |
| zwei-quader-schnitt                 | gültig (NoError) | 0.0e+0     | 12       | 0,2        |
| feines-detail-weit-vom-ursprung     | gültig (NoError) | 1.5e-14    | 24       | 2,9        |
| duenne-platte-bei-10000mm           | gültig (NoError) | 1.6e-15    | 12       | 0,3        |

| Eingabe (Dreiecke, Summe beider Operanden) | Ausgabe | Median (ms) | p95 (ms) | Max (ms) | Vereinigung | Differenz | Schnitt | bewertet            |
| ------------------------------------------ | ------- | ----------- | -------- | -------- | ----------- | --------- | ------- | ------------------- |
| 1024                                       | 896     | 1,6         | 1,7      | 5,7      | 1,7         | 1,6       | 1,4     | ja                  |
| 10000                                      | 7140    | 9,1         | 10,2     | 11,4     | 10,0        | 9,0       | 8,1     | ja                  |
| 19600                                      | 13572   | 16,7        | 19,2     | 29,9     | 18,8        | 16,7      | 14,7    | ja                  |
| 50176                                      | 33724   | 39,3        | 45,1     | 46,4     | 44,4        | 38,4      | 34,1    | nein (nur gemessen) |

Vereinigung der 44 Bretter (20 Läufe): Median 7,3 ms, p95 8,4 ms, Max 16,9 ms
Serie A: 1000 von 1000 gültig, 786 mit echter Überlappung, größte Gegenprobe-Abweichung 2.44e-10, Dauer 2771 ms
Speicher: 0,3 MB Zuwachs nach 1000 Operationen mit Freigabe; zur Kontrolle 393,0 MB nach nur 200 Operationen ohne Freigabe (GC verfügbar: true)

Die Lauf-Mediane der drei Läufe lagen eng beieinander (z. B. 20.000 Dreiecke: 16,8 / 16,6 / 16,7 ms; Vereinigung der 44 Bretter: 7,2 ms in allen drei Läufen).

## 5. Beobachtungen und Probleme

- **Auswertung ist verzögert.** Manifold rechnet Boolesche Operationen erst, wenn man das Ergebnis abfragt. Alle Messungen erzwingen die
  Auswertung (`numTri()`), sonst wären sie wertlos.
- **Freigabe ist zwingend.** Kontrollmessung ohne `delete()`: rund 390 MB Zuwachs nach nur 200 Operationen, mit Freigabe 0,3 MB nach 1.000.
  Das bestätigt die Regel aus dem Testplan und zeigt, dass der Speichertest ein Leck erkennen würde.
- **Zylinder und Kugeln sind Vielecke.** Sollvolumen werden deshalb mit der Prismenformel berechnet. Abweichungen liegen bei etwa 1e-14 bis 1e-16.
- **Die Prüfung ist wirksam (kein leerer Test):** Ein absichtlich verfälschtes Soll-Volumen und ein leeres Ergebnis werden als ungültig erkannt;
  in Serie A werden eingebaute stille Fehler (jedes 10. Vereinigungsvolumen um 5 % verfälscht) zu 100 % entdeckt (`tests/`).
- **Serie A:** 1.000 von 1.000 gültig; bei 786 Durchläufen überlappten die Körper echt (die übrigen 214 waren disjunkt, dort gilt nur die Plausibilitätsprüfung).
  Größte Abweichung der Gegenproben: 2,4e-10.
- **Maßstab:** Block bei 10.000 mm Koordinate mit 0,1 mm breitem Schlitz und eine 0,1 mm dicke aufgelegte Platte werden korrekt berechnet (Abweichung etwa 1e-14).
- **Profile:** Die Querschnitts-Funktion von Manifold (`CrossSection`, `extrude`, `revolve`) ist verfügbar und liefert korrekte Volumen (`tests/crosssection.test.ts`).
  Das ist die Grundlage für Extrusion und Rotation in M3.
- **Testseite:** Sie lässt sich bauen (Worker 58 kB, WASM-Datei 602 kB), und das Nachrichtenprotokoll des Workers ist in Node getestet.
  Im **Browser** wurde sie hier **nicht ausgeführt**; Ladeverhalten, 3D-Ansicht und Blockade-Messung sind ungeprüft.
- **Grenzen dieser Prüfung:** Serie A nutzt nur Quader, Zylinder und gedrehte Varianten in allgemeiner Lage. Bündige und berührende Teile sind
  nur in den 12 Referenzfällen enthalten. Nicht getestet: sehr große Teilezahlen (kommt in P4, 5.000 Teile), fehlerhafte Eingabenetze,
  der Browser als Laufzeitumgebung, ein Gerät mit mehreren Kernen.

## 6. Urteil

| Bereich                                                                          | Urteil (nach 6.2.1)                              | Verbindlich?                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------- |
| Referenzfälle (12 von 12), Serie A (0 von 1.000 ungültig), Genauigkeit, Speicher | Go                                               | ja (geräteunabhängig, Speicher nur in Node gemessen) |
| Dauer je Operation, Vereinigung der 44 Bretter                                   | Go, Faktor 3 oder mehr Abstand zu den Go-Grenzen | **nein, erst auf Gerät A**                           |
| Blockade der Oberfläche                                                          | nicht gemessen                                   | **nein, erst auf Gerät A im Browser**                |

**Vorläufige Empfehlung: GO (unter Vorbehalt).** Nach den bisherigen Messungen spricht nichts gegen Manifold für unseren Einsatz.
Die Abnahme von PA-1 ist erst vollständig, wenn die Messung auf Gerät A (Leistung, Blockade, Sichtkontrolle in Chrome und Edge) vorliegt.
Ich halte die Leistungswerte für sehr wahrscheinlich unkritisch (Abstand zu den Grenzen groß, Sandbox mit einem Kern),
beweisen kann ich das ohne Messung auf Gerät A nicht.

## 7. Konsequenzen für Plan und Funktionsumfang

Keine. **Es musste keine grundlegende Architekturentscheidung geändert werden.** Zwei Hinweise für spätere Meilensteine: Der Core braucht
von Anfang an eine Hülle, die Manifold-Objekte zuverlässig freigibt (`Scope` im Prototyp), und Berechnungen dürfen nie verzögert „liegen bleiben“.

## 8. Abarbeitung der 12 Schritte aus PA-1

| Schritt                                     | Status                              | Anmerkung                                                                                  |
| ------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------ |
| 1 Einrichtung prüfen, Messprotokoll Gerät A | teilweise                           | Sandbox geprüft; Messprotokoll Gerät A ist offen (du)                                      |
| 2 Repository und Grundkonfiguration         | erledigt                            | TypeScript streng, Vitest, ESLint, Prettier; Format, Lint, Typprüfung und 63 Tests grün    |
| 3 Automatische Tests über GitHub Actions    | **offen**                           | Workflow ist angelegt, aber nicht ausgeführt: kein Zugriff auf dein GitHub-Konto           |
| 4 docs-Ordner, ADR-0001 bis 0003            | teilweise                           | ADRs erledigt; Export der Spezifikation fehlt (siehe `docs/README.md`)                     |
| 5 P2-Gerüst                                 | erledigt                            | Worker, Messfunktionen; CrossSection geprüft                                               |
| 6 Testdaten                                 | erledigt                            | 44 Bretter stimmen mit A.3 überein (Volumen, Flächen, Kanten, Außenmaß, keine Überlappung) |
| 7 Referenzfälle                             | erledigt                            | 12 Fälle, alle gültig                                                                      |
| 8 Zufallstest                               | erledigt                            | 1.000 Operationen, 0 ungültig                                                              |
| 9 Genauigkeit                               | erledigt                            | siehe Tabelle                                                                              |
| 10 Leistung und Speicher                    | Sandbox erledigt, **Gerät A offen** |                                                                                            |
| 11 Sichtkontrolle in der Testseite          | **offen**                           | im Browser nicht ausgeführt, keine Screenshots                                             |
| 12 Ergebnisbericht                          | vorläufig                           | dieses Dokument                                                                            |

## 9. Auslegungen, Abweichungen und offene Punkte

Auslegungen der Spezifikation (bitte bestätigen oder korrigieren):

1. „Ungültig durch Abweichung vom Sollwert“ (6.2.1) wird als Abweichung über 0,1 % gelesen (No-Go-Grenze der Genauigkeit).
2. Die Eingabegröße je Klasse ist die **Summe der Dreiecke beider Operanden**; gemessen mit zwei überlappenden Kugeln.
3. Dauer je Klasse: Median und 95. Perzentil über alle drei Operationen; Maßgeblich ist der Median aus drei Läufen.
4. Vereinigung der 44 Bretter: Median von 20 Wiederholungen je Lauf, dann Median der Läufe.
5. Serie A prüft je Durchlauf zur Gegenprobe zusätzlich die beiden anderen Operationen (Vereinigung plus Schnitt gleich Summe der Einzelvolumen, Differenz gleich A minus Schnitt).
6. Speicher wird in Node über den Prozessspeicher (RSS) gemessen, nicht im Browser.

Abweichungen vom Auftrag: Schritt 3 (CI-Lauf), Schritt 4 (Spezifikationsexport), Schritt 11 (Browser-Sichtkontrolle) und die Messung auf Gerät A sind nicht erledigt, weil sie Zugriff auf dein GitHub-Konto, dein Dokument oder deinen Rechner verlangen.
Außerdem habe ich die Referenzfälle von 10 auf 12 erweitert, weil der Testplan-Schritt „Maßstab“ (10.000 mm, 0,1 mm Details) sonst fehlte.

Was von dir noch gebraucht wird: Messprotokoll und Messlauf auf Gerät A, Browser-Messung mit Screenshot, Repository nach GitHub schieben und den Testlauf der CI prüfen.
