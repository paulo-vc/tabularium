import type { ListItem, SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';
import { sheetImagesChars } from './lib/image-processing';

let db: TabulaDatabase;
let services: Services;

beforeEach(() => {
  window.location.hash = '';
  db = new TabulaDatabase(`ui-mysterium-${crypto.randomUUID()}`);
  services = createServices(db, { dieRoller: () => 1 });
});

afterEach(async () => {
  cleanup();
  db.close();
  await db.delete();
});

const DICE = [4, 6, 8, 10, 12].map((n) => ({ value: `d${n}`, label: `d${n}`, number: n }));
const die = (id: string, label: string, initial: string) => ({
  id,
  key: id,
  label,
  type: 'select' as const,
  display: 'dado' as const,
  options: DICE,
  default: initial,
});
const PHOTO = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';

/** O mínimo do sistema que a ficha própria usa. */
const TEMPLATE: SystemTemplate = {
  id: 'ordem-paranormal-2-mysterium',
  version: '1.0.0',
  name: 'Mysterium',
  source: 'local',
  checkDice: '1d6+1d4',
  fields: [
    die('fisico', 'Físico', 'd6'),
    die('mente', 'Mente', 'd10'),
    die('emocao', 'Emoção', 'd6'),
    die('luta_dado', 'Luta — dado', 'd4'),
    {
      id: 'luta',
      key: 'luta',
      label: 'Luta',
      type: 'computed',
      formula: '0',
      rollDiceFrom: ['fisico', 'luta_dado'],
    },
    { id: 'pv', key: 'pv', label: 'PV · Vida', type: 'resource', default: 12 },
    { id: 'pd', key: 'pd', label: 'PD', type: 'resource', default: 12 },
    {
      id: 'ataques',
      key: 'ataques',
      label: 'Ataques',
      type: 'list',
      attack: { roll: 'teste', damage: 'dano' },
      itemFields: [
        { id: 'nome', key: 'nome', label: 'Arma', type: 'text' },
        { id: 'teste', key: 'teste', label: 'Teste', type: 'dice' },
        { id: 'dano', key: 'dano', label: 'Dano', type: 'dice' },
        { id: 'foto', key: 'foto', label: 'Imagem', type: 'text' },
      ],
    },
    {
      id: 'equipamentos',
      key: 'equipamentos',
      label: 'Equipamentos',
      type: 'list',
      itemFields: [
        { id: 'nome', key: 'nome', label: 'Item', type: 'text' },
        { id: 'cargas', key: 'cargas', label: 'Cargas', type: 'number', min: 0, integer: true },
      ],
    },
    {
      id: 'pericias_extras',
      key: 'pericias_extras',
      label: 'Aptidões',
      type: 'list',
      itemFields: [
        { id: 'nome', key: 'nome', label: 'Aptidão', type: 'text' },
        { id: 'base', key: 'base', label: 'Atributo', type: 'text' },
        die('dado', 'Dado', 'd4'),
        { id: 'teste', key: 'teste', label: 'Rolagem', type: 'dice' },
      ],
    },
  ],
  layouts: {
    full: [
      {
        kind: 'section',
        title: 'Combate',
        columns: 1,
        children: [{ kind: 'field', fieldId: 'ataques' }],
      },
    ],
  },
};

async function openSheet(setup?: (id: string) => Promise<void>) {
  await services.files.installTemplate(TEMPLATE);
  const { id } = await services.sheets.create({ name: 'Hibana', templateId: TEMPLATE.id });
  await setup?.(id);
  window.location.hash = `#/fichas/${id}`;
  const user = userEvent.setup();
  render(<App services={services} />);
  await screen.findByRole('tablist', { name: 'Lados da ficha' });
  const value = async (field: string) => (await services.sheetRepository.get(id))?.values[field];
  return { id, user, value };
}

const sword = (id: string) =>
  services.sheets.setValue(id, 'ataques', [
    { id: 'a1', values: { nome: 'Faca', teste: '1d8+1d6', dano: '1d6', foto: PHOTO } },
  ]);

describe('ficha Mysterium', () => {
  it('a barra troca de lado pelo teclado', async () => {
    const { user } = await openSheet();
    screen.getByRole('tab', { name: 'Frente' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Verso' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Verso' })).toHaveFocus();
  });

  it('munição: gasta até zero, não passa do máximo e recarrega', async () => {
    const { user, value } = await openSheet();
    await user.click(screen.getByRole('tab', { name: 'Verso' }));
    await user.click(screen.getByRole('button', { name: 'Item' }));
    await user.type(await screen.findByLabelText('Nome'), 'Pistola');
    await user.clear(screen.getByLabelText('Cargas'));
    await user.type(screen.getByLabelText('Cargas'), '9');
    await user.type(screen.getByLabelText('Máximo de cargas'), '2');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    const spend = await screen.findByRole('button', { name: 'Gastar carga de Pistola' });
    const reload = screen.getByRole('button', { name: 'Recarregar Pistola' });
    const charges = async () => {
      const items = (await value('equipamentos')) as { values: Record<string, unknown> }[];
      return [items[0]?.values.cargas, items[0]?.values.cargas_max];
    };
    // Cargas acima do máximo param nele.
    await waitFor(async () => expect(await charges()).toEqual([2, 2]));
    expect(screen.getByRole('button', { name: 'Repor carga de Pistola' })).toBeDisabled();
    await user.click(spend);
    await user.click(spend);
    expect(spend).toBeDisabled();
    await waitFor(async () => expect(await charges()).toEqual([0, 2]));
    await user.click(reload);
    await waitFor(async () => expect(await charges()).toEqual([2, 2]));
  });

  it('sem máximo, dá para desfazer o toque que zerou as cargas', async () => {
    const { user } = await openSheet((id) =>
      services.sheets.setValue(id, 'equipamentos', [
        { id: 'granada', values: { nome: 'Granada', cargas: 1 } },
      ]),
    );
    await user.click(screen.getByRole('tab', { name: 'Verso' }));
    await user.click(screen.getByRole('button', { name: 'Gastar carga de Granada' }));
    await user.click(screen.getByRole('button', { name: 'Repor carga de Granada' }));
    expect(screen.getByRole('group', { name: 'Cargas de Granada' })).toHaveTextContent('1');
    expect(screen.queryByRole('button', { name: 'Recarregar Granada' })).not.toBeInTheDocument();
  });

  it('os passos das perícias só aparecem ao treinar', async () => {
    const { user, value } = await openSheet();
    expect(screen.queryByRole('button', { name: 'Aumentar Luta' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Treinar/ }));
    await user.click(screen.getByRole('button', { name: 'Aumentar Luta' }));
    await waitFor(async () => expect(await value('luta_dado')).toBe('d6'));
    await user.click(screen.getByRole('button', { name: /^Pronto/ }));
    expect(screen.queryByRole('button', { name: 'Aumentar Luta' })).not.toBeInTheDocument();
  });

  it('digitar o máximo de PV não derruba o PV atual', async () => {
    const { user, value } = await openSheet();
    await user.click(screen.getByRole('button', { name: 'Ajustar máximo de PV' }));
    const max = await screen.findByLabelText('Máximo de PV');
    await user.clear(max);
    await user.type(max, '15{Enter}');
    await waitFor(async () => expect(await value('pv')).toEqual({ current: 12, max: 15 }));
  });

  it('na barra do celular, tocar em PV abre o ajuste e não tira vida', async () => {
    const { user, value } = await openSheet();
    const bar = screen.getByRole('toolbar', { name: 'Ações rápidas' });
    await user.click(within(bar).getByRole('button', { name: 'PV: ajustar' }));
    await user.click(await screen.findByRole('button', { name: 'Tirar 5 de PV · Vida' }));
    await waitFor(async () => expect(await value('pv')).toEqual({ current: 7, max: 12 }));
  });

  it('+1 passo vale no ataque', async () => {
    const { user } = await openSheet(sword);
    expect(screen.getByRole('button', { name: '1d8+1d6' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '+1 passo' }));
    expect(screen.getByRole('button', { name: '1d10+1d6' })).toBeInTheDocument();
  });

  it('bônus de perícia entra na rolagem', async () => {
    await openSheet((id) =>
      services.sheets.setBonuses(id, [
        {
          id: 'b1',
          name: 'Amuleto',
          kind: 'item',
          active: true,
          targets: [{ fieldId: 'luta', value: 2 }],
        },
      ]),
    );
    expect(screen.getByRole('button', { name: 'Rolar Luta' })).toHaveTextContent('+2');
  });

  it('a rolagem da aptidão extra acompanha o atributo base', async () => {
    const { user, value } = await openSheet((id) =>
      services.sheets.setValue(id, 'pericias_extras', [
        { id: 'e1', values: { nome: 'Folclore', base: 'mente', dado: 'd8', teste: '1d6+1d8' } },
      ]),
    );
    const roll = async () => ((await value('pericias_extras')) as ListItem[])[0]?.values.teste;
    await waitFor(async () => expect(await roll()).toBe('1d10+1d8'));
    await user.click(screen.getByRole('button', { name: 'Aumentar Mente' }));
    await waitFor(async () => expect(await roll()).toBe('1d12+1d8'));
  });

  it('o nome para em 100 letras', async () => {
    const { user } = await openSheet();
    await user.click(screen.getByRole('button', { name: 'Hibana' }));
    expect(screen.getByLabelText('Editar nome do agente')).toHaveAttribute('maxlength', '100');
  });

  it('a foto sai como imagem na impressão, e conta no limite da ficha', async () => {
    const { id } = await openSheet(sword);
    window.location.hash = `#/fichas/${id}/imprimir`;
    const page = await screen.findByRole('article', { name: /para imprimir/ });
    expect(page.querySelector('td img')).toHaveAttribute('src', PHOTO);
    expect(page).not.toHaveTextContent('base64');
    const sheet = await services.sheetRepository.get(id);
    expect(sheetImagesChars(sheet?.values ?? {})).toBe(PHOTO.length);
  });
});
