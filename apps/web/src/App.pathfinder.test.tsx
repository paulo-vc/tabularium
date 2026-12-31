import type { ListItem, SystemTemplate } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import pathfinder from '../../../packages/templates/community/pathfinder-2e.json';
import { App } from './App';
import { createServices, type Services } from './app/services';

const TEMPLATE = pathfinder as unknown as SystemTemplate;

let db: TabulaDatabase;
let services: Services;
let network: MemoryNetwork;
/** A face que todo dado mostra. */
let face: number;

beforeEach(() => {
  window.location.hash = '';
  localStorage.clear();
  face = 6;
  db = new TabulaDatabase(`ui-pathfinder-${crypto.randomUUID()}`);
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

async function openSheet(values: Record<string, unknown>) {
  await services.files.installTemplate(TEMPLATE);
  const { id } = await services.sheets.create({ name: 'Aldric', templateId: TEMPLATE.id });
  for (const [key, value] of Object.entries(values)) {
    await services.sheets.setValue(id, key, value as never);
  }
  window.location.hash = `#/fichas/${id}`;
  render(<App services={services} />);
  await screen.findByRole(
    'navigation',
    // O guia de uma ficha em branco cobre a página.
    { name: 'Partes da ficha', hidden: true },
    { timeout: 8000 },
  );
  const stored = async () => (await services.sheetRepository.get(id))?.values ?? {};
  return { user: userEvent.setup(), stored };
}

const SWORD: ListItem = {
  id: 'a',
  values: {
    nome: 'Espada Longa',
    auto: true,
    categoria: 'marcial',
    atributo: 'for',
    soma_for: 'inteira',
    dado: '1d8',
    tipo_dano: 'cortante',
    tracos: 'versátil P',
    bonus: 9,
    dano: '1d8+4',
  },
};
const FIGHTER = {
  classe: 'Guerreiro',
  nivel: 1,
  for: 4,
  con: 2,
  pv_ancestralidade: 8,
  pv_classe: 10,
  pv: { current: 20 },
  prof_marcial: 'especialista',
  ataques: [SWORD],
};

describe('Pathfinder 2e', () => {
  it('a ficha em branco abre no guia, uma pergunta por vez', async () => {
    const { user, stored } = await openSheet({});
    const guide = () => screen.findByRole('dialog');
    await user.click(within(await guide()).getByRole('button', { name: /^Elfo/ }));
    expect(await screen.findByRole('dialog', { name: 'E a herança?' })).toBeInTheDocument();
    await user.click(within(await guide()).getByRole('button', { name: /^Elfo da Floresta/ }));
    await waitFor(async () =>
      expect(await stored()).toMatchObject({ heranca: 'Elfo da Floresta', des: 1, con: -1 }),
    );
    expect(await screen.findByRole('dialog', { name: 'O que ele fazia antes?' })).toBeVisible();
    await user.keyboard('{Escape}');
    const next = await screen.findByRole('region', { name: 'Próximo passo' });
    expect(next).toHaveTextContent('antecedente');
    await user.click(screen.getByRole('button', { name: 'Desfazer a última mudança' }));
    await waitFor(async () => expect((await stored()).heranca).toBe(''));
  });

  it('cria uma ancestralidade no guia, que já fica escolhida', async () => {
    const { user, stored } = await openSheet({});
    await user.click(await screen.findByRole('button', { name: /^Criar uma ancestralidade/ }));
    const editor = await screen.findByRole('dialog', { name: 'Criar ancestralidade' });
    await user.type(within(editor).getByLabelText('Nome'), 'Povo do Sal');
    const up = within(editor).getByRole('group', { name: 'Atributos que aumentam' });
    await user.click(within(up).getByRole('button', { name: 'Constituição' }));
    await user.click(within(editor).getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('dialog', { name: 'E a herança?' })).toBeInTheDocument();
    await waitFor(async () =>
      expect(await stored()).toMatchObject({ ancestralidade: 'Povo do Sal', con: 1 }),
    );
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: 'Criações' }));
    expect(await screen.findByRole('button', { name: /^Povo do Sal/ })).toBeInTheDocument();
  });

  it('atacar gasta a ação, passa ao segundo ataque e oferece o dano', async () => {
    const { user } = await openSheet(FIGHTER);
    face = 10;
    await user.click(screen.getByRole('button', { name: /^Atacar com Espada Longa/ }));
    const result = await screen.findByText('19', { selector: '.pf-total' });
    expect(result).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crítico 2d8+8' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^2º/ })).toHaveAttribute('aria-pressed', 'true');

    face = 5;
    await user.click(screen.getByRole('button', { name: 'Dano 1d8+4' }));
    expect(await screen.findByText('9', { selector: '.pf-total' })).toBeInTheDocument();
  });

  it('o dano que zera os PV deixa Moribundo', async () => {
    const { user, stored } = await openSheet(FIGHTER);
    await user.type(screen.getByLabelText('Quantidade'), '50');
    await user.click(screen.getByRole('button', { name: 'Dano' }));
    await waitFor(async () =>
      expect(await stored()).toMatchObject({ pv: { current: 0 }, moribundo: { current: 1 } }),
    );
    expect(screen.getByRole('button', { name: /^Teste de recuperação/ })).toBeInTheDocument();
  });

  it('subir de nível muda o golpe e os PV', async () => {
    const { user, stored } = await openSheet(FIGHTER);
    await user.click(screen.getByRole('button', { name: 'Poderes' }));
    await user.click(await screen.findByRole('button', { name: 'Ver nível por nível' }));
    await user.click(await screen.findByRole('button', { name: 'Subir para o nível 2' }));
    expect(await screen.findByRole('dialog', { name: 'Nível 2' })).toBeInTheDocument();
    await waitFor(async () => {
      const values = await stored();
      expect(values).toMatchObject({ nivel: 2, pv: { current: 32 } });
      expect((values.ataques as ListItem[])[0]?.values.bonus).toBe(10);
    });
  });

  it('a ficha da versão antiga abre com o golpe escrito à mão', async () => {
    const { user } = await openSheet({
      classe: 'Bárbara',
      nivel: 3,
      ataques: [{ id: 'x', values: { nome: 'Machado velho', bonus: 11, dano: '1d12+4' } }],
      condicoes: ['caido'],
    });
    face = 2;
    await user.click(screen.getByRole('button', { name: /^Atacar com Machado velho/ }));
    // 2 no dado, +11, e -2 por estar Caído.
    expect(await screen.findByText('11', { selector: '.pf-total' })).toBeInTheDocument();
  });

  it('as cores mudam na hora, e o tema próprio fica guardado', async () => {
    const { user, stored } = await openSheet(FIGHTER);
    await user.click(screen.getByRole('button', { name: 'Cores' }));
    await user.click(screen.getByRole('button', { name: /Abismo$/ }));
    await waitFor(async () => expect((await stored()).tema).toBe('abismo'));
    await user.click(screen.getByRole('button', { name: /Personalizado$/ }));
    await user.click(await screen.findByRole('button', { name: 'Petróleo' }));
    await user.click(screen.getByRole('button', { name: 'Arredondado' }));
    await waitFor(async () => {
      const values = await stored();
      expect(values.tema).toBe('personalizado');
      expect(JSON.parse(String(values.cor))).toMatchObject({ radius: 12, w: { hue: 185 } });
    });
  });
});

