import { beforeAll, describe, expect, it } from 'vitest';
import { loadManifold, Scope, type Wasm } from '../src/manifold';

let wasm: Wasm;
beforeAll(async () => {
  wasm = await loadManifold();
});

// Pruefung aus Abschnitt 6.2 (Bibliotheken): Ist die in Manifold enthaltene Querschnitts-Funktion fuer Profile
// verfuegbar? Grundlage fuer Extrusion und Rotation in M3. (Clipper2 wird in P3 getestet, nicht hier.)
describe('Profile ueber die Querschnitts-Funktion von Manifold', () => {
  it('extrudiert ein L-foermiges Profil auf das erwartete Volumen', () => {
    const scope = new Scope();
    try {
      // L-Profil in mm: 4200 x 3600 mit ausgeschnittener Ecke 1500 x 1200  -> Flaeche 15,12 m2 - 1,8 m2
      const profil = [
        [0, 0],
        [4200, 0],
        [4200, 3600],
        [1500, 3600],
        [1500, 2400],
        [0, 2400],
      ] as [number, number][];
      const cs = new wasm.CrossSection(profil);
      const m = scope.track(wasm.Manifold.extrude(cs, 2500));
      const flaeche = 4200 * 3600 - 1500 * 1200 - 0; // Gesamtrechteck minus Ausschnitt oben links
      // Ausschnitt: x 0..1500, y 2400..3600 -> 1500 x 1200
      expect(m.status()).toBe('NoError');
      expect(Math.abs(m.volume() - flaeche * 2500) / (flaeche * 2500)).toBeLessThan(1e-9);
      cs.delete();
    } finally {
      scope.dispose();
    }
  });

  it('rotiert ein Rechteckprofil zu einem Zylinder-aehnlichen Koerper', () => {
    const scope = new Scope();
    try {
      const cs = new wasm.CrossSection([
        [0, 0],
        [100, 0],
        [100, 500],
        [0, 500],
      ] as [number, number][]);
      const m = scope.track(wasm.Manifold.revolve(cs, 64));
      const soll = 0.5 * 64 * 100 * 100 * Math.sin((2 * Math.PI) / 64) * 500;
      expect(m.status()).toBe('NoError');
      expect(Math.abs(m.volume() - soll) / soll).toBeLessThan(1e-6);
      cs.delete();
    } finally {
      scope.dispose();
    }
  });
});
