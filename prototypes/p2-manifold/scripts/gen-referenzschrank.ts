/**
 * Erzeugt data/referenzschrank.json: die 44 Bretter des Referenzschranks (Tabelle D.2, Teile-Regeln aus 3.5).
 * ACHTUNG: Das ist ein einmaliger Testdaten-Generator mit fest verdrahteten Formeln.
 * Es ist KEINE Parametrik-Engine (die gehoert zu P4).
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

type Vec3 = [number, number, number];
interface Board {
  key: string;
  index: number;
  material: 'korpus' | 'rueckwand' | 'front';
  origin: Vec3; // kleinste Ecke in mm (x = Breite, y = Tiefe von vorne nach hinten, z = Hoehe)
  size: Vec3; // Ausdehnung in x, y, z in mm
}

// Parameter des Referenzschranks (TESTWERTE, siehe Abschnitt 2.D)
const breite = 2895;
const hoehe = 2400;
const tiefe = 580;
const anzahlFelder = 4;
const anzahlEinlegeboeden = 5;
const frontHoeheUnten = 1400;
const plattendicke = 19;
const rueckwandDicke = 8;
const frontDicke = 19;
const fuge = 3;
const anzahlRueckwandteile = 3;
const einlegebodenRuecksprung = 33;
const einlegebodenSpiel = 2;

const tiefeKorpus = tiefe - frontDicke - rueckwandDicke;
const felderBreite = (breite - 2 * plattendicke - (anzahlFelder - 1) * plattendicke) / anzahlFelder;
const frontBreite = (breite - (anzahlFelder + 1) * fuge) / anzahlFelder;
const frontHoeheOben = hoehe - frontHoeheUnten - 3 * fuge;
const rueckwandBreite = breite / anzahlRueckwandteile;

const boards: Board[] = [];
function add(
  key: string,
  material: Board['material'],
  count: number,
  fn: (i: number) => { origin: Vec3; size: Vec3 },
): void {
  for (let i = 0; i < count; i++) boards.push({ key, index: i, material, ...fn(i) });
}

add('seitenteil', 'korpus', 2, (i) => ({
  origin: [i * (breite - plattendicke), frontDicke, 0],
  size: [plattendicke, tiefeKorpus, hoehe],
}));
add('zwischenwand', 'korpus', anzahlFelder - 1, (i) => ({
  origin: [plattendicke + (i + 1) * felderBreite + i * plattendicke, frontDicke, plattendicke],
  size: [plattendicke, tiefeKorpus, hoehe - 2 * plattendicke],
}));
add('oberboden', 'korpus', anzahlFelder, (i) => ({
  origin: [plattendicke + i * (felderBreite + plattendicke), frontDicke, hoehe - plattendicke],
  size: [felderBreite, tiefeKorpus, plattendicke],
}));
add('unterboden', 'korpus', anzahlFelder, (i) => ({
  origin: [plattendicke + i * (felderBreite + plattendicke), frontDicke, 0],
  size: [felderBreite, tiefeKorpus, plattendicke],
}));
add('einlegeboden', 'korpus', anzahlFelder * anzahlEinlegeboeden, (i) => ({
  origin: [
    plattendicke +
      Math.floor(i / anzahlEinlegeboeden) * (felderBreite + plattendicke) +
      einlegebodenSpiel / 2,
    frontDicke,
    plattendicke +
      (((i % anzahlEinlegeboeden) + 1) * (hoehe - 2 * plattendicke)) / (anzahlEinlegeboeden + 1),
  ],
  size: [felderBreite - einlegebodenSpiel, tiefeKorpus - einlegebodenRuecksprung, plattendicke],
}));
add('rueckwand', 'rueckwand', anzahlRueckwandteile, (i) => ({
  origin: [i * rueckwandBreite, frontDicke + tiefeKorpus, 0],
  size: [rueckwandBreite, rueckwandDicke, hoehe],
}));
add('frontUnten', 'front', anzahlFelder, (i) => ({
  origin: [fuge + i * (frontBreite + fuge), 0, fuge],
  size: [frontBreite, frontDicke, frontHoeheUnten],
}));
add('frontOben', 'front', anzahlFelder, (i) => ({
  origin: [fuge + i * (frontBreite + fuge), 0, 2 * fuge + frontHoeheUnten],
  size: [frontBreite, frontDicke, frontHoeheOben],
}));

const out = {
  hinweis:
    'TESTWERTE (Abschnitt 2.D, Architektur v0.4.1). Einheit: Millimeter. x = Breite, y = Tiefe (vorne nach hinten), z = Hoehe.',
  aussenmass: [breite, tiefe, hoehe],
  teile: boards,
};
const target = fileURLToPath(new URL('../data/referenzschrank.json', import.meta.url));
writeFileSync(target, JSON.stringify(out, null, 1) + '\n');
console.log(`${boards.length} Bretter nach ${target} geschrieben`);
