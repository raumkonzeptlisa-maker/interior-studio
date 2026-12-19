import { beforeAll, describe, expect, it } from 'vitest';
import { loadManifold, type Wasm } from '../src/manifold';
import { fuehreSerieAAus } from '../src/serieA';

let wasm: Wasm;
beforeAll(async () => {
  wasm = await loadManifold();
});

describe('Serie A: 1.000 Zufallsoperationen (Seed 12345)', () => {
  it('liefert 0 ungueltige Ergebnisse (Go-Kriterium)', () => {
    const r = fuehreSerieAAus(wasm, 12345, 1000);
    expect(r.anzahl).toBe(1000);
    expect(r.faelle).toEqual([]);
    expect(r.erkannt).toBe(0);
    expect(r.still).toBe(0);
    expect(r.gueltig).toBe(1000);
    expect(r.maxGegenprobeAbweichung).toBeLessThan(1e-4);
  });

  it('laeuft nicht leer: ein grosser Teil der Faelle ueberlappt wirklich', () => {
    const r = fuehreSerieAAus(wasm, 12345, 200);
    expect(r.mitUeberlappung).toBeGreaterThan(100);
  });

  it('ist bei gleichem Seed reproduzierbar', () => {
    const a = fuehreSerieAAus(wasm, 777, 100);
    const b = fuehreSerieAAus(wasm, 777, 100);
    expect({ ...a, dauerGesamtMs: 0 }).toEqual({ ...b, dauerGesamtMs: 0 });
  });

  it('erkennt absichtlich eingebaute stille Fehler (Pruefung ist wirksam)', () => {
    // Jedes 10. Vereinigungsvolumen wird um 5 % verfaelscht -> muss als stiller Fehler gezaehlt werden.
    const r = fuehreSerieAAus(wasm, 12345, 100, (i, v) => (i % 10 === 0 ? v * 1.05 : v));
    expect(r.still).toBe(10);
    expect(r.erkannt).toBe(0);
    expect(r.gueltig).toBe(90);
  });
});
