import { defineConfig } from 'vite';

// Testseite fuer P2 (Worker + 3D-Ansicht). Nur fuer den Prototyp, kein Produktcode.
export default defineConfig({
  root: 'web',
  base: './',
  build: { outDir: '../dist-web', emptyOutDir: true, target: 'es2022' },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['manifold-3d'] },
});
