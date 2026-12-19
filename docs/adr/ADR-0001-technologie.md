# ADR-0001: Technologiebasis und Werkzeuge

Status: akzeptiert (Grundlage Architektur v0.4.1, Abschnitt 1.3 „BESCHLOSSEN“)
Datum: 2026-12-19

## Entscheidung

TypeScript, pnpm-Arbeitsbereich (Monorepo), Vitest für Tests, ESLint und Prettier, Vite für die Browser-Testseite,
Three.js für die Ansicht, Manifold (manifold-3d) für Boolesche Operationen. Alle Versionen sind **exakt festgelegt**.

| Baustein                              | Version                   | Anmerkung                           |
| ------------------------------------- | ------------------------- | ----------------------------------- |
| Node.js                               | 22 LTS                    | Mindestversion 22                   |
| pnpm                                  | 12.30.1                   |                                     |
| TypeScript                            | 6.0.3                     | siehe unten                         |
| manifold-3d                           | 4.0.0                     | API vor dem Einsatz in Node geprüft |
| three                                 | 0.187.0                   | nur Testseite                       |
| vite / vitest                         | 8.4.4 / 5.1.2             |                                     |
| eslint / typescript-eslint / prettier | 10.17.0 / 8.76.0 / 3.10.3 |                                     |

## Entscheidungen innerhalb von PA-1 (reine Werkzeugfragen, keine Architekturänderung)

1. **TypeScript 6.0.3 statt 7.1.2.** typescript-eslint 8.76.0 unterstützt nur TypeScript unter 6.1.0. Wir bleiben bei 6.0.3,
   bis typescript-eslint die Version 7 unterstützt. Prüfung: `pnpm peers check` meldet keine Konflikte.
2. **esbuild-Build-Skript erlaubt** (`allowBuilds` in pnpm-workspace.yaml). Ohne Freigabe verweigert pnpm die Installation.
3. **Keine unnötigen Abhängigkeiten.** fast-check war eingeplant, wird aber nicht benötigt (Serie A nutzt einen eigenen,
   reproduzierbaren Zufallsgenerator) und wurde wieder entfernt. Clipper2 ist nicht Teil von PA-1 (Prüfung in P3).

## Folgen

Jede neue Bibliothek braucht eine eigene Notiz (Lizenz, Pflege, Größe). Die Lizenzprüfung aller Bibliotheken (T8) steht noch aus.
