# Prototyp P2: Manifold (Boolesche Operationen)

**Frage:** Führt Manifold möbeltypische Boolesche Operationen und Wandöffnungen im Browser schnell und robust genug aus?
Maßgeblich sind die Schwellenwerte und die Urteilsregel in Abschnitt 6.2.1 der Architektur v0.4.1 (im Code: `src/rating.ts`).

Wegwerf-Experiment, **kein Produktcode**.

## Inhalt

| Ordner/Datei      | Zweck                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------- |
| `src/referenz.ts` | 12 Referenzfälle (Schrank mit 44 Brettern, Wand, Bohrungen, Dachschräge, Maßstab ...) |
| `src/serieA.ts`   | 1.000 Zufallsoperationen mit Gegenproben (fester Seed 12345)                          |
| `src/bench.ts`    | Leistung je Eingabegröße, Vereinigung der 44 Bretter                                  |
| `src/memory.ts`   | Speichertest (nur Node)                                                               |
| `src/rating.ts`   | Schwellenwerte und Urteilsregel nach 6.2.1                                            |
| `data/`           | Testdaten: `referenzschrank.json` (erzeugt mit `pnpm --filter p2-manifold daten`)     |
| `web/`            | Testseite mit Worker, Blockade-Messung und 3D-Ansicht                                 |
| `report/`         | Messwerte (`messwerte-*.json`) und `ergebnisbericht.md`                               |

## Messung auf Gerät A (Schritt für Schritt)

1. Im Hauptordner: `pnpm install`, dann `pnpm test` (alle Tests müssen grün sein).
2. `pnpm p2:geraet` ausführen und das Ergebnis in `docs/messprotokolle/geraet-a.md` eintragen.
3. Rechner in Netzbetrieb, Energiesparmodus aus, andere Programme schließen. Dann:
   `pnpm p2:messung -- --label=geraet-a --laeufe=3`
   (dauert rund 2 bis 4 Minuten; maßgeblich ist der Median der drei Läufe)
4. `pnpm p2:tabellen -- --label=geraet-a` gibt die Tabellen für den Bericht aus.
5. Browser: `pnpm p2:web` starten, die angezeigte Adresse (meist http://localhost:5173) in **Chrome** öffnen,
   „Vollständige Messung starten“ klicken, danach „Schrank anzeigen“. Das Ganze in **Edge** wiederholen.
   Die Messdaten mit „In die Zwischenablage kopieren“ sichern und einen Screenshot der 3D-Ansicht machen.
6. Alle Ausgaben an Claude zurückgeben (Text oder Screenshots).

Hinweis: Wenn PowerShell Skripte blockiert, hilft meist `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
