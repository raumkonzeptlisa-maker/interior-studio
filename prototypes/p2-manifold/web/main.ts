import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { bewerte } from '../src/rating';
import type { FallErgebnis } from '../src/referenz';
import type { SerieAErgebnis } from '../src/serieA';
import type { KlassenErgebnis } from '../src/bench';
import type { Summary } from '../src/stats';
import type { Anfrage } from './worker';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
let zaehler = 0;

type OhneId<T> = T extends unknown ? Omit<T, 'id'> : never;

function frage<T>(a: OhneId<Anfrage>): Promise<T> {
  const id = ++zaehler;
  return new Promise((resolve, reject) => {
    const h = (ev: MessageEvent) => {
      if (ev.data.id !== id) return;
      worker.removeEventListener('message', h);
      if (ev.data.ok) resolve(ev.data.daten as T);
      else reject(new Error(ev.data.fehler));
    };
    worker.addEventListener('message', h);
    worker.postMessage({ ...a, id });
  });
}

// Blockade der Oberflaeche: Ein Zeitgeber alle 10 ms. Verzoegert sich der Hauptthread, wird die Luecke sichtbar.
let letzterTick = performance.now();
let maxLuecke = 0;
setInterval(() => {
  const jetzt = performance.now();
  maxLuecke = Math.max(maxLuecke, jetzt - letzterTick - 10);
  letzterTick = jetzt;
}, 10);

const status = (t: string) => ($('status').textContent = t);
const sperre = (an: boolean) =>
  document.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = an));
const f1 = (x: number) => x.toFixed(1).replace('.', ',');

async function alles() {
  sperre(true);
  try {
    maxLuecke = 0;
    const reps = Math.max(3, Number(($('reps') as HTMLInputElement).value) || 15);
    status('Referenzfälle ...');
    const referenz = await frage<FallErgebnis[]>({ typ: 'referenz' });
    status('Serie A: 1.000 Zufallsoperationen ...');
    const serieA = await frage<SerieAErgebnis>({ typ: 'serieA', seed: 12345, anzahl: 1000 });
    status('Leistung je Eingabegröße und Vereinigung der 44 Bretter ...');
    const l = await frage<{ klassen: KlassenErgebnis[]; union44: Summary }>({
      typ: 'leistung',
      wiederholungen: reps,
    });
    const blockade = maxLuecke;

    const b = bewerte({
      referenzfaelle: {
        gueltig: referenz.filter((r) => r.gueltig).length,
        anzahl: referenz.length,
      },
      serieA: { anzahl: serieA.anzahl, erkannt: serieA.erkannt, still: serieA.still },
      genauigkeit: Math.max(...referenz.map((r) => r.abweichung)),
      dauer: l.klassen
        .filter((k) => k.bewertet)
        .map((k) => ({ zielDreiecke: k.zielDreiecke, median: k.alle.median, p95: k.alle.p95 })),
      union44: { median: l.union44.median },
      speicherZuwachsMB: undefined,
      uiBlockadeMs: blockade,
    });
    const zeilen = b.einzel
      .map(
        (e) =>
          `<tr><td class="${e.urteil.split(' ')[0]}">${e.urteil}</td><td>${e.pruefpunkt}</td><td>${e.wert}</td></tr>`,
      )
      .join('');
    $('ergebnis').innerHTML =
      `<table><thead><tr><th>Urteil</th><th>Prüfpunkt</th><th>Wert</th></tr></thead><tbody>${zeilen}</tbody></table>
      <p>Gesamturteil: <strong>${b.gesamt}</strong>${b.vorlaeufig ? ' (vorläufig: Speicher nur in Node messbar)' : ''}.
      Längste Blockade der Oberfläche am Stück: ${f1(blockade)} ms.</p>`;
    $('json').textContent = JSON.stringify(
      {
        browser: navigator.userAgent,
        datum: new Date().toISOString(),
        uiBlockadeMs: blockade,
        referenz,
        serieA: { ...serieA, faelle: serieA.faelle.slice(0, 20) },
        klassen: l.klassen,
        union44: l.union44,
        bewertung: b,
      },
      null,
      1,
    );
    status('Fertig.');
  } catch (e) {
    status('Fehler: ' + (e as Error).message);
  } finally {
    sperre(false);
  }
}

async function nurReferenz() {
  sperre(true);
  try {
    status('Referenzfälle ...');
    const r = await frage<FallErgebnis[]>({ typ: 'referenz' });
    $('ergebnis').innerHTML =
      '<table><thead><tr><th>Fall</th><th>Status</th><th>Abweichung</th><th>Dauer</th></tr></thead><tbody>' +
      r
        .map(
          (x) =>
            `<tr><td>${x.name}</td><td class="${x.gueltig ? 'Go' : 'No-Go'}">${x.gueltig ? 'gültig' : 'ungültig'} (${x.status})</td><td>${x.abweichung.toExponential(2)}</td><td>${f1(x.dauerMs)} ms</td></tr>`,
        )
        .join('') +
      '</tbody></table>';
    status('Fertig.');
  } catch (e) {
    status('Fehler: ' + (e as Error).message);
  } finally {
    sperre(false);
  }
}

// --- 3D-Ansicht des vereinigten Referenzschranks (Sichtkontrolle, Schritt 11) ---
const canvas = $('ansicht') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const szene = new THREE.Scene();
szene.background = new THREE.Color(0x0f1418);
const kamera = new THREE.PerspectiveCamera(40, 1, 10, 50000);
kamera.up.set(0, 0, 1);
kamera.position.set(-3500, -5500, 3200);
const controls = new OrbitControls(kamera, canvas);
controls.target.set(1450, 290, 1200);
szene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.4));
const sonne = new THREE.DirectionalLight(0xffffff, 1.6);
sonne.position.set(-2000, -4000, 5000);
szene.add(sonne);
let koerper: THREE.Mesh | undefined;

function groesse() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  kamera.aspect = w / h;
  kamera.updateProjectionMatrix();
}
addEventListener('resize', groesse);
groesse();
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(szene, kamera);
});

async function zeigeSchrank() {
  sperre(true);
  try {
    status('Schrank wird vereinigt ...');
    const d = await frage<{ verts: Float32Array; tris: Uint32Array; numProp: number }>({
      typ: 'schrank',
    });
    const pos = new Float32Array((d.verts.length / d.numProp) * 3);
    for (let i = 0; i < d.verts.length / d.numProp; i++)
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = d.verts[i * d.numProp + k]!;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(d.tris, 1));
    geo.computeVertexNormals();
    if (koerper) szene.remove(koerper);
    koerper = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0xc9b99a, roughness: 0.7, metalness: 0 }),
    );
    szene.add(koerper);
    status(`Schrank angezeigt: ${d.tris.length / 3} Dreiecke.`);
  } catch (e) {
    status('Fehler: ' + (e as Error).message);
  } finally {
    sperre(false);
  }
}

$('btn-alles').addEventListener('click', alles);
$('btn-ref').addEventListener('click', nurReferenz);
$('btn-schrank').addEventListener('click', zeigeSchrank);
$('btn-kopieren').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('json').textContent ?? '');
  status('Messdaten kopiert.');
});
