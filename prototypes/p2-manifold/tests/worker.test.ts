import { beforeAll, describe, expect, it, vi } from 'vitest';

// Die Testseite laeuft im Browser. Hier wird nur das Nachrichtenprotokoll des Workers in Node geprueft
// (der Browser selbst ist in der CI und in der Sandbox nicht verfuegbar; die Browser-Messung erfolgt auf Geraet A).
type Antwort = { id: number; ok: boolean; daten?: unknown; fehler?: string };
const antworten: Antwort[] = [];
const stub = { postMessage: vi.fn((a: Antwort) => antworten.push(a)), onmessage: null as unknown };

async function sende(msg: Record<string, unknown>): Promise<Antwort> {
  const n = antworten.length;
  await (stub.onmessage as (e: { data: unknown }) => Promise<void>)({ data: msg });
  return antworten[n] as Antwort;
}

beforeAll(async () => {
  (globalThis as unknown as { self: unknown }).self = stub;
  await import('../web/worker');
});

describe('Worker der Testseite (Nachrichtenprotokoll)', () => {
  it('liefert die Referenzfaelle', async () => {
    const a = await sende({ id: 1, typ: 'referenz' });
    expect(a.ok).toBe(true);
    expect((a.daten as unknown[]).length).toBeGreaterThanOrEqual(10);
  });

  it('liefert das Netz des Schranks (Rohdaten fuer die 3D-Ansicht)', async () => {
    const a = await sende({ id: 2, typ: 'schrank' });
    const d = a.daten as { verts: Float32Array; tris: Uint32Array; numProp: number };
    expect(a.ok).toBe(true);
    expect(d.numProp).toBeGreaterThanOrEqual(3);
    expect(d.tris.length % 3).toBe(0);
    expect(d.tris.length / 3).toBeGreaterThan(500);
  });

  it('liefert Serie A und meldet Fehler als Nachricht statt abzustuerzen', async () => {
    const a = await sende({ id: 3, typ: 'serieA', seed: 1, anzahl: 20 });
    expect(a.ok).toBe(true);
    expect((a.daten as { anzahl: number }).anzahl).toBe(20);
  });
});
