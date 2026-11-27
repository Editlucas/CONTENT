import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  sourcemap: true,
  clean: true,
  // Pacotes internos são TypeScript fonte: precisam ser empacotados no bundle.
  noExternal: [/^@content-os\//],
});
