import {
  addCombatant,
  inviteFor,
  nextTurn,
  previousTurn,
  startCombat,
  updateCombatant,
  type SystemTemplate,
} from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import pathfinder from '../../../packages/templates/community/pathfinder-2e.json';
import { App } from './App';
import { createServices, type Services } from './app/services';

const TEMPLATE = pathfinder as unknown as SystemTemplate;

let network: MemoryNetwork;
let dbs: TabulaDatabase[];
let gm: Services;
let player: Services;

beforeEach(() => {
  window.location.hash = '';
  localStorage.clear();
  network = new MemoryNetwork();
  const start = (who: string) => {
    const db = new TabulaDatabase(`ui-turno-${who}-${crypto.randomUUID()}`);
    dbs.push(db);
    return createServices(db, { dieRoller: () => 10, createTransport: () => network.join() });
  };
  dbs = [];
  gm = start('mestre');
  player = start('jogador');
});

afterEach(async () => {
  cleanup();
  await gm.session.stop();
  await player.session.stop();
  await network.settle();
  for (const db of dbs) {
    db.close();
    await db.delete();
  }
});

/** Ana (Lia, 15) e um goblin (12), com a vez da Lia. */
async function combat(values: Record<string, unknown>) {
  for (const services of [gm, player]) await services.files.installTemplate(TEMPLATE);
  const campaign = await gm.campaigns.create({
    name: 'Mesa',
    templateId: TEMPLATE.id,
    gmName: 'Paulo',
  });
  await player.campaigns.join(inviteFor(campaign), 'Ana');
  const created = await player.campaigns.createLinkedSheet(campaign.id, 'Lia');
  if (!created.ok) throw new Error(created.error.message);
  const { id } = created.value;
  for (const [key, value] of Object.entries(values)) {
    await player.sheets.setValue(id, key, value as never);
  }
  await gm.session.startAsGameMaster(campaign.id);
  await player.session.joinAsPlayer(campaign.id);
  const table = () => {
    const live = gm.session.getSnapshot();
    if (live.kind !== 'mestre') throw new Error('Sem sessão');
    return live;
  };
  await waitFor(async () => {
    await network.settle();
    expect(table().players[0]?.sheet).toBeTruthy();
  });
  const [seat] = table().players;
  if (!seat) throw new Error('Sem jogador');
  gm.session.updateInitiative(campaign.id, () => {
    const lia = startCombat([{ id, name: 'Lia', userId: seat.userId }]);
    const both = addCombatant(updateCombatant(lia, id, { initiative: 15 }), {
      id: 'goblin',
      name: 'Goblin',
      initiative: 12,
      kind: 'npc',
      hidden: false,
    });
    return nextTurn(both);
  });
  await network.settle();
  const lia = () => table().initiative?.combatants.find((one) => one.id === id)?.turn;
  const next = () => gm.session.updateInitiative(campaign.id, (now) => now && nextTurn(now));
  const stored = async () => (await player.sheetRepository.get(id))?.values ?? {};
  return { id, campaign, table, lia, next, stored };
}

const FIGHTER = {
  classe: 'Guerreiro',
  nivel: 1,
  pv_classe: 10,
  pv: { current: 10 },
  amedrontado: 2,
  escudo_erguido: true,
  ataques: [{ id: 'a', values: { nome: 'Espada', bonus: 9, dano: '1d8+4' } }],
};

