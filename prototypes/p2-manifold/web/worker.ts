/// <reference lib="webworker" />
import { KLASSEN, messeKlasse, messeUnion44 } from '../src/bench';
import { loadManifold } from '../src/manifold';
import { fuehreReferenzfaelleAus, ladeReferenzschrank } from '../src/referenz';
import { fuehreSerieAAus } from '../src/serieA';
import { box } from '../src/shapes';
import { Scope } from '../src/manifold';

export type Anfrage =
  | { id: number; typ: 'referenz' }
  | { id: number; typ: 'serieA'; seed: number; anzahl: number }
  | { id: number; typ: 'leistung'; wiederholungen: number }
  | { id: number; typ: 'schrank' };

self.onmessage = async (ev: MessageEvent<Anfrage>) => {
  const a = ev.data;
  try {
    const wasm = await loadManifold();
    switch (a.typ) {
      case 'referenz':
        self.postMessage({ id: a.id, ok: true, daten: fuehreReferenzfaelleAus(wasm) });
        break;
      case 'serieA':
        self.postMessage({ id: a.id, ok: true, daten: fuehreSerieAAus(wasm, a.seed, a.anzahl) });
        break;
      case 'leistung': {
        const klassen = KLASSEN.map((k) => messeKlasse(wasm, k, a.wiederholungen));
        const union44 = messeUnion44(wasm, 20);
        self.postMessage({ id: a.id, ok: true, daten: { klassen, union44 } });
        break;
      }
      case 'schrank': {
        const scope = new Scope();
        try {
          const teile = ladeReferenzschrank().teile.map((b) => box(wasm, scope, b.origin, b.size));
          const u = scope.track(wasm.Manifold.union(teile));
          const mesh = u.getMesh();
          const verts = new Float32Array(mesh.vertProperties);
          const tris = new Uint32Array(mesh.triVerts);
          self.postMessage({ id: a.id, ok: true, daten: { verts, tris, numProp: mesh.numProp } }, [
            verts.buffer,
            tris.buffer,
          ]);
        } finally {
          scope.dispose();
        }
        break;
      }
    }
  } catch (e) {
    self.postMessage({ id: a.id, ok: false, fehler: (e as Error).message });
  }
};
