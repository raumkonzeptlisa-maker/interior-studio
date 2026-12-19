/**
 * Urteilsregel und Schwellenwerte fuer P2 nach Abschnitt 6.2.1 (Architektur v0.4.1).
 * Diese Datei ist die einzige Stelle im Code, an der die Schwellenwerte stehen.
 */
export type Urteil = 'Go' | 'Bedingtes Go' | 'No-Go' | 'nicht gemessen';

export interface Einzelurteil {
  pruefpunkt: string;
  wert: string;
  urteil: Urteil;
}

export interface BewertungEingabe {
  referenzfaelle: { gueltig: number; anzahl: number };
  serieA: { anzahl: number; erkannt: number; still: number; nachtestBestanden?: boolean };
  /** groesste relative Abweichung in den berechenbaren Faellen (0,0001 = 0,01 %) */
  genauigkeit: number;
  /** Klassen bis 20.000 Dreiecke: Median und 95. Perzentil in ms */
  dauer: Array<{ zielDreiecke: number; median: number; p95: number }>;
  union44: { median: number };
  /** Zuwachs des Prozessspeichers in MB (nur in Node messbar) */
  speicherZuwachsMB?: number;
  /** laengste Blockade der Oberflaeche am Stueck in ms (nur im Browser messbar) */
  uiBlockadeMs?: number;
}

const f = (x: number, stellen = 2) => x.toFixed(stellen).replace('.', ',');

function schlechter(a: Urteil, b: Urteil): Urteil {
  const rang: Record<Urteil, number> = {
    Go: 0,
    'nicht gemessen': 0,
    'Bedingtes Go': 1,
    'No-Go': 2,
  };
  return rang[b] > rang[a] ? b : a;
}

export function bewerte(e: BewertungEingabe): {
  einzel: Einzelurteil[];
  gesamt: Urteil;
  vorlaeufig: boolean;
} {
  const einzel: Einzelurteil[] = [];

  einzel.push({
    pruefpunkt: 'Referenzfaelle',
    wert: `${e.referenzfaelle.gueltig} von ${e.referenzfaelle.anzahl} gueltig`,
    urteil: e.referenzfaelle.gueltig === e.referenzfaelle.anzahl ? 'Go' : 'No-Go',
  });

  const ungueltig = e.serieA.erkannt + e.serieA.still;
  let serie: Urteil;
  if (e.serieA.still > 0 || ungueltig > 5) serie = 'No-Go';
  else if (ungueltig === 0) serie = 'Go';
  else if (e.serieA.nachtestBestanden === false) serie = 'No-Go';
  else serie = 'Bedingtes Go';
  einzel.push({
    pruefpunkt: `Serie A (${e.serieA.anzahl} Operationen)`,
    wert: `${ungueltig} ungueltig (${e.serieA.erkannt} erkannt, ${e.serieA.still} still)`,
    urteil: serie,
  });

  einzel.push({
    pruefpunkt: 'Genauigkeit (Volumen)',
    wert: `${f(e.genauigkeit * 100, 5)} % groesste Abweichung`,
    urteil: e.genauigkeit < 1e-4 ? 'Go' : e.genauigkeit <= 1e-3 ? 'Bedingtes Go' : 'No-Go',
  });

  for (const k of e.dauer) {
    let u: Urteil;
    if (k.median < 50 && k.p95 < 100) u = 'Go';
    else if (k.median <= 200 && k.p95 <= 500) u = 'Bedingtes Go';
    else u = 'No-Go';
    einzel.push({
      pruefpunkt: `Dauer ${k.zielDreiecke} Dreiecke`,
      wert: `Median ${f(k.median, 1)} ms, p95 ${f(k.p95, 1)} ms`,
      urteil: u,
    });
  }

  einzel.push({
    pruefpunkt: 'Vereinigung der 44 Bretter',
    wert: `Median ${f(e.union44.median, 1)} ms`,
    urteil: e.union44.median < 200 ? 'Go' : e.union44.median <= 1000 ? 'Bedingtes Go' : 'No-Go',
  });

  einzel.push({
    pruefpunkt: 'Blockade der Oberflaeche',
    wert:
      e.uiBlockadeMs === undefined
        ? 'nur im Browser auf Geraet A messbar'
        : `${f(e.uiBlockadeMs, 1)} ms am Stueck`,
    urteil: e.uiBlockadeMs === undefined ? 'nicht gemessen' : e.uiBlockadeMs <= 50 ? 'Go' : 'No-Go',
  });

  const mb = e.speicherZuwachsMB;
  einzel.push({
    pruefpunkt: 'Speicherzuwachs (1.000 Operationen)',
    wert: mb === undefined ? 'nur in Node messbar' : `${f(mb, 1)} MB`,
    urteil:
      mb === undefined ? 'nicht gemessen' : mb < 100 ? 'Go' : mb <= 250 ? 'Bedingtes Go' : 'No-Go',
  });

  const gesamt = einzel.reduce<Urteil>((acc, x) => schlechter(acc, x.urteil), 'Go');
  const vorlaeufig = einzel.some((x) => x.urteil === 'nicht gemessen');
  return { einzel, gesamt, vorlaeufig };
}
