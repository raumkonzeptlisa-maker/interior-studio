import { beforeAll, describe, expect, it } from 'vitest';
import { loadManifold, type Wasm } from '../src/manifold';
import {
  bewerte,
  fuehreReferenzfaelleAus,
  type FallErgebnis,
  referenzfaelle,
} from '../src/referenz';
import { box } from '../src/shapes';
import { Scope } from '../src/manifold';

let wasm: Wasm;
let ergebnisse: FallErgebnis[];

beforeAll(async () => {
  wasm = await loadManifold();
  ergebnisse = fuehreReferenzfaelleAus(wasm);
});

describe('Referenzfaelle (Kriterium: 100 % gueltig, 6.2.1)', () => {
  it('fuehrt alle definierten Faelle aus', () => {
    expect(ergebnisse).toHaveLength(referenzfaelle.length);
    expect(ergebnisse.length).toBeGreaterThanOrEqual(12);
  });

  it('alle Faelle sind gueltig', () => {
    const ungueltig = ergebnisse
      .filter((e) => !e.gueltig)
      .map((e) => `${e.name}: ${e.status}, Abweichung ${e.abweichung}`);
    expect(ungueltig).toEqual([]);
  });

  it('alle Faelle liegen im Go-Bereich der Genauigkeit (unter 0,01 %)', () => {
    for (const e of ergebnisse) expect(e.abweichung, e.name).toBeLessThan(1e-4);
  });

  it('die Vereinigung der 44 Bretter erhaelt das Gesamtvolumen (0,50807 m3)', () => {
    const e = ergebnisse.find((x) => x.name === 'schrank-44-bretter-vereinigung')!;
    expect(Math.abs(e.volumen / 1e9 - 0.50807)).toBeLessThan(1e-6);
  });
});

describe('Die Pruefung selbst erkennt Fehler (kein leerer Test)', () => {
  it('markiert ein falsches Soll-Volumen als ungueltig', () => {
    const scope = new Scope();
    try {
      const m = box(wasm, scope, [0, 0, 0], [100, 100, 100]);
      expect(bewerte('richtig', m, 1_000_000, performance.now()).gueltig).toBe(true);
      expect(bewerte('falsch um 1 Prozent', m, 1_010_000, performance.now()).gueltig).toBe(false);
    } finally {
      scope.dispose();
    }
  });

  it('markiert ein leeres Ergebnis als ungueltig', () => {
    const scope = new Scope();
    try {
      const a = box(wasm, scope, [0, 0, 0], [10, 10, 10]);
      const b = box(wasm, scope, [100, 100, 100], [10, 10, 10]);
      const leer = scope.track(a.intersect(b));
      expect(bewerte('leer', leer, 1000, performance.now()).gueltig).toBe(false);
    } finally {
      scope.dispose();
    }
  });
});
