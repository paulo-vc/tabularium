import { inviteFor } from '@tabula/domain';
import { TabulaDatabase } from '@tabula/storage';
import { MemoryNetwork } from '@tabula/sync';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createServices, type Services } from './app/services';

let databases: TabulaDatabase[];
let network: MemoryNetwork;

beforeEach(() => {
  window.location.hash = '';
  databases = [];
  network = new MemoryNetwork();
});

afterEach(async () => {
  cleanup();
  for (const db of databases) {
    db.close();
    await db.delete();
  }
});

function device(): Services {
  const db = new TabulaDatabase(`ui-mundo-${crypto.randomUUID()}`);
  databases.push(db);
  return createServices(db, { createTransport: () => network.join() });
}

/** Entrega o que está na rede simulada até a tela e o banco acompanharem. */
const eventually = (assertion: () => unknown) =>
  waitFor(
    async () => {
      await network.settle();
      await assertion();
    },
    { timeout: 3000 },
  );

const newCampaign = (app: Services) =>
  app.campaigns.create({ name: 'O Farol de Brumal', templateId: 'dnd5e-srd', gmName: 'Paulo' });

const SHAPE = {
  weekdays: ['Lua', 'Ferro', 'Sal'],
  months: [
    { id: 'degelo', name: 'Degelo', days: 28 },
    { id: 'brumal', name: 'Brumal', days: 30 },
  ],
  year: 1207,
};

function renderApp(app: Services, hash: string) {
  window.location.hash = hash;
  render(<App services={app} />);
  return userEvent.setup();
}

describe('calendário do mundo', () => {
  it('o Mestre cria, passa o dia, escreve no dia e muda os meses', async () => {
    const gm = device();
    const campaign = await newCampaign(gm);
    const user = renderApp(gm, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('button', { name: 'Calendário do mundo' }));
    await user.click(await screen.findByRole('radio', { name: 'Meses do meu mundo' }));
    await user.type(screen.getByLabelText('Dias da semana'), 'Lua, Ferro, ,Sal');
    await user.type(screen.getByLabelText('Nome do mês 1'), 'Degelo');
    await user.clear(screen.getByLabelText('Dias do mês 1'));
    await user.type(screen.getByLabelText('Dias do mês 1'), '2');
    await user.click(screen.getByRole('button', { name: 'Mês' }));
    await user.type(screen.getByLabelText('Nome do mês 2'), 'Brumal');
    await user.clear(screen.getByLabelText('Ano'));
    await user.type(screen.getByLabelText('Ano'), '1207');
    await user.click(screen.getByRole('button', { name: 'Criar' }));

    const pass = await screen.findByRole('button', { name: 'Passar 1 dia' });
    await user.click(pass);
    expect(await screen.findByText('2 de Degelo, 1207')).toBeInTheDocument();
    await user.click(pass);
    await user.click(await screen.findByRole('link', { name: '1 de Brumal, 1207' }));

    await user.click(await screen.findByRole('button', { name: 'Lua, dia 2' }));
    await user.type(screen.getByLabelText('Acontecimento'), 'O navio volta');
    await user.click(screen.getByRole('checkbox', { name: 'A mesa vê' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar' }));
    expect(await screen.findByRole('button', { name: /dia 2: O navio volta/ })).toBeInTheDocument();
    expect((await gm.world.get(campaign.id))?.events).toMatchObject([
      { text: 'O navio volta', shared: false, month: expect.any(String), day: 2 },
    ]);
    await user.click(screen.getByRole('button', { name: /só o Mestre vê/ }));
    expect(await screen.findByRole('button', { name: /a mesa vê/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hoje é este dia' }));
    expect(await screen.findByRole('heading', { name: '2 de Brumal, 1207' })).toBeInTheDocument();

    // Tirar o mês avisa que o acontecimento vai junto.
    await user.click(screen.getByRole('button', { name: 'Editar calendário' }));
    const form = await screen.findByRole('dialog');
    await user.click(within(form).getByRole('button', { name: 'Tirar o mês Brumal' }));
    expect(within(form).getByRole('status')).toHaveTextContent('1 acontecimento será apagado');
    await user.click(within(form).getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('heading', { name: '1 de Degelo, 1207' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar calendário' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar calendário' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar' }));
    await waitFor(async () => expect(await gm.world.get(campaign.id)).toBeUndefined());
  });

  it('o jogador recebe na sessão só o que a mesa vê, e não muda nada', async () => {
    const [gm, player] = [device(), device()];
    const campaign = await newCampaign(gm);
    await gm.world.shape(campaign.id, SHAPE);
    const day = { year: 1207, month: 'degelo', day: 1 };
    await gm.world.addEvent(campaign.id, day, { text: 'O farol acende', shared: true });
    await gm.world.addEvent(campaign.id, day, { text: 'O navio volta', shared: false });
    await player.campaigns.join(inviteFor(campaign), 'Bia');
    await player.campaigns.createLinkedSheet(campaign.id, 'Ilda');
    expect((await gm.session.startAsGameMaster(campaign.id)).ok).toBe(true);
    expect((await player.session.joinAsPlayer(campaign.id)).ok).toBe(true);
    await eventually(async () => expect(await player.world.get(campaign.id)).toBeDefined());
    expect(JSON.stringify(await player.world.get(campaign.id))).not.toContain('navio');

    const user = renderApp(player, `#/campanhas/${campaign.id}`);
    await user.click(await screen.findByRole('link', { name: '1 de Degelo, 1207' }));
    expect(await screen.findByRole('listitem')).toHaveTextContent('O farol acende');
    expect(screen.queryByRole('button', { name: 'Passar 1 dia' })).toBeNull();
    expect(screen.queryByLabelText('Acontecimento')).toBeNull();
    await player.world.passDay(campaign.id);
    expect((await player.world.get(campaign.id))?.today.day).toBe(1);

    await gm.world.passDay(campaign.id);
    await eventually(() =>
      expect(screen.getByRole('heading', { name: '2 de Degelo, 1207' })).toBeInTheDocument(),
    );
    await gm.world.remove(campaign.id);
    await eventually(async () => expect(await player.world.get(campaign.id)).toBeUndefined());
    await player.session.stop();
    await gm.session.stop();
  });

  it('diz o que está errado e some com a campanha', async () => {
    const gm = device();
    const campaign = await newCampaign(gm);
    const wrong = await gm.world.shape(campaign.id, { ...SHAPE, weekdays: [] });
    expect(wrong).toMatchObject({
      ok: false,
      error: { message: 'Escreva pelo menos um dia da semana.' },
    });
    await gm.world.shape(campaign.id, SHAPE);
    await gm.campaigns.delete(campaign.id);
    expect(await gm.world.get(campaign.id)).toBeUndefined();
  });
});
