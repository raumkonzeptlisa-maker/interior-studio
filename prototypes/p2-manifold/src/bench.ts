import { force, Scope, type Wasm } from './manifold';
import { ladeReferenzschrank } from './referenz';
import { box, sphereSegmentsForTris } from './shapes';
import { summarize, type Summary } from './stats';

export interface KlassenErgebnis {
  /** Soll-Dreiecke beider Eingaben zusammen */
  zielDreiecke: number;
  /** Tatsaechliche Dreiecke beider Eingaben zusammen */
  eingabeDreiecke: number;
  alle: Summary;
  proOperation: Record<'union' | 'difference' | 'intersection', Summary>;
  ausgabeDreiecke: number;
  /** Nur gemessen, nicht bewertet (20.000 bis 50.000 Dreiecke), siehe 6.2.1 */
  bewertet: boolean;
}

export const KLASSEN = [1000, 10000, 20000, 50000] as const;

/**
 * Leistung je Eingabegroesse (Summe der Dreiecke beider Operanden). Zwei ueberlappende Kugeln.
 * Gemessen wird die Operation inklusive Erzwingen der Auswertung (numTri), ohne Erzeugen der Eingaben.
 */
export function messeKlasse(
  wasm: Wasm,
  zielDreiecke: number,
  wiederholungen: number,
): KlassenErgebnis {
  const segmente = sphereSegmentsForTris(wasm, zielDreiecke / 2);
  const scope = new Scope();
  try {
    const a = scope.track(wasm.Manifold.sphere(500, segmente));
    const b = scope.track(wasm.Manifold.sphere(500, segmente).translate([250, 100, 50]));
    const eingabeDreiecke = a.numTri() + b.numTri();
    const proben: Record<string, number[]> = { union: [], difference: [], intersection: [] };
    let ausgabeDreiecke = 0;
    const ops = {
      union: () => a.add(b),
      difference: () => a.subtract(b),
      intersection: () => a.intersect(b),
    } as const;
    for (const op of Object.keys(ops) as Array<keyof typeof ops>) {
      for (let r = -3; r < wiederholungen; r++) {
        const t0 = performance.now();
        const ergebnis = ops[op]();
        const n = force(ergebnis);
        const dt = performance.now() - t0;
        ergebnis.delete();
        if (r >= 0) proben[op]!.push(dt);
        ausgabeDreiecke = Math.max(ausgabeDreiecke, n);
      }
    }
    const alle = [...proben.union!, ...proben.difference!, ...proben.intersection!];
    return {
      zielDreiecke,
      eingabeDreiecke,
      alle: summarize(alle),
      proOperation: {
        union: summarize(proben.union!),
        difference: summarize(proben.difference!),
        intersection: summarize(proben.intersection!),
      },
      ausgabeDreiecke,
      bewertet: zielDreiecke <= 20000,
    };
  } finally {
    scope.dispose();
  }
}

/** Dauer der Vereinigung der 44 Bretter des Referenzschranks (ohne Erzeugen der Quader). */
export function messeUnion44(wasm: Wasm, wiederholungen: number): Summary {
  const schrank = ladeReferenzschrank();
  const scope = new Scope();
  try {
    const teile = schrank.teile.map((b) => box(wasm, scope, b.origin, b.size));
    const proben: number[] = [];
    for (let r = -3; r < wiederholungen; r++) {
      const t0 = performance.now();
      const u = wasm.Manifold.union(teile);
      force(u);
      const dt = performance.now() - t0;
      u.delete();
      if (r >= 0) proben.push(dt);
    }
    return summarize(proben);
  } finally {
    scope.dispose();
  }
}
