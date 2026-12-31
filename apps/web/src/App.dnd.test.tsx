import type { SheetValues, SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import masmorras from '../../../packages/templates/community/masmorras-5e.json';
import { App } from './App';
import { createServices, type Services } from './app/services';
import {
  readCharacter,
  writeCharacter,
  type Character,
  type Item,
} from './components/sheet/dnd/character';

const TEMPLATE = masmorras as unknown as SystemTemplate;

let db: TabulaDatabase;
let services: Services;
let network: MemoryNetwork;
/** A face que todo dado mostra. */
let face: number;

beforeEach(() => {
  window.location.hash = '';
  localStorage.clear();
  face = 6;
  db = new TabulaDatabase(`ui-dnd-${crypto.randomUUID()}`);
  network = new MemoryNetwork();
  services = createServices(db, {
    dieRoller: () => face,
    createTransport: () => network.join(),
  });
});

afterEach(async () => {
  cleanup();
  await services.session.stop();
  await network.settle();
  db.close();
  await db.delete();
});

async function openSheet(changes: Partial<Character> = {}) {
  await services.files.installTemplate(TEMPLATE);
  const { id } = await services.sheets.create({ name: 'Tordek', templateId: TEMPLATE.id });
  const values = writeCharacter({ ...readCharacter({}), ...changes });
  for (const [key, value] of Object.entries(values)) {
    await services.sheets.setValue(id, key, value);
  }
  window.location.hash = `#/fichas/${id}`;
  render(<App services={services} />);
  await screen.findAllByRole('navigation', { name: 'Partes da ficha' }, { timeout: 8000 });
  const values_ = async (): Promise<SheetValues> =>
    (await services.sheetRepository.get(id))?.values ?? {};
  return {
    user: userEvent.setup(),
    values: values_,
    stored: async () => readCharacter(await values_()),
  };
}
const go = (user: ReturnType<typeof userEvent.setup>, tab: string) =>
  user.click(screen.getAllByRole('button', { name: tab })[0] as HTMLElement);

const SWORD: Item = {
  id: 'a',
  ref: 'longsword',
  name: 'Espada longa',
  count: 1,
  weight: 1.5,
  group: 'Armas',
  equipped: true,
};
const FIGHTER: Partial<Character> = {
  race: 'humano',
  levels: ['guerreiro'],
  base: { for: 15, des: 13, con: 14, int: 8, sab: 12, car: 10 },
  hp: 12,
  items: [SWORD],
};

describe('D&D do Estúdio', () => {
  it('a ficha em branco abre o guia, que grava a raça e a classe', async () => {
    const { user, stored, values } = await openSheet();
    await user.click(screen.getByRole('button', { name: 'Abrir o guia' }));
    const guide = await screen.findByRole('dialog');
    await user.click(within(guide).getByRole('button', { name: /^Anão/ }));
    await user.click(within(guide).getByRole('button', { name: 'Continuar' }));
    await user.click(within(guide).getByRole('button', { name: /^Guerreiro/ }));
    await waitFor(async () =>
      expect(await stored()).toMatchObject({ race: 'anao', levels: ['guerreiro'] }),
    );
    // O cartão e o Mestre leem os campos comuns.
    await waitFor(async () =>
      expect(await values()).toMatchObject({
        classe: 'Guerreiro 1',
        raca: 'Anão da Colina',
        ca: 11,
      }),
    );
  });

  it('atacar soma o bônus, marca a ação e o crítico dobra os dados', async () => {
    const { user } = await openSheet(FIGHTER);
    await go(user, 'Combate');
    face = 20;
    await user.click(screen.getByRole('button', { name: /^Atacar com Espada longa, \+5/ }));
    const total = await screen.findByText('25', { selector: '.rc b' });
    expect(total).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ação: gasta' })).toBeInTheDocument();
    face = 5;
    await user.click(screen.getByRole('button', { name: 'Dano crítico' }));
    expect(await screen.findByText('13', { selector: '.rc b' })).toBeInTheDocument();
  });

  it('dano, desfazer e o que o dano faz aos temporários', async () => {
    const { user, stored } = await openSheet({ ...FIGHTER, tempHp: 3 });
    await go(user, 'Combate');
    await user.type(screen.getByLabelText('Quantidade de dano ou cura'), '5');
    await user.click(screen.getByRole('button', { name: 'Dano' }));
    await waitFor(async () => expect(await stored()).toMatchObject({ hp: 10, tempHp: 0 }));
    await user.click(screen.getByRole('button', { name: 'Desfazer: Dano' }));
    await waitFor(async () => expect(await stored()).toMatchObject({ hp: 12, tempHp: 3 }));
  });

  it('comprar na loja paga e guarda, e vestir muda a CA', async () => {
    const { user, stored, values } = await openSheet({
      ...FIGHTER,
      coins: { pl: 0, po: 80, pe: 0, pp: 0, pc: 0 },
    });
    await go(user, 'Itens');
    await user.click(screen.getByRole('button', { name: 'Loja' }));
    const shop = await screen.findByRole('dialog');
    await user.type(within(shop).getByRole('searchbox'), 'chain mail');
    await user.click(await within(shop).findByRole('button', { name: /^Comprar Cota de malha/ }));
    await user.click(within(shop).getByRole('button', { name: 'Pronto' }));
    await waitFor(async () => expect((await stored()).coins.po).toBe(5));
    await user.click(screen.getByRole('button', { name: /^Usar Cota de malha/ }));
    await waitFor(async () => expect(await values()).toMatchObject({ ca: 16 }));
  });

  it('conjurar gasta o espaço e liga a concentração', async () => {
    const { user, stored } = await openSheet({
      race: 'humano',
      levels: ['clerigo'],
      hp: 8,
      spells: [{ id: 'bless', class: 'clerigo', prepared: true }],
    });
    await go(user, 'Magias');
    await user.click(screen.getByRole('button', { name: /^Bênção/ }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Conjurar' }),
    );
    await waitFor(async () =>
      expect(await stored()).toMatchObject({
        concentration: 'Bênção',
        slots: [1, 0, 0, 0, 0, 0, 0, 0, 0],
      }),
    );
  });

  it('um talento criado aparece no Códice e pode ser apagado', async () => {
    const { user } = await openSheet(FIGHTER);
    await user.click(screen.getByRole('button', { name: 'Códice' }));
    await user.click(screen.getByRole('button', { name: 'Criar o seu' }));
    await user.click(screen.getByRole('button', { name: 'Criar talento' }));
    const editor = await screen.findByRole('dialog');
    await user.type(within(editor).getByLabelText('Nome'), 'Punho de Ferro');
    await user.type(within(editor).getByLabelText('O que faz'), '+1 em Força.');
    await user.click(within(editor).getByRole('button', { name: 'Salvar' }));
    expect(
      await screen.findByRole('button', { name: 'Editar Punho de Ferro' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Talentos' }));
    expect(screen.getByText('Punho de Ferro')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Criar o seu' }));
    await user.click(screen.getByRole('button', { name: 'Apagar Punho de Ferro' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Apagar' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Editar Punho de Ferro' })).toBeNull(),
    );
  });

  it('todas as abas e partes do Códice abrem', async () => {
    const { user } = await openSheet({
      ...FIGHTER,
      levels: ['guerreiro', 'mago', 'druida', 'druida'],
    });
    for (const tab of ['Combate', 'Magias', 'Itens', 'Poderes', 'História', 'Ficha']) {
      await go(user, tab);
      expect(screen.getAllByRole('button', { name: tab })[0]).toHaveAttribute(
        'aria-current',
        'page',
      );
    }
    await user.click(screen.getByRole('button', { name: 'Códice' }));
    const parts = within(screen.getByRole('navigation', { name: 'Códice' })).getAllByRole('button');
    expect(parts).toHaveLength(12);
    for (const part of parts) {
      await user.click(part);
      expect(part).toHaveAttribute('aria-current', 'page');
    }
  });

  it('criar raça e classe dentro do guia já as deixa escolhidas', async () => {
    const { user, stored, values } = await openSheet();
    await user.click(screen.getByRole('button', { name: 'Abrir o guia' }));
    const top = () => screen.getAllByRole('dialog').at(-1) as HTMLElement;
    await user.click(within(top()).getByRole('button', { name: /^Criar uma raça/ }));
    await user.type(within(top()).getAllByLabelText('Nome')[0] as HTMLElement, 'Povo do Sal');
    await user.click(within(top()).getByRole('button', { name: 'Salvar' }));
    // O guia segue no mesmo passo, com a raça nova marcada.
    const race = await within(top()).findByRole('button', { name: /^Povo do Sal/ });
    expect(race).toHaveAttribute('aria-pressed', 'true');
    await user.click(within(top()).getByRole('button', { name: 'Continuar' }));

    await user.click(within(top()).getByRole('button', { name: /^Criar uma classe/ }));
    await user.selectOptions(within(top()).getByLabelText('Começar de'), 'mago');
    await user.type(within(top()).getAllByLabelText('Nome')[0] as HTMLElement, 'Runista');
    await user.click(within(top()).getByRole('button', { name: 'Salvar' }));
    const own = await within(top()).findByRole('button', { name: /^Runista/ });
    expect(own).toHaveAttribute('aria-pressed', 'true');
    await waitFor(async () => {
      expect(await values()).toMatchObject({ raca: 'Povo do Sal', classe: 'Runista 1' });
    });
    expect((await stored()).base.int).toBe(15);
  });

  it('as magias se separam por classe', async () => {
    const { user } = await openSheet({ levels: ['mago'], hp: 6 });
    await go(user, 'Magias');
    await user.click(screen.getByRole('button', { name: 'Adicionar magias' }));
    const list = await screen.findByRole('dialog');
    const cure = () => within(list).queryByRole('button', { name: 'Pegar Curar Ferimentos' });
    expect(cure()).toBeNull();
    const shelves = within(list).getByRole('group', { name: 'Magias de cada classe' });
    await user.click(within(shelves).getByRole('button', { name: 'Clérigo' }));
    expect(cure()).toBeInTheDocument();
    expect(within(list).getByText(/de fora da sua classe/)).toBeInTheDocument();
    await user.click(within(shelves).getByRole('button', { name: /^Mago/ }));
    expect(cure()).toBeNull();
  });
});
