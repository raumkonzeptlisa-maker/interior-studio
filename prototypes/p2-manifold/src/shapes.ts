import type { Manifold, Scope, Wasm } from './manifold';

export type Vec3 = [number, number, number];

/** Quader mit kleinster Ecke bei origin und Kantenlaengen size (Millimeter). */
export function box(wasm: Wasm, scope: Scope, origin: Vec3, size: Vec3): Manifold {
  const cube = scope.track(wasm.Manifold.cube(size, false));
  return scope.track(cube.translate(origin));
}

/** Zylinder mit Achse in Z-Richtung, Mittelpunkt der Grundflaeche bei (x, y, z0). */
export function cylinderZ(
  wasm: Wasm,
  scope: Scope,
  x: number,
  y: number,
  z0: number,
  radius: number,
  height: number,
  segments: number,
): Manifold {
  const cyl = scope.track(wasm.Manifold.cylinder(height, radius, radius, segments, false));
  return scope.track(cyl.translate([x, y, z0]));
}

/** Exaktes Volumen eines regelmaessigen n-Eck-Prismas (so approximiert Manifold einen Zylinder). */
export function polygonPrismVolume(segments: number, radius: number, height: number): number {
  return 0.5 * segments * radius * radius * Math.sin((2 * Math.PI) / segments) * height;
}

/** Waehlt die Segmentzahl einer Kugel so, dass sie moeglichst nahe an targetTris Dreiecken liegt. */
export function sphereSegmentsForTris(wasm: Wasm, targetTris: number): number {
  let best = 8;
  let bestDiff = Infinity;
  const guess = Math.round(Math.sqrt(2 * targetTris));
  for (let n = Math.max(8, guess - 6); n <= guess + 6; n++) {
    const s = wasm.Manifold.sphere(100, n);
    const diff = Math.abs(s.numTri() - targetTris);
    s.delete();
    if (diff < bestDiff) {
      bestDiff = diff;
      best = n;
    }
  }
  return best;
}