describe('o turno na mesa', () => {
  it('a ficha gasta as ações na iniciativa do Mestre e termina a vez sozinha', async () => {
    const { id, campaign, table, lia, next, stored } = await combat(FIGHTER);
    // Gasta pela mesa, antes de a ficha abrir.
    player.session.changeTurn(id, (now) => ({ ...now, spent: [2] }));
    await network.settle();
    window.location.hash = `#/fichas/${id}`;
    render(<App services={player} />);
    const user = userEvent.setup();
    const turn = await screen.findByRole('region', { name: 'Seu turno' }, { timeout: 8000 });
    expect(within(turn).getByRole('status')).toHaveTextContent('Rodada 1. É a sua vez!');
    // O escudo erguido no turno anterior abaixa quando este começa.
    await waitFor(async () => expect((await stored()).escudo_erguido).toBe(false));

    await user.click(screen.getByRole('button', { name: /^Atacar com Espada/ }));
    await waitFor(async () => {
      await network.settle();
      expect(lia()).toMatchObject({ spent: [2, 0], attacks: 1, started: true });
    });

    // O Mestre devolve a ação, e a ficha acompanha.
    gm.session.changeTurn(id, (now) => ({ ...now, spent: [2] }));
    await network.settle();
    await waitFor(() =>
      expect(within(turn).getByRole('button', { name: 'Ação 1' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );

    await user.click(within(turn).getByRole('button', { name: 'Terminar turno' }));
    await waitFor(async () => {
      await network.settle();
      expect(table().initiative?.activeId).toBe('goblin');
    });
    await waitFor(() => expect(within(turn).getByRole('status')).toHaveTextContent('Goblin'));
    await waitFor(async () => expect((await stored()).amedrontado).toBe(1));
    expect(within(turn).queryByRole('button', { name: 'Terminar turno' })).toBeNull();

    // O Mestre volta a vez: as ações estão como ela deixou.
    gm.session.updateInitiative(campaign.id, (now) => now && previousTurn(now));
    await network.settle();
    expect(lia()).toMatchObject({ spent: [2] });
    next();
    next();
    await network.settle();
    await waitFor(() => expect(within(turn).getByRole('status')).toHaveTextContent('Rodada 2'));
    await waitFor(async () => {
      await network.settle();
      expect(lia()).toMatchObject({ spent: [], round: 2 });
    });
    expect((await stored()).amedrontado).toBe(1);
  });

  it('o Mestre vê e muda as ações de todos na ordem de turno', async () => {
    const { campaign, table } = await combat({ classe: 'Mago' });
    window.location.hash = `#/campanhas/${campaign.id}`;
    render(<App services={gm} />);
    const user = userEvent.setup();
    const order = await screen.findByRole('list', { name: 'Ordem de turno' }, { timeout: 8000 });
    await user.click(await within(order).findByRole('button', { name: 'Ação 1 de Goblin' }));
    await user.click(within(order).getByRole('button', { name: 'Reação de Goblin' }));
    expect(
      within(order).getByRole('group', {
        name: 'Ações de Goblin: 2 de 3, reação gasta',
      }),
    ).toBeInTheDocument();
    const goblin = table().initiative?.combatants.find((one) => one.id === 'goblin');
    expect(goblin?.turn).toMatchObject({ spent: [0], reaction: true });
  });

  it('um clique rola a iniciativa de quem falta e começa o combate', async () => {
    const { campaign, id, table } = await combat({ classe: 'Mago' });
    gm.session.updateInitiative(
      campaign.id,
      (now) =>
        now && {
          ...updateCombatant(now, id, { initiative: 0 }),
          phase: 'preparando',
          activeId: null,
        },
    );
    window.location.hash = `#/campanhas/${campaign.id}`;
    render(<App services={gm} />);
    const user = userEvent.setup();
    const all = { name: 'Rolar todos e iniciar' };
    await user.click(await screen.findByRole('button', all, { timeout: 8000 }));
    await waitFor(() => expect(table().initiative?.phase).toBe('combate'));
    // O dado cai em 10 e soma a Percepção; o goblin fica com a que já tinha.
    const rolled = table().initiative?.combatants.map((one) => [one.name, one.initiative]);
    expect(rolled).toContainEqual(['Goblin', 12]);
    expect(rolled?.find(([name]) => name === 'Lia')?.[1]).toBeGreaterThanOrEqual(10);
    expect(screen.queryByRole('button', all)).toBeNull();
  });

  it('uma ficha do Mestre entra no Encontro com a iniciativa e os PV dela', async () => {
    const { campaign, table } = await combat({ classe: 'Mago' });
    const capitao = await gm.sheets.create({ templateId: TEMPLATE.id, name: 'Capitã Rosa' });
    window.location.hash = `#/campanhas/${campaign.id}/monstros`;
    render(<App services={gm} />);
    const user = userEvent.setup();
    const parts = await screen.findByRole('navigation', { name: 'Monstros' }, { timeout: 8000 });
    await user.click(within(parts).getByRole('button', { name: /^Encontro/ }));
    const pick = await screen.findByRole('combobox', { name: 'Pôr uma ficha' });
    await user.selectOptions(pick, 'Capitã Rosa');
    await user.click(screen.getByRole('button', { name: 'Rolar e pôr na ordem' }));
    await waitFor(() => {
      const one = table().initiative?.combatants.find(({ name }) => name === 'Capitã Rosa');
      expect(one).toMatchObject({ kind: 'npc', npcSheetId: capitao.id });
      expect(one?.initiative).toBeGreaterThanOrEqual(10);
      expect(one?.hp?.max).toBeGreaterThan(0);
    });
    expect((await gm.campaignRepository.get(campaign.id))?.npcs).toContain(capitao.id);
  });
});
