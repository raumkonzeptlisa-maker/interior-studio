import { Scope, type Wasm } from './manifold';
import { createRng, range } from './rng';

export interface SpeicherErgebnis {
  operationen: number;
  gcVerfuegbar: boolean;
  /** Zuwachs des Prozessspeichers (RSS) in MB zwischen Aufwaermphase und Ende, mit Freigabe aller Objekte */
  zuwachsMitFreigabeMB: number;
  /** Zur Veranschaulichung: derselbe Ablauf ohne Freigabe (nur 200 Operationen) */
  zuwachsOhneFreigabe200MB: number;
}

const mb = (bytes: number) => bytes / (1024 * 1024);

function gc(): boolean {
  const g = (globalThis as { gc?: () => void }).gc;
  if (typeof g === 'function') {
    g();
    g();
    return true;
  }
  return false;
}

function eineOperation(wasm: Wasm, rng: () => number, freigeben: boolean): void {
  const scope = new Scope();
  // Bewusst mittelgrosse Koerper (einige tausend Dreiecke), damit ein Leck messbar waere.
  const a = scope.track(wasm.Manifold.sphere(range(rng, 300, 600), 96));
  const b = scope.track(
    wasm.Manifold.cylinder(range(rng, 700, 1200), range(rng, 50, 250), -1, 128, true),
  );
  const br = scope.track(b.rotate([range(rng, 0, 90), range(rng, 0, 90), 0]));
  const u = a.subtract(br);
  u.numTri();
  if (freigeben) {
    u.delete();
    scope.dispose();
  }
}

/** Speicherverhalten: 1.000 Operationen mit Freigabe aller Objekte (Aufwaermphase vorher). */
export function messeSpeicher(
  wasm: Wasm,
  operationen = 1000,
  aufwaermen = 200,
  ohneFreigabe = 200,
): SpeicherErgebnis {
  const rng = createRng(4711);
  for (let i = 0; i < aufwaermen; i++) eineOperation(wasm, rng, true);
  const gcVerfuegbar = gc();
  const vorher = process.memoryUsage().rss;
  for (let i = 0; i < operationen; i++) eineOperation(wasm, rng, true);
  gc();
  const nachher = process.memoryUsage().rss;

  const vorOhne = process.memoryUsage().rss;
  for (let i = 0; i < ohneFreigabe; i++) eineOperation(wasm, rng, false);
  const nachOhne = process.memoryUsage().rss;

  return {
    operationen,
    gcVerfuegbar,
    zuwachsMitFreigabeMB: mb(nachher - vorher),
    zuwachsOhneFreigabe200MB: mb(nachOhne - vorOhne),
  };
}
