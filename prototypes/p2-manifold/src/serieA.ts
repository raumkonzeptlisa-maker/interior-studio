import { createRng, range } from './rng';
import { Scope, type Manifold, type Wasm } from './manifold';
import type { Vec3 } from './shapes';

export type Fehlerart = 'erkannt' | 'still';

export interface SerieAFall {
  index: number;
  op: 'union' | 'difference' | 'intersection';
  art: Fehlerart;
  grund: string;
}

export interface SerieAErgebnis {
  seed: number;
  anzahl: number;
  gueltig: number;
  /** Anzahl der Durchlaeufe mit echter Ueberlappung (Schnittvolumen > 0), damit der Test nicht leer laeuft */
  mitUeberlappung: number;
  erkannt: number;
  still: number;
  /** Groesste relative Abweichung der Gegenproben (Inklusion/Exklusion) ueber alle gueltigen Faelle. */
  maxGegenprobeAbweichung: number;
  dauerGesamtMs: number;
  faelle: SerieAFall[];
}

const OPS = ['union', 'difference', 'intersection'] as const;
/** Toleranz der Gegenproben: 0,01 % (Go-Grenze der Genauigkeit, 6.2.1). */
const TOLERANZ = 1e-4;

function zufallsKoerper(wasm: Wasm, scope: Scope, rng: () => number): Manifold {
  let m: Manifold;
  if (rng() < 0.5) {
    m = wasm.Manifold.cube(
      [range(rng, 50, 2000), range(rng, 50, 2000), range(rng, 50, 2000)] as Vec3,
      true,
    );
  } else {
    const segmente = Math.floor(range(rng, 16, 65));
    m = wasm.Manifold.cylinder(range(rng, 50, 2000), range(rng, 20, 500), -1, segmente, true);
  }
  scope.track(m);
  const gedreht = scope.track(
    m.rotate([range(rng, 0, 360), range(rng, 0, 360), range(rng, 0, 360)]),
  );
  return gedreht;
}

/**
 * Serie A: zufaellige Operationen in allgemeiner Lage (fester Seed).
 * Je Durchlauf wird die zufaellig gewaehlte Operation geprueft; zur Gegenprobe werden die beiden uebrigen
 * Verknuepfungen berechnet (Vereinigung + Schnitt = Summe der Einzelvolumen, Differenz = A - Schnitt).
 */
export function fuehreSerieAAus(
  wasm: Wasm,
  seed: number,
  anzahl: number,
  /** Nur fuer Tests der Pruefung selbst: verfaelscht das Vereinigungsvolumen gezielt. */
  stoerung?: (index: number, vereinigungsVolumen: number) => number,
): SerieAErgebnis {
  const rng = createRng(seed);
  const faelle: SerieAFall[] = [];
  let gueltig = 0;
  let maxAbw = 0;
  let mitUeberlappung = 0;
  const t0 = performance.now();

  for (let index = 0; index < anzahl; index++) {
    const op = OPS[Math.floor(rng() * 3)] as (typeof OPS)[number];
    const scope = new Scope();
    try {
      const a = zufallsKoerper(wasm, scope, rng);
      const b0 = zufallsKoerper(wasm, scope, rng);
      const bb = a.boundingBox();
      const mitte = (k: number) => (bb.min[k]! + bb.max[k]!) / 2;
      const ext = (k: number) => bb.max[k]! - bb.min[k]!;
      const b = scope.track(
        b0.translate([
          mitte(0) + range(rng, -0.6, 0.6) * ext(0),
          mitte(1) + range(rng, -0.6, 0.6) * ext(1),
          mitte(2) + range(rng, -0.6, 0.6) * ext(2),
        ]),
      );
      const vA = a.volume();
      const vB = b.volume();
      const u = scope.track(a.add(b));
      const i = scope.track(a.intersect(b));
      const d = scope.track(a.subtract(b));
      const geprueft = { union: u, intersection: i, difference: d };
      const ergebnis = geprueft[op];

      // 1) Erkannte Fehler: Status, Zahlen, Ausnahmen
      const status = ergebnis.status();
      const vU = stoerung ? stoerung(index, u.volume()) : u.volume();
      const vI = i.volume();
      const vD = d.volume();
      const alleStatus = [u.status(), i.status(), d.status()];
      const nichtOk = alleStatus.find((s) => s !== 'NoError');
      if (status !== 'NoError' || nichtOk) {
        faelle.push({
          index,
          op,
          art: 'erkannt',
          grund: `Status ${status !== 'NoError' ? status : nichtOk}`,
        });
        continue;
      }
      if (![vA, vB, vU, vI, vD].every(Number.isFinite) || u.isEmpty()) {
        faelle.push({
          index,
          op,
          art: 'erkannt',
          grund: 'nicht endliches Volumen oder leere Vereinigung',
        });
        continue;
      }

      // 2) Stille Fehler: Status ok, aber Gegenproben verletzt
      const summe = vA + vB;
      const abwUI = Math.abs(vU + vI - summe) / summe;
      const abwD = Math.abs(vD - (vA - vI)) / summe;
      const grenzenVerletzt =
        vI > Math.min(vA, vB) * (1 + 1e-6) + 1e-9 ||
        vU < Math.max(vA, vB) * (1 - 1e-6) ||
        vD > vA * (1 + 1e-6) ||
        vI < -1e-9 ||
        vD < -1e-9;
      const abw = Math.max(abwUI, abwD);
      if (abw > TOLERANZ || grenzenVerletzt) {
        faelle.push({
          index,
          op,
          art: 'still',
          grund: `Gegenprobe verletzt (Abweichung ${abw.toExponential(2)}, Grenzen ${grenzenVerletzt})`,
        });
        continue;
      }
      maxAbw = Math.max(maxAbw, abw);
      if (vI > 1e-6 * summe) mitUeberlappung++;
      gueltig++;
    } catch (e) {
      faelle.push({ index, op, art: 'erkannt', grund: `Ausnahme: ${(e as Error).message}` });
    } finally {
      scope.dispose();
    }
  }

  return {
    seed,
    anzahl,
    gueltig,
    mitUeberlappung,
    erkannt: faelle.filter((f) => f.art === 'erkannt').length,
    still: faelle.filter((f) => f.art === 'still').length,
    maxGegenprobeAbweichung: maxAbw,
    dauerGesamtMs: performance.now() - t0,
    faelle,
  };
}
