import Module, { type Manifold, type ManifoldToplevel } from 'manifold-3d';

export type Wasm = ManifoldToplevel;
export type { Manifold };

let cached: Promise<Wasm> | undefined;

/** Laedt und initialisiert Manifold genau einmal (Node und Browser/Worker). */
export function loadManifold(): Promise<Wasm> {
  cached ??= (async () => {
    const wasm = await Module();
    wasm.setup();
    return wasm;
  })();
  return cached;
}

/**
 * Sammelt Manifold-Objekte und gibt sie gemeinsam frei.
 * Regel aus dem Testplan: Jedes Manifold-Objekt muss freigegeben werden (delete), sonst entsteht ein Speicherleck.
 */
export class Scope {
  private items: Manifold[] = [];
  track<T extends Manifold>(m: T): T {
    this.items.push(m);
    return m;
  }
  dispose(): void {
    for (const m of this.items) m.delete();
    this.items = [];
  }
}

/** Fuehrt fn aus und gibt danach alle im Scope erzeugten Objekte frei. */
export function withScope<T>(fn: (scope: Scope) => T): T {
  const scope = new Scope();
  try {
    return fn(scope);
  } finally {
    scope.dispose();
  }
}

/** Erzwingt die Auswertung der (verzoegerten) Boolean-Operation und liefert die Dreiecksanzahl. */
export function force(m: Manifold): number {
  return m.numTri();
}
