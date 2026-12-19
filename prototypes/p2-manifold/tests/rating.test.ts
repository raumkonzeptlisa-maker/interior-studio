import { describe, expect, it } from 'vitest';
import { bewerte, type BewertungEingabe } from '../src/rating';

const gut: BewertungEingabe = {
  referenzfaelle: { gueltig: 10, anzahl: 10 },
  serieA: { anzahl: 1000, erkannt: 0, still: 0 },
  genauigkeit: 1e-9,
  dauer: [
    { zielDreiecke: 1000, median: 2, p95: 5 },
    { zielDreiecke: 10000, median: 12, p95: 14 },
    { zielDreiecke: 20000, median: 22, p95: 25 },
  ],
  union44: { median: 10 },
  speicherZuwachsMB: 1,
  uiBlockadeMs: 10,
};

const urteil = (e: BewertungEingabe, pruefpunktStart: string) =>
  bewerte(e).einzel.find((x) => x.pruefpunkt.startsWith(pruefpunktStart))!.urteil;

describe('Urteilsregel 6.2.1', () => {
  it('vergibt Go, wenn alle Pruefpunkte Go sind', () => {
    const r = bewerte(gut);
    expect(r.gesamt).toBe('Go');
    expect(r.vorlaeufig).toBe(false);
  });

  it('Referenzfaelle: jeder ungueltige Fall ist No-Go', () => {
    expect(urteil({ ...gut, referenzfaelle: { gueltig: 9, anzahl: 10 } }, 'Referenz')).toBe(
      'No-Go',
    );
  });

  it.each([
    [0, 0, 'Go'],
    [1, 0, 'Bedingtes Go'],
    [5, 0, 'Bedingtes Go'],
    [6, 0, 'No-Go'],
    [0, 1, 'No-Go'],
    [3, 1, 'No-Go'],
  ])('Serie A: %i erkannt, %i still -> %s', (erkannt, still, erwartet) => {
    expect(urteil({ ...gut, serieA: { anzahl: 1000, erkannt, still } }, 'Serie A')).toBe(erwartet);
  });

  it('Serie A: bedingtes Go wird No-Go, wenn der Nachtest scheitert', () => {
    const e = { ...gut, serieA: { anzahl: 1000, erkannt: 2, still: 0, nachtestBestanden: false } };
    expect(urteil(e, 'Serie A')).toBe('No-Go');
  });

  it.each([
    [0.00009, 'Go'],
    [0.0001, 'Bedingtes Go'],
    [0.001, 'Bedingtes Go'],
    [0.0011, 'No-Go'],
  ])('Genauigkeit %f -> %s', (abw, erwartet) => {
    expect(urteil({ ...gut, genauigkeit: abw }, 'Genauigkeit')).toBe(erwartet);
  });

  it.each([
    [49.9, 99.9, 'Go'],
    [50, 50, 'Bedingtes Go'],
    [10, 100, 'Bedingtes Go'],
    [200, 500, 'Bedingtes Go'],
    [200.1, 10, 'No-Go'],
    [10, 500.1, 'No-Go'],
  ])('Dauer Median %f / p95 %f -> %s', (median, p95, erwartet) => {
    const e = { ...gut, dauer: [{ zielDreiecke: 20000, median, p95 }] };
    expect(urteil(e, 'Dauer')).toBe(erwartet);
  });

  it.each([
    [199.9, 'Go'],
    [200, 'Bedingtes Go'],
    [1000, 'Bedingtes Go'],
    [1000.1, 'No-Go'],
  ])('Vereinigung der 44 Bretter %f ms -> %s', (median, erwartet) => {
    expect(urteil({ ...gut, union44: { median } }, 'Vereinigung')).toBe(erwartet);
  });

  it.each([
    [99.9, 'Go'],
    [100, 'Bedingtes Go'],
    [250, 'Bedingtes Go'],
    [250.1, 'No-Go'],
  ])('Speicherzuwachs %f MB -> %s', (mb, erwartet) => {
    expect(urteil({ ...gut, speicherZuwachsMB: mb }, 'Speicher')).toBe(erwartet);
  });

  it.each([
    [50, 'Go'],
    [50.1, 'No-Go'],
  ])('Blockade der Oberflaeche %f ms -> %s', (ms, erwartet) => {
    expect(urteil({ ...gut, uiBlockadeMs: ms }, 'Blockade')).toBe(erwartet);
  });

  it('ohne Browser-Messung ist das Gesamturteil vorlaeufig', () => {
    const ohne: BewertungEingabe = { ...gut };
    delete ohne.uiBlockadeMs;
    const r = bewerte(ohne);
    expect(r.vorlaeufig).toBe(true);
    expect(r.gesamt).toBe('Go');
  });

  it('ohne Speichermessung (Browser) ist das Gesamturteil ebenfalls vorlaeufig', () => {
    const ohne: BewertungEingabe = { ...gut };
    delete ohne.speicherZuwachsMB;
    const r = bewerte(ohne);
    expect(r.vorlaeufig).toBe(true);
    expect(r.einzel.find((x) => x.pruefpunkt.startsWith('Speicher'))!.urteil).toBe(
      'nicht gemessen',
    );
  });

  it('das schlechteste Einzelurteil entscheidet', () => {
    expect(bewerte({ ...gut, speicherZuwachsMB: 150 }).gesamt).toBe('Bedingtes Go');
    expect(bewerte({ ...gut, speicherZuwachsMB: 150, genauigkeit: 0.01 }).gesamt).toBe('No-Go');
  });
});
