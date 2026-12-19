# ADR-0003: Einheiten, Präzision und Toleranzen im Prototyp

Status: akzeptiert (Architektur v0.4.1, „Millimeter, 64-Bit-Zahlen“)
Datum: 2026-12-19

## Entscheidung

- Alle Längen in **Millimeter**, Zahlen als 64-Bit-Gleitkommazahlen.
- Ein Ergebnis gilt als **ungültig**, wenn der Status nicht `NoError` ist, das Ergebnis leer ist, Zahlen nicht endlich sind
  oder das Volumen um mehr als **0,1 %** vom berechneten Sollwert abweicht (Auslegung von 6.2.1, siehe Ergebnisbericht).
- Genauigkeit: Go unter 0,01 %, bedingtes Go bis 0,1 %, darüber No-Go.
- Die Prüfwerte sind analytisch berechnet (Quader, regelmäßige n-Eck-Prismen für Zylinder, Dachschräge als Integral).

## Beobachtungen aus P2

- Manifold nähert Zylinder und Kugeln durch Vielecke an. Das Sollvolumen wird deshalb mit der Formel des n-Eck-Prismas berechnet, nicht mit π.
- Gemessene Abweichungen liegen bei etwa 1e-14 bis 1e-16 (relativ), auch bei Koordinaten um 10.000 mm und Details von 0,1 mm.
- **Manifold-Objekte müssen immer mit `delete()` freigegeben werden.** Kontrollmessung: Ohne Freigabe wuchs der Prozessspeicher bei
  200 Operationen um rund 390 MB, mit Freigabe bei 1.000 Operationen um 0,3 MB. Boolesche Operationen werden verzögert ausgewertet;
  Messungen und Prüfungen müssen die Auswertung erzwingen (z. B. `numTri()`).
