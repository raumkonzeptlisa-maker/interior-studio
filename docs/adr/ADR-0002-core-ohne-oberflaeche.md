# ADR-0002: Rechenlogik ohne Oberfläche

Status: akzeptiert (Architektur v0.4.1, „Core ohne Oberfläche“)
Datum: 2026-12-19

## Entscheidung

Die gesamte Logik des Prototyps (`prototypes/p2-manifold/src`) importiert weder DOM, Three.js noch React und läuft in Node.
Die Browser-Testseite (`web/`) ist nur eine Hülle: Ein Worker ruft dieselben Funktionen auf, `main.ts` zeigt Ergebnisse an.
Daten (Referenzschrank) werden als JSON-Import geladen, damit derselbe Code in Node und im Browser funktioniert.

## Begründung und Beleg

- Die Korrektheit lässt sich ohne Browser automatisch testen (63 Tests).
- Das Nachrichtenprotokoll des Workers wird in Node mit einem Stellvertreter für `self` geprüft (`tests/worker.test.ts`).
- Offen: Der Browser selbst (Ladeverhalten der WASM-Datei, Blockade der Oberfläche) lässt sich nur auf Gerät A messen.

## Regeln

1. Kein Import von `three`, `react` oder DOM-Funktionen in `src/`.
2. Alles, was Node-spezifisch ist (Speichermessung über `process`), liegt in eigenen Dateien (`memory.ts`) und wird nicht im Worker verwendet.
3. Rechenobjekte von Manifold werden **immer** freigegeben (siehe ADR-0003 und Messung „Speicher“).
