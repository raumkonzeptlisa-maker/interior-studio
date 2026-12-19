# INTERIOR STUDIO

Professionelle Interior-Design- und 3D-Planungssoftware (Web zuerst, Desktop später).
Dieses Repository enthält den Stand **Phase 2, Auftrag PA-1**: Entwicklungsumgebung, Testautomatisierung und der
isolierte Prototyp **P2 (Manifold)**. Es gibt noch **keinen Produktcode**.

Grundlage: Architektur v0.4.1 (Dokument „INTERIOR STUDIO – Architekturprüfung und technische Spezifikation“).

## Aufbau

```
docs/                       Entscheidungsnotizen (ADR), Messprotokolle, Hinweise
prototypes/p2-manifold/     Prototyp P2: Boolesche Operationen mit Manifold (Wegwerf-Experiment)
.github/workflows/          Automatische Tests (nur Korrektheit, keine Leistungsmessung)
```

## Voraussetzungen (Windows)

- Node.js 22 oder neuer (LTS), danach `npm install -g pnpm`
- Git, VS Code, Chrome und Edge

## Befehle (im Hauptordner ausführen)

| Befehl             | Wirkung                                                      |
| ------------------ | ------------------------------------------------------------ |
| `pnpm install`     | Abhängigkeiten installieren                                  |
| `pnpm test`        | alle automatischen Tests                                     |
| `pnpm lint`        | Codeprüfung                                                  |
| `pnpm typecheck`   | Typprüfung                                                   |
| `pnpm format`      | Code einheitlich formatieren                                 |
| `pnpm p2:geraet`   | Rechnerdaten für das Messprotokoll ausgeben                  |
| `pnpm p2:messung`  | alle P2-Messungen (siehe `prototypes/p2-manifold/README.md`) |
| `pnpm p2:tabellen` | Messwerte als Tabellen für den Bericht ausgeben              |
| `pnpm p2:web`      | Browser-Testseite starten                                    |

## Regeln

1. Nur im Umfang des jeweils freigegebenen Auftrags arbeiten.
2. Tests zuerst; keine Funktion ohne Test.
3. Keine erfundenen Messwerte: Jede Zahl stammt aus einer ausgeführten Messung mit Angabe des Geräts.
4. Leistungsmessungen laufen nur lokal auf Gerät A, nicht in der CI.
