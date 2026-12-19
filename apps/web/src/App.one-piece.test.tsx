import type { ListItem, SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { ONE_PIECE_TEMPLATE_ID } from './components/sheet/one-piece/rules';

let db: TabulaDatabase;
let services: Services;

beforeEach(() => {
  window.location.hash = '';
  db = new TabulaDatabase(`ui-one-piece-${crypto.randomUUID()}`);
  services = createServices(db, { dieRoller: () => 5 });
});

afterEach(async () => {
  cleanup();
  db.close();
  await db.delete();
});

const number = (id: string, initial = 0) => ({
  id,
  key: id,
  label: id,
  type: 'number' as const,
  default: initial,
});

/** O mínimo do sistema que a ficha própria usa. */
const TEMPLATE: SystemTemplate = {
  id: ONE_PIECE_TEMPLATE_ID,
  version: '1.0.0',
  name: 'One Piece',
  source: 'local',
  checkDice: '1d20',
  fields: [
    number('nivel', 9),
    number('con', 14),
    number('exaustao'),
    { id: 'epiteto', key: 'epiteto', label: 'Epíteto', type: 'text' },
    {
      id: 'con_mod',
      key: 'con_mod',
      label: 'Mod. Constituição',
      type: 'computed',
      formula: 'floor((@con - 10) / 2)',
      signed: true,
    },
    {
      id: 'estilo',
      key: 'estilo',
      label: 'Estilo de combate',
      type: 'select',
      options: [{ value: 'lutador', label: 'Lutador', number: 12 }],
      default: 'lutador',
    },
    { id: 'pv', key: 'pv', label: 'Pontos de Vida', type: 'resource', default: 40 },
    {
      id: 'pe',
      key: 'pe',
      label: 'Pontos de Energia',
      type: 'resource',
      max: '2 * @nivel',
      default: 18,
    },
    {
      id: 'dados_vida',
      key: 'dados_vida',
      label: 'Dados de vida',
      type: 'resource',
      max: '@nivel',
      default: 9,
    },
    {
      id: 'tecnicas',
      key: 'tecnicas',
      label: 'Técnicas',
      type: 'list',
      itemFields: [
        { id: 'nome', key: 'nome', label: 'Nome', type: 'text' },
        {
          id: 'fonte',
          key: 'fonte',
          label: 'Origem',
          type: 'select',
          options: [
            { value: 'estilo', label: 'Estilo' },
            { value: 'fruta', label: 'Akuma no Mi' },
          ],
          default: 'estilo',
        },
        { id: 'custo', key: 'custo', label: 'Custo', type: 'number', default: 0 },
      ],
    },
  ],
  layouts: {
    full: [
      {
        kind: 'section',
        title: 'Combate',
        columns: 1,
        children: [{ kind: 'field', fieldId: 'pv' }],
      },
    ],
  },
};

async function openSheet(setup?: (id: string) => Promise<unknown>) {
  await services.files.installTemplate(TEMPLATE);
  const { id } = await services.sheets.create({ name: 'Tamara Quill', templateId: TEMPLATE.id });
  await services.sheets.setValue(id, 'pv', { current: 40, max: 40 });
  await setup?.(id);
  window.location.hash = `#/fichas/${id}`;
  const user = userEvent.setup();
  render(<App services={services} />);
  await screen.findByRole('tablist', { name: 'Lados da ficha' });
  const value = async (field: string) => (await services.sheetRepository.get(id))?.values[field];
  return { id, user, value };
}

const vital = (name: RegExp) => within(screen.getByRole('tabpanel')).getByRole('button', { name });

describe('ficha One Piece', () => {
  it('Enter aplica o dano uma vez, nos temporários primeiro, e para em zero', async () => {
    const { user, value } = await openSheet((id) =>
      services.sheets.setValue(id, 'pv', { current: 10, max: 40, temp: 3 }),
    );
    await user.click(vital(/^Pontos de vida/));
    const amount = await screen.findByLabelText('Quantidade');
    await user.clear(amount);
    await user.type(amount, '5{Enter}');
    await waitFor(async () => expect(await value('pv')).toMatchObject({ current: 8, max: 40 }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(vital(/^Pontos de vida/));
    const again = await screen.findByLabelText('Quantidade');
    await user.clear(again);
    await user.type(again, '99{Enter}');
    await waitFor(async () => expect(await value('pv')).toMatchObject({ current: 0, max: 40 }));
  });

  it('usar uma técnica gasta os pontos, e sem pontos o botão trava', async () => {
    const { user, value } = await openSheet(async (id) => {
      await services.sheets.setValue(id, 'pe', { current: 5 });
      await services.sheets.setValue(id, 'tecnicas', [
        { id: 't1', values: { nome: 'Maré Alta', fonte: 'estilo', custo: 3 } },
      ]);
    });
    await user.click(screen.getByRole('tab', { name: 'Poderes' }));
    const use = () => screen.getByRole('button', { name: 'Usar Maré Alta, 3 PE' });
    await user.click(use());
    await waitFor(async () => expect(await value('pe')).toEqual({ current: 2 }));
    await waitFor(() => expect(use()).toBeDisabled());
  });

  it('a técnica criada em Akuma no Mi sai com a origem certa', async () => {
    const { user, value } = await openSheet();
    await user.click(screen.getByRole('tab', { name: 'Poderes' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar técnica de combate' }));
    await user.type(await screen.findByLabelText('Nome'), 'Corte Seco');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(async () =>
      expect(((await value('tecnicas')) as ListItem[])[0]?.values).toMatchObject({
        nome: 'Corte Seco',
        fonte: 'estilo',
      }),
    );
  });

  it('descanso longo: PV cheio, metade do nível em PE, metade dos dados e 1 de exaustão', async () => {
    const { user, value } = await openSheet(async (id) => {
      await services.sheets.setValue(id, 'pv', { current: 4, max: 40, temp: 6 });
      await services.sheets.setValue(id, 'pe', { current: 1 });
      await services.sheets.setValue(id, 'dados_vida', { current: 2 });
      await services.sheets.setValue(id, 'exaustao', 2);
    });
    await user.click(screen.getByRole('button', { name: 'Descansar' }));
    await user.click(await screen.findByRole('button', { name: 'Fazer descanso longo' }));
    await waitFor(async () => expect(await value('exaustao')).toBe(1));
    expect(await value('pv')).toEqual({ current: 40, max: 40 });
    // Com exaustão, volta só metade do que voltaria: 4 no 9º nível vira 2.
    expect(await value('pe')).toEqual({ current: 3 });
    expect(await value('dados_vida')).toEqual({ current: 6 });
  });

  it('descanso curto: o dado de vida cura o dado do estilo mais Constituição', async () => {
    const { user, value } = await openSheet((id) =>
      services.sheets.setValue(id, 'pv', { current: 10, max: 40 }),
    );
    await user.click(screen.getByRole('button', { name: 'Descansar' }));
    await user.click(await screen.findByRole('button', { name: 'Gastar um dado' }));
    await waitFor(async () => expect(await value('pv')).toEqual({ current: 17, max: 40 }));
    expect(await value('dados_vida')).toEqual({ current: 8 });
  });

  it('no 4º nível de exaustão, o PV máximo cai à metade sem mudar o que foi digitado', async () => {
    const { value } = await openSheet((id) => services.sheets.setValue(id, 'exaustao', 4));
    expect(vital(/^Pontos de vida: 40 de 20/)).toBeInTheDocument();
    expect(await value('pv')).toEqual({ current: 40, max: 40 });
  });

  it('editar o personagem muda o cartaz', async () => {
    const { user } = await openSheet();
    await user.click(screen.getByRole('button', { name: 'Editar personagem' }));
    await user.type(await screen.findByLabelText('Epíteto'), 'Maré Vermelha');
    await user.click(screen.getByRole('button', { name: 'Pronto' }));
    expect(await screen.findByText('Maré Vermelha')).toBeInTheDocument();
  });
});
