import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { serializeIndex } from '@tabula/domain';
import { expect, it } from 'vitest';
import { buildIndex, readRepo } from './repo';

const root = join(import.meta.dirname, '../../../catalogo');

it('o catálogo publicado é válido e o index.json está em dia (se falhar: pnpm catalogo index)', async () => {
  const index = buildIndex(await readRepo(root));
  if (!index.ok) throw new Error(index.error.map((i) => `${i.path[0]}: ${i.message}`).join('\n'));
  expect(index.value.templates.length).toBeGreaterThan(0);
  expect(await readFile(join(root, 'index.json'), 'utf-8')).toBe(serializeIndex(index.value));
});
