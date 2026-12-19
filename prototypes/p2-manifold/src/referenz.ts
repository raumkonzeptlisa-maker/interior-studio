import schrankDaten from '../data/referenzschrank.json';
import { force, type Manifold, type Scope, type Wasm, withScope } from './manifold';
import { box, cylinderZ, polygonPrismVolume, type Vec3 } from './shapes';

export interface Brett {
  key: string;
  index: number;
  material: 'korpus' | 'rueckwand' | 'front';
  origin: Vec3;
  size: Vec3;
}
export interface Referenzschrank {
  aussenmass: Vec3;
  teile: Brett[];
}

/** Testdaten (Abschnitt 2.D, TESTWERTE). Als JSON-Import, damit der Code in Node und im Browser laeuft. */
export function ladeReferenzschrank(): Referenzschrank {
  return schrankDaten as unknown as Referenzschrank;
}

export const volumenBrett = (b: Brett): number => b.size[0] * b.size[1] * b.size[2];

export interface FallErgebnis {
  name: string;
  status: string;
  volumen: number;
  erwartet: number;
  /** Relative Abweichung vom berechneten Sollwert (0,0001 = 0,01 %). */
  abweichung: number;
  /** Gueltig im Sinne von 6.2.1: Status ok, nicht leer, endlich, Abweichung hoechstens 0,1 %. */
  gueltig: boolean;
  dauerMs: number;
  dreiecke: number;
}

/** Abweichung ueber dieser Grenze macht ein Ergebnis ungueltig (No-Go-Grenze der Genauigkeit, 6.2.1). */
export const UNGUELTIG_AB_ABWEICHUNG = 1e-3;

/** Prueft ein Ergebnis gegen den berechneten Sollwert (exportiert, damit die Pruefung selbst testbar ist). */
export function bewerte(name: string, m: Manifold, erwartet: number, t0: number): FallErgebnis {
  const dreiecke = force(m);
  const dauerMs = performance.now() - t0;
  const status = m.status();
  const volumen = m.volume();
  const abweichung = Math.abs(volumen - erwartet) / erwartet;
  const gueltig =
    status === 'NoError' &&
    !m.isEmpty() &&
    Number.isFinite(volumen) &&
    abweichung <= UNGUELTIG_AB_ABWEICHUNG;
  return { name, status, volumen, erwartet, abweichung, gueltig, dauerMs, dreiecke };
}

type Fall = (wasm: Wasm) => FallErgebnis;

function wandMitOeffnungen(wasm: Wasm, scope: Scope, ueberstand: number): Manifold {
  const L = 4200,
    T = 145,
    H = 2500;
  const wand = box(wasm, scope, [0, 0, 0], [L, T, H]);
  const u = ueberstand;
  // Tuer 900 x 2100 (Brüstung 0), Fenster 1200 x 1300 (Brüstung 900)
  const tuer = box(wasm, scope, [300, -u, -u], [900, T + 2 * u, 2100 + u]);
  const fenster = box(wasm, scope, [1500, -u, 900], [1200, T + 2 * u, 1300]);
  return scope.track(scope.track(wand.subtract(tuer)).subtract(fenster));
}
const wandSoll = 4200 * 145 * 2500 - 900 * 2100 * 145 - 1200 * 1300 * 145;

function brettMitBohrungen(wasm: Wasm, scope: Scope, ueberstand: number): Manifold {
  const brett = box(wasm, scope, [0, 0, 0], [698, 520, 19]);
  const loecher: Manifold[] = [];
  for (const y of [30, 490]) {
    for (let i = 0; i < 10; i++) {
      loecher.push(
        cylinderZ(wasm, scope, 40 + i * 62, y, -ueberstand, 2.5, 19 + 2 * ueberstand, 32),
      );
    }
  }
  const alle = scope.track(wasm.Manifold.union(loecher));
  return scope.track(brett.subtract(alle));
}
const brettSoll = 698 * 520 * 19 - 20 * polygonPrismVolume(32, 2.5, 19);

const DACH_K = Math.tan((35 * Math.PI) / 180);
const dachSoll = (() => {
  const L = 4200,
    W = 3600,
    kniestock = 1000,
    H = 2500;
  const xs = (H - kniestock) / DACH_K;
  return W * (kniestock * xs + (DACH_K * xs * xs) / 2 + H * (L - xs));
})();

