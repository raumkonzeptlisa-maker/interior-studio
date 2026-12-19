/** Gibt die Rechnerdaten fuer docs/messprotokolle/geraet-a.md aus (Browser, Grafikkarte tragen Sie bitte von Hand ein). */
import os from 'node:os';

const cpus = os.cpus();
console.log(`# Messprotokoll Geraet A

- Datum: ${new Date().toISOString().slice(0, 10)}
- Betriebssystem: ${os.type()} ${os.release()} (${os.arch()})
- Prozessor: ${cpus[0]?.model ?? 'unbekannt'} (${cpus.length} logische Kerne)
- Arbeitsspeicher: ${Math.round((os.totalmem() / 1024 ** 3) * 10) / 10} GB
- Node.js: ${process.version}

## Bitte von Hand ergaenzen

- Grafikkarte und Treiber: ...
- Chrome-Version: ... (chrome://version)
- Edge-Version: ... (edge://version)
- Netzbetrieb oder Akku (fuer Messungen: Netzbetrieb, Energiesparmodus aus): ...
`);
