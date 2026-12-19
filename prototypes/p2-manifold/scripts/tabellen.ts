/**
 * Gibt die Messwerte einer Messdatei als Markdown-Tabellen aus (fuer den Ergebnisbericht).
 * Aufruf: pnpm p2:tabellen -- --label=sandbox   oder   --label=geraet-a
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const label = process.argv.find((a) => a.startsWith('--label='))?.slice(8) ?? 'sandbox';
const pfad = fileURLToPath(new URL(`../report/messwerte-${label}.json`, import.meta.url));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const r: any = JSON.parse(readFileSync(pfad, 'utf8'));
const z = (x: number, n = 1) => x.toFixed(n).replace('.', ',');

console.log(
  `Gerät/Umgebung: ${r.meta.label} | ${r.meta.os} | ${r.meta.cpu} (${r.meta.kerne} Kern(e)) | ${r.meta.arbeitsspeicherGB} GB | Node ${r.meta.node} | Manifold ${r.meta.manifoldVersion} | Seed ${r.meta.seed} | ${r.meta.datum}\n`,
);

console.log('| Prüfpunkt | Wert | Urteil nach 6.2.1 |\n|---|---|---|');
for (const e of r.bewertung.einzel) console.log(`| ${e.pruefpunkt} | ${e.wert} | ${e.urteil} |`);
console.log(
  `\nGesamturteil: ${r.bewertung.gesamt}${r.bewertung.vorlaeufig ? ' (vorläufig)' : ''}\n`,
);

console.log(
  '| Referenzfall | Status | Abweichung | Dreiecke | Dauer (ms) |\n|---|---|---|---|---|',
);
for (const f of r.referenzfaelle)
  console.log(
    `| ${f.name} | ${f.gueltig ? 'gültig' : 'UNGÜLTIG'} (${f.status}) | ${f.abweichung.toExponential(1)} | ${f.dreiecke} | ${z(f.dauerMs)} |`,
  );

console.log(
  '\n| Eingabe (Dreiecke, Summe beider Operanden) | Ausgabe | Median (ms) | p95 (ms) | Max (ms) | Vereinigung | Differenz | Schnitt | bewertet |\n|---|---|---|---|---|---|---|---|---|',
);
for (const k of r.klassen)
  console.log(
    `| ${k.eingabeDreiecke} | ${k.ausgabeDreiecke} | ${z(k.alle.median)} | ${z(k.alle.p95)} | ${z(k.alle.max)} | ${z(k.proOperation.union.median)} | ${z(k.proOperation.difference.median)} | ${z(k.proOperation.intersection.median)} | ${k.bewertet ? 'ja' : 'nein (nur gemessen)'} |`,
  );

console.log(
  `\nVereinigung der 44 Bretter (${r.union44.n} Läufe): Median ${z(r.union44.median)} ms, p95 ${z(r.union44.p95)} ms, Max ${z(r.union44.max)} ms`,
);
console.log(
  `Serie A: ${r.serieA.gueltig} von ${r.serieA.anzahl} gültig, ${r.serieA.mitUeberlappung} mit echter Überlappung, größte Gegenprobe-Abweichung ${r.serieA.maxGegenprobeAbweichung.toExponential(2)}, Dauer ${z(r.serieA.dauerGesamtMs, 0)} ms`,
);
console.log(
  `Speicher: ${z(r.speicher.zuwachsMitFreigabeMB)} MB Zuwachs nach ${r.speicher.operationen} Operationen mit Freigabe; zur Kontrolle ${z(r.speicher.zuwachsOhneFreigabe200MB)} MB nach nur 200 Operationen ohne Freigabe (GC verfügbar: ${r.speicher.gcVerfuegbar})`,
);