export const referenzfaelle: Array<{ name: string; run: Fall }> = [
  {
    name: 'schrank-44-bretter-vereinigung',
    run: (wasm) =>
      withScope((scope) => {
        const schrank = ladeReferenzschrank();
        const t0 = performance.now();
        const teile = schrank.teile.map((b) => box(wasm, scope, b.origin, b.size));
        const u = scope.track(wasm.Manifold.union(teile));
        return bewerte(
          'schrank-44-bretter-vereinigung',
          u,
          schrank.teile.reduce((s, b) => s + volumenBrett(b), 0),
          t0,
        );
      }),
  },
  {
    name: 'bretter-reihe-10-buendig',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        const teile = Array.from({ length: 10 }, (_, i) =>
          box(wasm, scope, [i * 700, 0, 0], [700, 553, 19]),
        );
        const u = scope.track(wasm.Manifold.union(teile));
        return bewerte('bretter-reihe-10-buendig', u, 10 * 700 * 553 * 19, t0);
      }),
  },
  {
    name: 'wand-tuer-fenster-buendig',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        return bewerte(
          'wand-tuer-fenster-buendig',
          wandMitOeffnungen(wasm, scope, 0),
          wandSoll,
          t0,
        );
      }),
  },
  {
    name: 'wand-tuer-fenster-ueberstand',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        return bewerte(
          'wand-tuer-fenster-ueberstand',
          wandMitOeffnungen(wasm, scope, 1),
          wandSoll,
          t0,
        );
      }),
  },
  {
    name: 'brett-20-bohrungen-buendig',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        return bewerte(
          'brett-20-bohrungen-buendig',
          brettMitBohrungen(wasm, scope, 0),
          brettSoll,
          t0,
        );
      }),
  },
  {
    name: 'brett-20-bohrungen-durchgehend',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        return bewerte(
          'brett-20-bohrungen-durchgehend',
          brettMitBohrungen(wasm, scope, 1),
          brettSoll,
          t0,
        );
      }),
  },
  {
    name: 'halbraumschnitt-dachschraege-35grad',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        const raum = box(wasm, scope, [0, 0, 0], [4200, 3600, 2500]);
        const norm = Math.hypot(DACH_K, 1);
        // Behalten wird der Teil unter der Dachflaeche z = 1000 + tan(35 Grad) * x.
        const unter = scope.track(raum.trimByPlane([DACH_K / norm, 0, -1 / norm], -1000 / norm));
        return bewerte('halbraumschnitt-dachschraege-35grad', unter, dachSoll, t0);
      }),
  },
  {
    name: 'zwei-quader-vereinigung',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        const a = box(wasm, scope, [0, 0, 0], [1000, 600, 400]);
        const b = box(wasm, scope, [300, 200, 100], [1000, 600, 400]);
        const u = scope.track(a.add(b));
        const ueberlappung = 700 * 400 * 300;
        return bewerte('zwei-quader-vereinigung', u, 2 * 1000 * 600 * 400 - ueberlappung, t0);
      }),
  },
  {
    name: 'zwei-quader-differenz',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        const a = box(wasm, scope, [0, 0, 0], [1000, 600, 400]);
        const b = box(wasm, scope, [300, 200, 100], [1000, 600, 400]);
        const d = scope.track(a.subtract(b));
        return bewerte('zwei-quader-differenz', d, 1000 * 600 * 400 - 700 * 400 * 300, t0);
      }),
  },
  {
    name: 'zwei-quader-schnitt',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        const a = box(wasm, scope, [0, 0, 0], [1000, 600, 400]);
        const b = box(wasm, scope, [300, 200, 100], [1000, 600, 400]);
        const s = scope.track(a.intersect(b));
        return bewerte('zwei-quader-schnitt', s, 700 * 400 * 300, t0);
      }),
  },
];

// Pruefschritt 7 aus 6.2: Massstab. Koordinaten bis 10.000 mm und Details bis 0,1 mm.
referenzfaelle.push(
  {
    name: 'feines-detail-weit-vom-ursprung',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        // Block 100 x 100 x 100 bei x = y = z = 10.000 mm, durchgehender Schlitz von nur 0,1 mm Breite.
        const block = box(wasm, scope, [10000, 10000, 10000], [100, 100, 100]);
        const schlitz = box(wasm, scope, [10049.95, 9999, 9999], [0.1, 102, 102]);
        const ergebnis = scope.track(block.subtract(schlitz));
        return bewerte(
          'feines-detail-weit-vom-ursprung',
          ergebnis,
          1_000_000 - 0.1 * 100 * 100,
          t0,
        );
      }),
  },
  {
    name: 'duenne-platte-bei-10000mm',
    run: (wasm) =>
      withScope((scope) => {
        const t0 = performance.now();
        // Brett 500 x 500 x 19 mit aufgelegter Platte von 0,1 mm Dicke (buendig, beruehrend).
        const brett = box(wasm, scope, [10000, 10000, 10000], [500, 500, 19]);
        const folie = box(wasm, scope, [10000, 10000, 10019], [500, 500, 0.1]);
        const u = scope.track(wasm.Manifold.union([brett, folie]));
        return bewerte('duenne-platte-bei-10000mm', u, 500 * 500 * 19 + 500 * 500 * 0.1, t0);
      }),
  },
);

export function fuehreReferenzfaelleAus(wasm: Wasm): FallErgebnis[] {
  return referenzfaelle.map((f) => f.run(wasm));
}
