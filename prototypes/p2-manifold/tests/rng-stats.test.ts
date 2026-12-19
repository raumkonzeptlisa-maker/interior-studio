import { describe, expect, it } from 'vitest';
import { createRng } from '../src/rng';
import { median, percentile, summarize } from '../src/stats';

describe('Zufallsgenerator', () => {
  it('liefert bei gleichem Seed dieselbe Folge', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b));
  });
  it('liefert bei anderem Seed eine andere Folge', () => {
    expect(createRng(1)()).not.toBe(createRng(2)());
  });
  it('bleibt im Bereich [0, 1)', () => {
    const r = createRng(7);
    for (let i = 0; i < 10_000; i++) {
      const x = r();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});

describe('Statistik', () => {
  it('berechnet den Median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
  it('berechnet das 95. Perzentil nach Nearest-Rank', () => {
    const werte = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(percentile(werte, 95)).toBe(95);
    expect(percentile([5], 95)).toBe(5);
  });
  it('fasst eine Messreihe zusammen', () => {
    const s = summarize([10, 20, 30, 40, 50]);
    expect(s).toMatchObject({ n: 5, min: 10, median: 30, max: 50 });
  });
});
