import { beforeAll, describe, expect, it } from 'vitest';
import { messeKlasse, messeUnion44 } from '../src/bench';
import { loadManifold, type Wasm } from '../src/manifold';
import { messeSpeicher } from '../src/memory';

let wasm: Wasm;
beforeAll(async () => {
  wasm = await loadManifold();
});

// Nur Rauchtests: Die verbindlichen Leistungswerte stammen ausschliesslich aus der Messung auf Geraet A.
describe('Messfunktionen (Rauchtests, keine Leistungsbewertung)', () => {
  it('messeKlasse liefert plausible Strukturen', () => {
    const k = messeKlasse(wasm, 1000, 3);
    expect(k.alle.n).toBe(9);
    expect(k.eingabeDreiecke).toBeGreaterThan(800);
    expect(k.eingabeDreiecke).toBeLessThan(1300);
    expect(k.alle.median).toBeGreaterThan(0);
    expect(k.bewertet).toBe(true);
  });

  it('Klassen ueber 20.000 Dreiecke werden nicht bewertet', () => {
    expect(messeKlasse(wasm, 50000, 1).bewertet).toBe(false);
  });

  it('messeUnion44 liefert Messwerte', () => {
    const s = messeUnion44(wasm, 3);
    expect(s.n).toBe(3);
    expect(s.median).toBeGreaterThan(0);
  });

  it('messeSpeicher laeuft durch', () => {
    const m = messeSpeicher(wasm, 20, 5, 5);
    expect(m.operationen).toBe(20);
    expect(Number.isFinite(m.zuwachsMitFreigabeMB)).toBe(true);
  });
});
