/**
 * Fuehrt alle P2-Messungen aus und schreibt report/messwerte-<label>.json.
 * Aufruf: pnpm p2:messung -- --label=geraet-a [--seed=12345] [--reps=15]
 * WICHTIG: Fuer das verbindliche Urteil muss dieses Skript auf Geraet A laufen (nicht in der CI, nicht in der Sandbox).
 */
import { writeFileSync } from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { messeKlasse, KLASSEN, messeUnion44, type KlassenErgebnis } from '../src/bench';
import { median } from '../src/stats';
import { loadManifold } from '../src/manifold';
import { messeSpeicher } from '../src/memory';
import { bewerte } from '../src/rating';
import { fuehreReferenzfaelleAus } from '../src/referenz';
import { fuehreSerieAAus } from '../src/serieA';

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .filter((a) => a.startsWith('--'))
    .map((a) => a.slice(2).split('=') as [string, string]),
);
const label = args.label ?? 'lokal';
const seed = Number(args.seed ?? 12345);
const reps = Number(args.reps ?? 15);
/** Anzahl der Laeufe der Leistungsmessung; maßgeblich ist der Median der Laeufe (6.2.1: drei Laeufe auf Geraet A). */
const laeufe = Math.max(1, Number(args.laeufe ?? 1));

const wasm = await loadManifold();
const meta = {
  label,
  datum: new Date().toISOString(),
  manifoldVersion: wasm.version().join('.'),
  node: process.version,
  os: `${os.type()} ${os.release()} (${os.arch()})`,
  cpu: os.cpus()[0]?.model ?? 'unbekannt',
  kerne: os.cpus().length,
  arbeitsspeicherGB: Math.round((os.totalmem() / 1024 ** 3) * 10) / 10,
  seed,
  wiederholungen: reps,
  laeufe,
};
console.log('Messung', meta);

console.log('1/5 Referenzfaelle ...');
const referenzfaelle = fuehreReferenzfaelleAus(wasm);
console.log('2/5 Serie A (1000 Operationen) ...');
const serieA = fuehreSerieAAus(wasm, seed, 1000);
console.log(`3/5 Leistung je Eingabegroesse (${laeufe} Lauf/Laeufe) ...`);
const laufKlassen: KlassenErgebnis[][] = [];
const laufUnion = [];
for (let l = 0; l < laeufe; l++) {
  laufKlassen.push(KLASSEN.map((k) => messeKlasse(wasm, k, reps)));
  laufUnion.push(messeUnion44(wasm, 20));
}
// Aggregation: Median der Lauf-Mediane und Lauf-p95-Werte (bei einem Lauf unveraendert).
const klassen: KlassenErgebnis[] = KLASSEN.map((_, i) => {
  const proLauf = laufKlassen.map((lauf) => lauf[i] as KlassenErgebnis);
  const erster = proLauf[0] as KlassenErgebnis;
  return {
    ...erster,
    alle: {
      ...erster.alle,
      median: median(proLauf.map((k) => k.alle.median)),
      p95: median(proLauf.map((k) => k.alle.p95)),
      max: Math.max(...proLauf.map((k) => k.alle.max)),
    },
  };
});
console.log('4/5 Vereinigung der 44 Bretter ...');
const union44 = {
  ...(laufUnion[0] as (typeof laufUnion)[number]),
  median: median(laufUnion.map((u) => u.median)),
  p95: median(laufUnion.map((u) => u.p95)),
  max: Math.max(...laufUnion.map((u) => u.max)),
};
console.log('5/5 Speicher ...');
const speicher = messeSpeicher(wasm, 1000);

const genauigkeit = Math.max(...referenzfaelle.map((r) => r.abweichung));
const bewertung = bewerte({
  referenzfaelle: {
    gueltig: referenzfaelle.filter((r) => r.gueltig).length,
    anzahl: referenzfaelle.length,
  },
  serieA: { anzahl: serieA.anzahl, erkannt: serieA.erkannt, still: serieA.still },
  genauigkeit,
  dauer: klassen
    .filter((k) => k.bewertet)
    .map((k) => ({ zielDreiecke: k.zielDreiecke, median: k.alle.median, p95: k.alle.p95 })),
  union44: { median: union44.median },
  speicherZuwachsMB: speicher.zuwachsMitFreigabeMB,
});

const bericht = {
  meta,
  referenzfaelle,
  serieA,
  genauigkeit,
  klassen,
  union44,
  speicher,
  bewertung,
  einzelLaeufe: laeufe > 1 ? { klassen: laufKlassen, union44: laufUnion } : undefined,
};
const ziel = fileURLToPath(new URL(`../report/messwerte-${label}.json`, import.meta.url));
writeFileSync(ziel, JSON.stringify(bericht, null, 1) + '\n');

console.log('\n=== Einzelurteile nach 6.2.1 ===');
for (const e of bewertung.einzel) console.log(`${e.urteil.padEnd(15)} ${e.pruefpunkt}: ${e.wert}`);
console.log(
  `\nGesamturteil: ${bewertung.gesamt}${bewertung.vorlaeufig ? ' (vorlaeufig: nicht alle Punkte gemessen)' : ''}`,
);
console.log(`Gespeichert: ${ziel}`);
