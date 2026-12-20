import type { CharacterSheet } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { buildPack } from './oneshot/pacote';

const pack = buildPack(
  { id: 'teste', nome: 'Noite de Teste', descricao: 'Personagens prontos.', personagens: [] },
  (file) => file,
);

let db: TabulaDatabase;
let services: Services;

beforeEach(() => {
  window.location.hash = '';
  db = new TabulaDatabase(`ui-excluir-ficha-${crypto.randomUUID()}`);
  services = createServices(db, { oneShots: [pack] });
});

afterEach(async () => {
  cleanup();
  db.close();
  await db.delete();
});

/** Abre uma ficha do sistema indicado, com a referência ao sistema trocada. */
async function openSheet(
  templateId: string,
  changeRef: (ref: CharacterSheet['templateRef']) => CharacterSheet['templateRef'] = (ref) => ref,
) {
  const sheet = await services.sheets.create({ name: 'Presa', templateId });
  await db.sheets.put({ ...sheet, templateRef: changeRef(sheet.templateRef) });
  window.location.hash = `#/fichas/${sheet.id}`;
  render(<App services={services} />);
  return { id: sheet.id, user: userEvent.setup() };
}

async function deleteSheet({ id, user }: Awaited<ReturnType<typeof openSheet>>) {
  await user.click(await screen.findByRole('button', { name: 'Excluir ficha' }));
  // Cancelar não apaga nada.
  await user.click(await screen.findByRole('button', { name: 'Cancelar' }));
  expect(await db.sheets.get(id)).toBeDefined();

  await user.click(screen.getByRole('button', { name: 'Excluir ficha' }));
  expect(await screen.findByRole('heading', { name: 'Excluir "Presa"?' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Excluir' }));
  await waitFor(async () => expect(await db.sheets.get(id)).toBeUndefined());
  expect(window.location.hash).toBe('#/fichas');
}

describe('excluir uma ficha que não abre no editor', () => {
  it('de um sistema que não está instalado', async () => {
    const opened = await openSheet('oneshot-teste', (ref) => ({ ...ref, id: 'sistema-sumido' }));
    expect(
      await screen.findByRole('heading', { name: 'Sistema não instalado' }),
    ).toBeInTheDocument();
    await deleteSheet(opened);
  });

  it('com a atualização do sistema pendente', async () => {
    const opened = await openSheet('oneshot-teste', (ref) => ({ ...ref, version: '0.1.0' }));
    expect(await screen.findByRole('button', { name: 'Atualizar ficha' })).toBeInTheDocument();
    await deleteSheet(opened);
  });

  it('de one-shot com personagens prontos', async () => {
    await deleteSheet(await openSheet('oneshot-teste'));
  });
});

describe('excluir pelo cartão da ficha', () => {
  it.each(['#/fichas', '#/'])('o botão direito abre o menu, e %s continua aberta', async (hash) => {
    const sheet = await services.sheets.create({ name: 'Presa', templateId: 'dnd5e-srd' });
    await services.sheets.create({ name: 'Outra', templateId: 'dnd5e-srd' });
    window.location.hash = hash;
    render(<App services={services} />);
    const user = userEvent.setup();
    const menu = async () => {
      await user.pointer({
        keys: '[MouseRight]',
        target: await screen.findByRole('link', { name: /Presa/ }),
      });
      await user.click(await screen.findByRole('menuitem', { name: 'Excluir ficha' }));
    };
    await menu();
    await user.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(await db.sheets.get(sheet.id)).toBeDefined();

    await menu();
    await user.click(await screen.findByRole('button', { name: 'Excluir' }));
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: /Presa/ })).not.toBeInTheDocument(),
    );
    expect(await db.sheets.get(sheet.id)).toBeUndefined();
    expect(screen.getByRole('link', { name: /Outra/ })).toBeInTheDocument();
    expect(window.location.hash).toBe(hash);
  });
});