describe('Monstros do Mestre', () => {
  const openMonsters = async () => {
    await services.files.installTemplate(TEMPLATE);
    const campaign = await services.campaigns.create({
      name: 'Rota',
      gmName: 'Mestre',
      templateId: TEMPLATE.id,
    });
    window.location.hash = `#/campanhas/${campaign.id}/monstros`;
    render(<App services={services} />);
    const tabs = await screen.findByRole('navigation', { name: 'Monstros' }, { timeout: 8000 });
    const bestiary = async () => (await db.campaigns.get(campaign.id))?.bestiary ?? [];
    return { tab: (name: RegExp) => within(tabs).getByRole('button', { name }), bestiary };
  };

  it('monta o encontro, mostra a ameaça e põe todos no combate', async () => {
    const user = userEvent.setup();
    const { tab } = await openMonsters();
    await user.click(await screen.findByRole('button', { name: 'Iniciar sessão' }));
    await user.click(tab(/^Prontos/));
    await user.type(await screen.findByRole('searchbox'), 'guerreiro goblin');
    const many = (await screen.findAllByLabelText('Quantos'))[0] as HTMLElement;
    await user.clear(many);
    await user.type(many, '2');
    await user.click(screen.getAllByRole('button', { name: 'Pôr no encontro' })[0] as HTMLElement);
    await user.click(tab(/^Encontro/));
    const difficulty = screen.getByRole('region', { name: 'Dificuldade' });
    expect(difficulty).toHaveTextContent('Trivial');
    expect(difficulty).toHaveTextContent('40 XP');
    await user.click(screen.getByRole('button', { name: 'Pôr no combate' }));
    const order = await screen.findByRole('list', { name: 'Combate da mesa' });
    const first = (
      await within(order).findByRole('button', { name: 'Guerreiro Goblin 1' })
    ).closest('li') as HTMLElement;
    expect(await within(order).findByText('Guerreiro Goblin 2')).toBeInTheDocument();
    const life = within(first).getByRole('meter');
    const before = Number(life.getAttribute('aria-valuenow'));
    await user.type(within(first).getByLabelText(/^Dano ou cura/), '2');
    await user.click(within(first).getByRole('button', { name: 'Dano' }));
    await waitFor(() => expect(life).toHaveAttribute('aria-valuenow', String(before - 2)));
    const round = screen.getByRole('region', { name: 'Iniciativa' });
    await user.click(within(round).getByRole('button', { name: 'Começar' }));
    expect(await screen.findByRole('region', { name: 'Rodada 1' })).toBeInTheDocument();
  });

  it('gera um monstro, muda no editor, desfaz e grava sozinho', async () => {
    const user = userEvent.setup();
    const { tab, bestiary } = await openMonsters();
    await user.click(tab(/^Criar/));
    await user.selectOptions(screen.getByLabelText('Nível'), '5');
    await user.selectOptions(screen.getByLabelText('Tipo'), 'Dragão');
    await user.selectOptions(screen.getByLabelText('Papel na luta'), 'tanque');
    await user.type(screen.getByLabelText('Nome'), 'Vento Velho');
    await user.click(screen.getByRole('button', { name: 'Gerar' }));
    await user.click(await screen.findByRole('button', { name: 'Ficar com este' }));
    const armor = await screen.findByLabelText('CA');
    expect(armor).toHaveValue('25');
    await user.selectOptions(screen.getByLabelText('Nível'), '6');
    expect(armor).toHaveValue('27');
    await user.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(armor).toHaveValue('25');
    await user.clear(armor);
    await user.type(armor, '30');
    await waitFor(async () => {
      const [saved] = await bestiary();
      expect(saved).toMatchObject({ name: 'Vento Velho', hp: 75 });
      expect(saved?.stats).toContainEqual({ label: 'CA', value: '30' });
    });
    await user.click(screen.getByRole('button', { name: 'Voltar para a galeria' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar Vento Velho' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar' }));
    await waitFor(async () => expect(await bestiary()).toEqual([]));
  });

  it('usa um pronto como base', async () => {
    const user = userEvent.setup();
    const { tab, bestiary } = await openMonsters();
    await user.click(tab(/^Prontos/));
    await user.type(await screen.findByRole('searchbox'), 'warg');
    await user.click(await screen.findByRole('button', { name: /^Warg.*Nível 2$/ }));
    await user.click(screen.getAllByRole('button', { name: 'Elite' })[0] as HTMLElement);
    await user.click(screen.getAllByRole('button', { name: 'Usar como base' })[0] as HTMLElement);
    expect(await screen.findByLabelText('CA')).toHaveValue('19');
    expect((await bestiary()).map(({ name }) => name)).toEqual(['Warg elite']);
  });
  it('abre um arquivo salvo na Eclipse e guarda as cores escolhidas', async () => {
    const user = userEvent.setup();
    const { bestiary } = await openMonsters();
    const saved = {
      app: 'bestiario',
      v: 1,
      monstros: [
        { sis: 'pf', n: 'Serpente de Sangue', tipo: 'Besta', nv: 3, fn: 'chefe', ca: 19, pv: 62 },
        { sis: 'op', n: 'De outro jogo' },
      ],
    };
    await user.upload(
      screen.getByLabelText('Arquivo de monstros'),
      new File([JSON.stringify(saved)], 'monstros.json', { type: 'application/json' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Abrir Serpente de Sangue' }),
    ).toHaveTextContent('Nível 3');
    expect(await bestiary()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Cores' }));
    await user.click(screen.getByRole('button', { name: /Abismo/ }));
    expect(localStorage.getItem('tabularium:monstros:pathfinder')).toContain('abismo');
  });
});
