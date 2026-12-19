import { describe, expect, it } from 'vitest';
import { ladeReferenzschrank, volumenBrett } from '../src/referenz';

const schrank = ladeReferenzschrank();
const volumen = (material: string) =>
  schrank.teile.filter((t) => t.material === material).reduce((s, t) => s + volumenBrett(t), 0) /
  1e9;

describe('Referenzschrank-Testdaten gegen die Sollwerte aus Anhang A.3', () => {
  it('hat 44 Teile in der erwarteten Verteilung', () => {
    expect(schrank.teile).toHaveLength(44);
    const anzahl = (key: string) => schrank.teile.filter((t) => t.key === key).length;
    expect(anzahl('seitenteil')).toBe(2);
    expect(anzahl('zwischenwand')).toBe(3);
    expect(anzahl('oberboden')).toBe(4);
    expect(anzahl('unterboden')).toBe(4);
    expect(anzahl('einlegeboden')).toBe(20);
    expect(anzahl('rueckwand')).toBe(3);
    expect(anzahl('frontUnten')).toBe(4);
    expect(anzahl('frontOben')).toBe(4);
  });

  it('stimmt bei den Volumen (m3, Toleranz 1e-6)', () => {
    expect(Math.abs(volumen('korpus') - 0.32165)).toBeLessThan(1e-6);
    expect(Math.abs(volumen('rueckwand') - 0.055584)).toBeLessThan(1e-6);
    expect(Math.abs(volumen('front') - 0.130836)).toBeLessThan(1e-6);
    const summe = volumen('korpus') + volumen('rueckwand') + volumen('front');
    expect(Math.abs(summe - 0.50807)).toBeLessThan(1e-6);
  });

  it('stimmt bei den Flaechen (m2, Toleranz 1e-6)', () => {
    expect(Math.abs(volumen('korpus') / 0.019 - 16.928958)).toBeLessThan(1e-6);
    expect(Math.abs(volumen('rueckwand') / 0.008 - 6.948)).toBeLessThan(1e-6);
    expect(Math.abs(volumen('front') / 0.019 - 6.88608)).toBeLessThan(1e-6);
  });

  it('hat die Kantenlaenge 31,446 m (nur Vorderkanten der Korpusteile)', () => {
    const laenge = (key: string, achse: 0 | 2) =>
      schrank.teile.filter((t) => t.key === key).reduce((s, t) => s + t.size[achse], 0);
    const mm =
      laenge('seitenteil', 2) +
      laenge('zwischenwand', 2) +
      laenge('oberboden', 0) +
      laenge('unterboden', 0) +
      laenge('einlegeboden', 0);
    expect(mm).toBeCloseTo(31446, 6);
  });

  it('hat das Aussenmass 2895 x 580 x 2400 mm', () => {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const t of schrank.teile) {
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k]!, t.origin[k]!);
        max[k] = Math.max(max[k]!, t.origin[k]! + t.size[k]!);
      }
    }
    expect(min).toEqual([0, 0, 0]);
    expect(max.map((v) => Math.round(v * 1e6) / 1e6)).toEqual([2895, 580, 2400]);
  });

  it('hat keine ueberlappenden Bretter (Beruehrung ist erlaubt)', () => {
    const eps = 1e-9;
    let ueberlappungen = 0;
    for (let i = 0; i < schrank.teile.length; i++) {
      for (let j = i + 1; j < schrank.teile.length; j++) {
        const a = schrank.teile[i]!;
        const b = schrank.teile[j]!;
        const ueberlappt = [0, 1, 2].every(
          (k) =>
            Math.min(a.origin[k]! + a.size[k]!, b.origin[k]! + b.size[k]!) -
              Math.max(a.origin[k]!, b.origin[k]!) >
            eps,
        );
        if (ueberlappt) ueberlappungen++;
      }
    }
    expect(ueberlappungen).toBe(0);
  });
});
