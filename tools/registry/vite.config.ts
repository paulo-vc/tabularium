import { defineConfig } from 'vitest/config';

/**
 * Empacota a CLI num único `.mjs`: os pacotes do monorepo são TypeScript, que o Node não
 * roda sozinho a partir de `node_modules`.
 */
export default defineConfig({
  build: {
    ssr: 'src/cli.ts',
    target: 'node24',
    outDir: 'dist',
    emptyOutDir: true,
    minify: false,
    rollupOptions: { output: { entryFileNames: 'tabula-registry.mjs' } },
  },
  ssr: { noExternal: true },
  test: { environment: 'node' },
});
